import os
import re
import shutil
import subprocess
import tempfile
from datetime import date, datetime
import io
import json
from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, status
from sqlalchemy import func
from sqlalchemy.orm import Session
from PIL import Image, ImageEnhance, ImageFilter, ImageOps

# Gracefully import pytesseract. It will throw error if tesseract binary is missing.
try:
    import pytesseract
except ImportError:
    pytesseract = None

# Gracefully import pypdf for PDF receipt parsing
try:
    import pypdf
except ImportError:
    pypdf = None

from app import models, schemas, auth
from app.database import get_db
from app.config import settings
from app.routes.insights import query_llm_provider

router = APIRouter(prefix="/expenses/receipt", tags=["Receipt OCR"])

# -------------------------------------------------------------
# IMAGE PRE-PROCESSING & MULTI-PASS COMPUTER VISION PIPELINE
# -------------------------------------------------------------
def preprocess_image_variants(raw_img: Image.Image) -> list[Image.Image]:
    """Generates multiple pre-processed image variants to maximize OCR accuracy."""
    variants = []

    # 1. Normalize image mode and ensure high resolution (upscale if small)
    img = raw_img.convert("RGB")
    width, height = img.size
    if width < 1800:
        scale_factor = max(2, min(3, 2400 // max(width, 1)))
        img = img.resize((width * scale_factor, height * scale_factor), Image.Resampling.LANCZOS)

    # Variant 1: Auto-contrast grayscale + Sharpening (Great for faded paper / thermal receipts)
    gray = img.convert("L")
    auto_contrast_gray = ImageOps.autocontrast(gray, cutoff=2)
    sharpened_gray = auto_contrast_gray.filter(ImageFilter.SHARPEN)
    variants.append(sharpened_gray)

    # Variant 2: High contrast boosted grayscale (Great for shadowed camera photos)
    contrast_booster = ImageEnhance.Contrast(gray)
    high_contrast = contrast_booster.enhance(2.2)
    sharpness_booster = ImageEnhance.Sharpness(high_contrast)
    crisp = sharpness_booster.enhance(2.0)
    variants.append(crisp)

    # Variant 3: Adaptive Binarization / Clean thresholding (Eliminates noisy textured backgrounds)
    try:
        # Calculate dynamic threshold from mean grayscale brightness
        hist = gray.histogram()
        total_pixels = sum(hist)
        cum_sum = 0
        threshold = 140
        for i, count in enumerate(hist):
            cum_sum += count
            if cum_sum >= total_pixels * 0.5:
                threshold = max(100, min(170, i))
                break
        binarized = gray.point(lambda p: 255 if p > threshold else 0, mode="1")
        variants.append(binarized)
    except Exception:
        pass

    # Variant 4: Original scaled RGB
    variants.append(img)
    return variants


def is_tesseract_available() -> bool:
    """Checks whether pytesseract and the tesseract binary are actually installed."""
    if not pytesseract:
        return False
    if shutil.which("tesseract"):
        return True
    for win_path in [
        r"C:\Program Files\Tesseract-OCR\tesseract.exe",
        r"C:\Program Files (x86)\Tesseract-OCR\tesseract.exe",
    ]:
        if os.path.exists(win_path):
            pytesseract.pytesseract.tesseract_cmd = win_path
            return True
    return False


def execute_winrt_ocr(file_path: str) -> str:
    """Runs Windows 10/11 built-in WinRT OCR engine on an image file (zero external install required)."""
    if os.name != "nt":
        return ""

    ps_script = r"""
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null = [Windows.Storage.StorageFile, Windows.Storage, ContentType=WindowsRuntime]
$null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics, ContentType=WindowsRuntime]
$null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType=WindowsRuntime]
$asTaskGeneric = ([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Await($WinRtTask, $ResultType) {
    $netTask = $asTaskGeneric.MakeGenericMethod($ResultType).Invoke($null, @($WinRtTask))
    $netTask.Wait(-1) | Out-Null
    $netTask.Result
}
$targetPath = $env:OCR_TARGET_PATH
$file = Await ([Windows.Storage.StorageFile]::GetFileFromPathAsync($targetPath)) ([Windows.Storage.StorageFile])
$stream = Await ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
$decoder = Await ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
$bitmap = Await ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap])
$engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
$result = Await ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
$lines = $result.Lines | ForEach-Object { $_.Text }
[Console]::OutputEncoding = [System.Text.Encoding]::UTF8
Write-Output ($lines -join "`n")
$stream.Dispose()
"""
    temp_img_path = None
    try:
        # Preprocess & upscale small images into a clean PNG for optimal WinRT accuracy
        with Image.open(file_path) as raw_img:
            img = raw_img.convert("RGB")
            w, h = img.size
            if w < 1400:
                scale = max(2, min(3, 1800 // max(w, 1)))
                img = img.resize((w * scale, h * scale), Image.Resampling.LANCZOS)
            gray = ImageOps.autocontrast(img.convert("L"), cutoff=1)
            fd, temp_img_path = tempfile.mkstemp(suffix=".png")
            os.close(fd)
            gray.save(temp_img_path, format="PNG")

        env = os.environ.copy()
        env["OCR_TARGET_PATH"] = os.path.abspath(temp_img_path)
        proc = subprocess.run(
            ["powershell", "-NoProfile", "-NonInteractive", "-Command", ps_script],
            capture_output=True,
            text=True,
            encoding="utf-8",
            timeout=25,
            env=env
        )
        if proc.returncode == 0:
            return (proc.stdout or "").strip()
    except Exception as e:
        print(f"WinRT OCR warning: {e}")
    finally:
        if temp_img_path and os.path.exists(temp_img_path):
            try:
                os.remove(temp_img_path)
            except Exception:
                pass
    return ""


def execute_multipass_ocr(file_path: str) -> str:
    """Executes OCR using Tesseract (if installed) or Windows built-in WinRT OCR."""
    if not is_tesseract_available():
        return execute_winrt_ocr(file_path)

    try:
        raw_img = Image.open(file_path)
    except Exception as e:
        print(f"Error opening image file for OCR: {e}")
        return ""

    variants = preprocess_image_variants(raw_img)
    psm_modes = ["--oem 3 --psm 6", "--oem 3 --psm 4", "--oem 3 --psm 11", "--oem 3 --psm 3"]
    
    candidates = []

    for variant in variants:
        for psm in psm_modes:
            try:
                extracted = pytesseract.image_to_string(variant, config=psm).strip()
                if not extracted:
                    continue

                # Score candidate text: word count, financial keywords, presence of digits
                lines = [l.strip() for l in extracted.split("\n") if l.strip()]
                word_count = len(extracted.split())
                digit_count = sum(c.isdigit() for c in extracted)
                
                has_total = bool(re.search(r"(total|amount|rs|inr|₹|\$|pay|net|bill)", extracted, re.IGNORECASE))
                has_date = bool(re.search(r"\d{1,4}[-/\.]\d{1,2}[-/\.]\d{1,4}", extracted))

                score = word_count * 1.0 + digit_count * 0.5
                if has_total:
                    score += 50
                if has_date:
                    score += 30
                if len(lines) >= 3:
                    score += 20

                candidates.append((score, extracted))
            except Exception:
                continue

    if candidates:
        candidates.sort(key=lambda x: x[0], reverse=True)
        return candidates[0][1]

    # Fallback to Windows WinRT OCR if Tesseract yielded nothing
    return execute_winrt_ocr(file_path)


# -------------------------------------------------------------
# AI-POWERED STRUCTURED RECEIPT EXTRACTION
# -------------------------------------------------------------
def parse_receipt_with_ai(raw_text: str, user: models.User) -> dict:
    """Uses LLM (Ollama, LM Studio, Gemini, OpenAI, DeepSeek) to parse OCR text into clean structured JSON."""
    provider = (user.ai_provider or "fallback").lower()
    if provider == "fallback":
        return None

    prompt = f"""You are an expert financial receipt & tax invoice auditor.
Extract accurate transaction details from the following OCR text:

<<< OCR START >>>
{raw_text[:3000]}
<<< OCR END >>>

Respond with a single raw JSON object (without markdown code blocks, backticks, or extra text) containing exactly these keys:
{{
  "merchant": "Clean Name of the Store/Merchant (fix OCR typos, e.g. 'St*rbucks' -> 'Starbucks')",
  "amount": 1250.00,
  "date": "YYYY-MM-DD",
  "category_name": "One of ['Food', 'Shopping', 'Transport', 'Bills', 'Entertainment', 'Rent', 'EMI/Loan', 'Insurance', 'Subscriptions', 'Education', 'Other']",
  "payment_method": "One of ['UPI', 'Cash', 'Credit Card', 'Debit Card', 'Net Banking']"
}}"""

    try:
        response_text = query_llm_provider(
            provider=user.ai_provider,
            base_url=user.ai_base_url,
            api_key=user.ai_api_key,
            model=user.ai_model,
            prompt=prompt
        )

        if not response_text:
            return None

        # Clean JSON from response
        clean_json = response_text.strip()
        if clean_json.startswith("```json"):
            clean_json = clean_json[len("```json"):].strip()
        if clean_json.startswith("```"):
            clean_json = clean_json[len("```"):].strip()
        if clean_json.endswith("```"):
            clean_json = clean_json[:-3].strip()

        # Parse json
        data = json.loads(clean_json)
        
        # Validate and format fields
        merchant = str(data.get("merchant", "Scanned Merchant")).strip()[:100]
        amount = float(data.get("amount", 0.0))
        date_str = str(data.get("date", "")).strip()
        
        try:
            parsed_date = datetime.strptime(date_str, "%Y-%m-%d").date()
        except Exception:
            parsed_date = date.today()

        category = str(data.get("category_name", "Other")).strip()
        payment_method = str(data.get("payment_method", "UPI")).strip()

        return {
            "merchant": merchant,
            "amount": amount,
            "date": parsed_date,
            "category_name": category,
            "payment_method": payment_method
        }
    except Exception as ai_err:
        print(f"AI parsing error, falling back to heuristics: {ai_err}")
        return None


# -------------------------------------------------------------
# WORDS TO NUMBER PARSER (Amount in Words fallback)
# -------------------------------------------------------------
def words_to_number(text: str) -> float:
    units = {
        'zero': 0, 'one': 1, 'two': 2, 'three': 3, 'four': 4, 'five': 5,
        'six': 6, 'seven': 7, 'eight': 8, 'nine': 9, 'ten': 10, 'eleven': 11,
        'twelve': 12, 'thirteen': 13, 'fourteen': 14, 'fifteen': 15, 'sixteen': 16,
        'seventeen': 17, 'eighteen': 18, 'nineteen': 19
    }
    tens = {
        'twenty': 20, 'thirty': 30, 'forty': 40, 'fifty': 50,
        'sixty': 60, 'seventy': 70, 'eighty': 80, 'ninety': 90
    }
    scales = {
        'hundred': 100, 'thousand': 1000, 'lakh': 100000, 'lac': 100000,
        'lakhs': 100000, 'million': 1000000, 'crore': 10000000
    }
    
    clean = re.sub(r'[^a-zA-Z\s]', ' ', text.lower()).split()
    current = 0
    total = 0
    found_any = False
    for word in clean:
        if word in units:
            current += units[word]
            found_any = True
        elif word in tens:
            current += tens[word]
            found_any = True
        elif word == 'hundred':
            current = (current if current > 0 else 1) * 100
            found_any = True
        elif word in scales:
            current = (current if current > 0 else 1) * scales[word]
            total += current
            current = 0
            found_any = True
    total += current
    return float(total) if found_any and total > 0 else 0.0


# -------------------------------------------------------------
# HIGH-PRECISION STATISTICAL HEURISTIC PARSER (FALLBACK)
# -------------------------------------------------------------
def parse_ocr_text_heuristics(text: str) -> dict:
    lines = [line.strip() for line in text.split("\n") if line.strip()]
    text_lower = text.lower()

    # 1. Parse Merchant (Platform detection, Sold By header, or Directory)
    merchant = None
    
    # Check top platforms first
    platform_map = {
        "amazon": "Amazon",
        "flipkart": "Flipkart",
        "swiggy": "Swiggy",
        "zomato": "Zomato",
        "blinkit": "Blinkit",
        "zepto": "Zepto",
        "instamart": "Instamart",
        "bigbasket": "BigBasket",
        "uber": "Uber",
        "ola": "Ola",
        "myntra": "Myntra",
        "nykaa": "Nykaa",
        "ajio": "Ajio",
        "tata 1mg": "Tata 1mg",
        "pharmeasy": "PharmEasy",
        "bookmyshow": "BookMyShow",
        "irctc": "IRCTC",
        "indigo": "IndiGo",
        "air india": "Air India",
        "starbucks": "Starbucks",
        "mcdonald": "McDonald's",
        "domino": "Domino's",
        "kfc": "KFC",
        "burger king": "Burger King",
        "subway": "Subway",
        "d-mart": "D-Mart",
        "dmart": "D-Mart",
        "reliance": "Reliance Retail",
        "croma": "Croma",
        "apple": "Apple Store",
        "airtel": "Airtel",
        "jio": "Jio",
        "spotify": "Spotify",
        "netflix": "Netflix"
    }
    
    for key, name in platform_map.items():
        if re.search(r"\b" + re.escape(key) + r"\b", text_lower):
            merchant = name
            break

    if not merchant:
        # Check "Sold By : Company Name" or "Seller :"
        sold_match = re.search(r'(?:sold\s+by|seller|merchant|vendor|billed\s+by|store)\s*[:\-]\s*([^\n\r*]+)', text, re.IGNORECASE)
        if sold_match:
            candidate = sold_match.group(1).strip()
            if len(candidate) >= 3:
                merchant = candidate[:80]

    if not merchant:
        # Score header lines (top 8 non-empty lines)
        header_stop_words = {
            "tax invoice", "invoice", "receipt", "cash memo", "bill", "bill of supply", "order",
            "original", "duplicate", "welcome", "retail invoice", "customer copy", "store copy",
            "date", "time", "gstin", "gst", "tin", "cin", "fssai", "phone", "tel", "mob", "email",
            "address", "thank you", "visit again", "pos", "token", "table", "cashier", "page"
        }
        
        candidates = []
        for idx, line in enumerate(lines[:8]):
            clean = re.sub(r'[^a-zA-Z0-9\s\.\-&\'/]', '', line).strip()
            clean_lower = clean.lower()
            
            if any(clean_lower.startswith(sw) for sw in header_stop_words):
                continue
            if len(clean) < 3 or len(clean) > 80:
                continue
            if sum(c.isdigit() for c in clean) > len(clean) * 0.4:
                continue

            score = 100 - idx * 10
            if clean.istitle() or clean.isupper():
                score += 20
            if any(c.isalpha() for c in clean):
                candidates.append((score, clean))

        if candidates:
            candidates.sort(key=lambda x: x[0], reverse=True)
            merchant = candidates[0][1]
        else:
            merchant = lines[0][:80] if lines else "Scanned Merchant"

    # 2. Parse Amount (Table-aware multi-tier Extraction)
    amount = 0.0

    # Tier 1: Look for "Invoice Value:" or "Grand Total:" (multi-line or single-line)
    inv_val_patterns = [
        r"(?:invoice\s+value|grand\s+total|total\s+amount|net\s+payable|total\s+payable|amount\s+payable|balance\s+due|net\s+total)\s*[:=\-]?\s*\n?\s*(?:rs\.?|inr|₹|\$)?\s*([\d,]+\.\d{2})",
        r"(?:invoice\s+value|grand\s+total|total\s+amount|net\s+payable|total\s+payable|amount\s+payable|balance\s+due|net\s+total)\s*[:=\-]?\s*\n?\s*(?:rs\.?|inr|₹|\$)?\s*([\d,]+(?:\.\d{1,2})?)",
    ]
    for pat in inv_val_patterns:
        match = re.search(pat, text, re.IGNORECASE)
        if match:
            try:
                val = float(match.group(1).replace(",", ""))
                if val >= 5.0 and val <= 1000000.0:
                    amount = val
                    break
            except Exception:
                pass

    # Tier 2: Check lines starting with TOTAL: or GRAND TOTAL:
    if amount == 0.0:
        for line in lines:
            if re.search(r"\b(total|grand\s+total|net\s+amount|total\s+value)\b", line, re.IGNORECASE):
                # Ignore tax breakdown label lines like "Tax Amount" or "Rate"
                if re.search(r"\b(tax\s+rate|tax\s+type|description|sl\.\s*no)\b", line, re.IGNORECASE):
                    continue
                
                decimals = re.findall(r"[\d,]+\.\d{2}", line)
                if decimals:
                    vals = []
                    for d in decimals:
                        try:
                            v = float(d.replace(",", ""))
                            if 5.0 <= v <= 1000000.0:
                                vals.append(v)
                        except Exception:
                            pass
                    if vals:
                        # In tables like "TOTAL: ₹350.70 ₹2,299.00", the LAST value is the grand total
                        amount = vals[-1]
                        break

    # Tier 3: Parse "Amount in Words:"
    if amount == 0.0:
        words_match = re.search(r"amount\s+in\s+words\s*[:\-]?\s*([^\n\r]+)", text, re.IGNORECASE)
        if words_match:
            words_num = words_to_number(words_match.group(1))
            if words_num >= 5.0:
                amount = words_num

    # Tier 4: General currency totals (Total: ₹450.00)
    if amount == 0.0:
        total_generic = re.findall(r"(?:total|amount|net|pay|sum|rs\.?|inr|₹|\$)\s*[:=\-]?\s*(?:rs\.?|inr|₹|\$)?\s*([\d,]+\.\d{2})", text, re.IGNORECASE)
        if total_generic:
            for g in total_generic:
                try:
                    v = float(g.replace(",", ""))
                    if 5.0 <= v <= 1000000.0 and v > amount:
                        amount = v
                except Exception:
                    pass

    # Tier 5: Scan all valid currency formatted decimals (excluding single-digit item counts or years)
    if amount == 0.0:
        all_decimals = re.findall(r"\b\d{1,3}(?:,\d{3})*\.\d{2}\b", text)
        if all_decimals:
            valid_vals = []
            for d in all_decimals:
                try:
                    v = float(d.replace(",", "."))
                    if 5.0 <= v <= 1000000.0:
                        valid_vals.append(v)
                except Exception:
                    pass
            if valid_vals:
                amount = max(valid_vals)

    # 3. Parse Date (Prioritize labeled Invoice Date / Order Date / Date)
    tx_date = date.today()
    date_found = False

    # Check labeled dates first
    labeled_date_match = re.search(r'(?:invoice\s+date|order\s+date|date\s*&\s*time|bill\s+date|txn\s+date|date)\s*[:=\-]?\s*(\d{1,4}[./\-]\d{1,2}[./\-]\d{2,4})', text, re.IGNORECASE)
    if labeled_date_match:
        raw_d = labeled_date_match.group(1).replace('/', '-').replace('.', '-')
        parts = raw_d.split('-')
        if len(parts) == 3:
            try:
                if len(parts[0]) == 4:
                    tx_date = date(int(parts[0]), int(parts[1]), int(parts[2]))
                    date_found = True
                elif len(parts[2]) in (2, 4):
                    yr = int(parts[2])
                    if yr < 100: yr += 2000
                    day = int(parts[0])
                    month = int(parts[1])
                    if 1 <= month <= 12 and 1 <= day <= 31:
                        tx_date = date(yr, month, day)
                        date_found = True
            except Exception:
                pass

    if not date_found:
        date_patterns = [
            # YYYY-MM-DD
            r"\b(20\d{2})[-/\.](0[1-9]|1[0-2])[-/\.](0[1-9]|[12]\d|3[01])\b",
            # DD-MM-YYYY or DD/MM/YY
            r"\b(0[1-9]|[12]\d|3[01])[-/\.](0[1-9]|1[0-2])[-/\.]((?:20)?\d{2})\b",
            # DD Mon YYYY (e.g. 14 Aug 2026, 14-Aug-26)
            r"\b(0[1-9]|[12]\d|3[01])[\s\-_](Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*[\s\-_]((?:20)?\d{2})\b"
        ]
        
        month_map = {
            "jan": 1, "feb": 2, "mar": 3, "apr": 4, "may": 5, "jun": 6,
            "jul": 7, "aug": 8, "sep": 9, "oct": 10, "nov": 11, "dec": 12
        }

        for pattern in date_patterns:
            match = re.search(pattern, text, re.IGNORECASE)
            if match:
                groups = match.groups()
                try:
                    if len(groups[0]) == 4:
                        tx_date = date(int(groups[0]), int(groups[1]), int(groups[2]))
                        break
                    elif groups[1].lower() in month_map:
                        day = int(groups[0])
                        month = month_map[groups[1].lower()]
                        year = int(groups[2])
                        if year < 100: year += 2000
                        tx_date = date(year, month, day)
                        break
                    else:
                        day = int(groups[0])
                        month = int(groups[1])
                        year = int(groups[2])
                        if year < 100: year += 2000
                        if 1 <= month <= 12 and 1 <= day <= 31:
                            tx_date = date(year, month, day)
                        break
                except Exception:
                    pass

    # 4. Parse Category
    category_name = "Other"
    category_keywords = {
        "Food": ["food", "dining", "restaurant", "burger", "cafe", "coffee", "mcdonald", "starbuck", "pizza", "eat", "grocery", "swiggy", "zomato", "bakery", "kitchen", "biryani", "domino", "kfc", "biscuit", "milk", "tea", "snack"],
        "Shopping": ["shop", "store", "apparel", "clothing", "shoes", "mall", "amazon", "walmart", "target", "d-mart", "flipkart", "myntra", "retail", "fashion", "electronics", "gamepad", "wireless", "joystick", "controller", "headphones", "gadget", "supermarket", "mart"],
        "Transport": ["uber", "ola", "cab", "taxi", "fuel", "petrol", "diesel", "metro", "bus", "train", "flight", "irctc", "indigo", "air india", "toll", "parking", "auto"],
        "Bills": ["utility", "electric", "water", "gas", "internet", "wifi", "bill", "phone", "recharge", "airtel", "jio", "broadband", "power", "bescom", "tata power", "postpaid"],
        "Entertainment": ["movie", "cinema", "show", "game", "gaming", "ticket", "club", "bar", "bookmyshow", "pvr", "inox", "cinepolis", "playstation", "amusement"],
        "Rent": ["rent", "landlord", "lease", "housing", "society", "maintenance", "flat"],
        "EMI/Loan": ["emi", "loan", "mortgage", "instalment", "interest", "finance", "credit card payment"],
        "Insurance": ["insurance", "lic", "premium", "medical", "health", "policy", "mediclaim"],
        "Subscriptions": ["netflix", "spotify", "youtube", "premium", "prime", "sub", "recurring", "disney", "hotstar", "apple.com/bill", "patreon", "medium", "chatgpt"],
        "Education": ["tuition", "school", "college", "book", "course", "fee", "udemy", "coursera", "exam", "books", "stationery"],
    }
    
    for cat, keywords in category_keywords.items():
        if any(re.search(r"\b" + re.escape(kw) + r"\b", text_lower) for kw in keywords):
            category_name = cat
            break

    # 5. Parse Payment Method
    payment_method = "UPI"
    pm_match = re.search(r'(?:mode\s+of\s+payment|payment\s+mode|payment\s+method|paid\s+via)\s*[:=\-]?\s*([^\n\r]+)', text, re.IGNORECASE)
    if pm_match:
        raw_pm = pm_match.group(1).strip()
        if any(k in raw_pm.lower() for k in ['voucher', 'gift', 'coupon', 'amazonproductvoucher']):
            payment_method = "UPI"
        elif any(k in raw_pm.lower() for k in ['card', 'debit', 'credit', 'visa', 'mastercard']):
            payment_method = "Credit Card"
        elif 'cash' in raw_pm.lower():
            payment_method = "Cash"
        elif any(k in raw_pm.lower() for k in ['net', 'bank', 'neft', 'rtgs', 'imps']):
            payment_method = "Net Banking"
        elif 'upi' in raw_pm.lower():
            payment_method = "UPI"

    return {
        "merchant": merchant,
        "amount": amount,
        "date": tx_date,
        "category_name": category_name,
        "payment_method": payment_method
    }


ALLOWED_RECEIPT_EXTENSIONS = {".jpg", ".jpeg", ".png", ".webp", ".pdf"}
MAX_RECEIPT_SIZE_BYTES = 10 * 1024 * 1024 # 10 MB maximum

# -------------------------------------------------------------
# MAIN ENDPOINT
# -------------------------------------------------------------
@router.post("", response_model=schemas.ReceiptDraftResponse)
async def scan_receipt(
    file: UploadFile = File(...),
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    # Ensure upload directory exists and is absolute
    upload_dir = os.path.abspath(settings.UPLOAD_DIR)
    os.makedirs(upload_dir, exist_ok=True)
    
    # 1. Sanitize file extension
    original_name = file.filename or "receipt"
    file_extension = os.path.splitext(original_name)[1].lower()
    if file_extension not in ALLOWED_RECEIPT_EXTENSIONS:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Unsupported file type '{file_extension}'. Allowed formats: JPG, JPEG, PNG, WEBP, PDF."
        )

    # 2. Check and enforce file size limit
    file_content = await file.read()
    if len(file_content) > MAX_RECEIPT_SIZE_BYTES:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"File exceeds maximum allowed size of 10 MB."
        )
    if len(file_content) == 0:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Uploaded file is empty."
        )

    # 3. Save with isolated system-controlled filename
    safe_filename = f"receipt_{current_user.id}_{int(datetime.utcnow().timestamp())}_{os.urandom(4).hex()}{file_extension}"
    file_path = os.path.join(upload_dir, safe_filename)

    # Verify path sits strictly within upload_dir (Path traversal defense)
    if not os.path.abspath(file_path).startswith(upload_dir):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid upload path destination."
        )
    
    try:
        with open(file_path, "wb") as buffer:
            buffer.write(file_content)
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to save uploaded file: {e}"
        )

    raw_ocr_text = ""
    is_pdf = file_extension.lower() == ".pdf"

    # Process PDF
    if is_pdf:
        if pypdf:
            try:
                reader = pypdf.PdfReader(file_path)
                pdf_texts = []
                for page in reader.pages:
                    txt = page.extract_text()
                    if txt:
                        pdf_texts.append(txt)
                raw_ocr_text = "\n".join(pdf_texts).strip()

                # If PDF text is empty (scanned PDF), extract embedded images and run OCR
                if not raw_ocr_text:
                    img_texts = []
                    for page in reader.pages:
                        if hasattr(page, "images"):
                            for img_obj in page.images:
                                tmp_pdf_img = None
                                try:
                                    img_pil = Image.open(io.BytesIO(img_obj.data))
                                    fd, tmp_pdf_img = tempfile.mkstemp(suffix=".png")
                                    os.close(fd)
                                    img_pil.convert("RGB").save(tmp_pdf_img, format="PNG")
                                    ocr_res = execute_multipass_ocr(tmp_pdf_img)
                                    if ocr_res:
                                        img_texts.append(ocr_res)
                                except Exception as img_err:
                                    print(f"Error OCR-ing embedded PDF image: {img_err}")
                                finally:
                                    if tmp_pdf_img and os.path.exists(tmp_pdf_img):
                                        try:
                                            os.remove(tmp_pdf_img)
                                        except Exception:
                                            pass
                    raw_ocr_text = "\n".join(img_texts).strip()
            except Exception as e:
                print(f"PDF extraction warning: {e}")
                raw_ocr_text = ""

    # Process Image with Multi-pass Computer Vision Pipeline
    else:
        raw_ocr_text = execute_multipass_ocr(file_path)

    raw_ocr_text = raw_ocr_text.strip()
    
    if not raw_ocr_text:
        return {
            "merchant": "",
            "amount": 0.0,
            "date": date.today().isoformat(),
            "category_name": "Other",
            "raw_ocr_text": "No readable text could be extracted from this file. Please enter the details manually below.",
            "image_path": file_path,
            "payment_method": "UPI"
        }
    
    # 1. Try AI extraction first if user has active AI provider
    parsed = parse_receipt_with_ai(raw_ocr_text, current_user)
    
    # 2. Fall back to robust statistical heuristic parser if AI returned None
    if not parsed:
        parsed = parse_ocr_text_heuristics(raw_ocr_text)

    return {
        "merchant": parsed["merchant"],
        "amount": parsed["amount"],
        "date": parsed["date"],
        "category_name": parsed["category_name"],
        "raw_ocr_text": raw_ocr_text,
        "image_path": file_path,
        "payment_method": parsed.get("payment_method", "UPI")
    }

@router.post("/confirm", status_code=status.HTTP_201_CREATED)
def confirm_receipt(
    confirm_in: schemas.ReceiptConfirmRequest,
    current_user: models.User = Depends(auth.get_current_user),
    db: Session = Depends(get_db)
):
    try:
        parsed_date = datetime.strptime(confirm_in.date, "%Y-%m-%d").date()
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid date format. Expected YYYY-MM-DD."
        )

    # 1. Resolve Category
    category = db.query(models.Category).filter(
        func.lower(models.Category.name) == func.lower(confirm_in.category_name.strip())
    ).first()
    
    if not category:
        category = db.query(models.Category).filter(models.Category.name == "Other").first()

    # 2. Save manual expense, source='ocr'
    new_expense = models.Expense(
        user_id=current_user.id,
        category_id=category.id,
        merchant=confirm_in.merchant,
        amount=confirm_in.amount,
        date=parsed_date,
        payment_method=confirm_in.payment_method,
        source=models.ExpenseSource.ocr
    )
    db.add(new_expense)
    db.flush() # flush to get new_expense.id

    # 3. Sanitize and validate image_path belongs inside UPLOAD_DIR
    clean_image_path = None
    if confirm_in.image_path:
        upload_dir = os.path.abspath(settings.UPLOAD_DIR)
        target_path = os.path.abspath(confirm_in.image_path)
        if target_path.startswith(upload_dir) and os.path.exists(target_path):
            clean_image_path = target_path

    # 4. Save receipt record linked to expense
    new_receipt = models.Receipt(
        expense_id=new_expense.id,
        user_id=current_user.id,
        image_path=clean_image_path,
        raw_ocr_text=confirm_in.raw_ocr_text,
        verified=True
    )
    db.add(new_receipt)

    try:
        db.commit()
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Failed to confirm expense receipt: {e}"
        )

    return {"status": "success", "message": "Expense saved and receipt verified."}
