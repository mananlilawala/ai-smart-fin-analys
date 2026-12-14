// Receipt OCR actions - receipt.js
document.addEventListener("DOMContentLoaded", () => {
    requireAuth();

    // Drag-Drop Elements
    const dropArea = document.getElementById("dropArea");
    const fileInput = document.getElementById("fileInput");
    
    // Panel Elements
    const uploaderPanel = document.getElementById("uploaderPanel");
    const loaderPanel = document.getElementById("loaderPanel");
    const draftConfirmPanel = document.getElementById("draftConfirmPanel");

    // Loading Step Elements
    const stepUpload = document.getElementById("stepUpload");
    const stepOCR = document.getElementById("stepOCR");
    const stepParse = document.getElementById("stepParse");

    // Draft form fields
    const confirmDraftForm = document.getElementById("confirmDraftForm");
    const draftMerchant = document.getElementById("draftMerchant");
    const draftAmount = document.getElementById("draftAmount");
    const draftDate = document.getElementById("draftDate");
    const draftCategory = document.getElementById("draftCategory");
    const draftMethod = document.getElementById("draftMethod");
    const draftImagePath = document.getElementById("draftImagePath");
    const draftRawOCR = document.getElementById("draftRawOCR");
    
    const cancelDraftBtn = document.getElementById("cancelDraftBtn");

    // Drag Drop listeners
    ['dragenter', 'dragover'].forEach(eventName => {
        dropArea.addEventListener(eventName, (e) => {
            e.preventDefault();
            dropArea.classList.add('dragover');
        }, false);
    });

    ['dragleave', 'drop'].forEach(eventName => {
        dropArea.addEventListener(eventName, (e) => {
            e.preventDefault();
            dropArea.classList.remove('dragover');
        }, false);
    });

    dropArea.addEventListener('drop', (e) => {
        const dt = e.dataTransfer;
        const files = dt.files;
        if (files.length > 0) {
            handleFileUpload(files[0]);
        }
    });

    fileInput.addEventListener('change', () => {
        if (fileInput.files.length > 0) {
            handleFileUpload(fileInput.files[0]);
        }
    });

    cancelDraftBtn.addEventListener("click", () => {
        // Discard draft
        draftConfirmPanel.classList.add("d-none");
        uploaderPanel.classList.remove("d-none");
        confirmDraftForm.reset();
        fileInput.value = "";
    });

    async function handleFileUpload(file) {
        const isPdf = file.name.toLowerCase().endsWith(".pdf") || file.type === "application/pdf";
        const stepUploadText = document.getElementById("stepUploadText");
        const stepOCRText = document.getElementById("stepOCRText");
        const loaderTitle = document.getElementById("loaderTitle");

        if (loaderTitle) loaderTitle.textContent = isPdf ? "Processing PDF Invoice" : "Scanning Receipt Text";
        if (stepUploadText) stepUploadText.textContent = isPdf ? "Saving PDF document" : "Saving receipt image";
        if (stepOCRText) stepOCRText.textContent = isPdf ? "Extracting invoice text & pages" : "Reading OCR character text";

        // Reset steps classes & icons
        stepUpload.className = "loading-progress-step active";
        stepUpload.querySelector("i").className = "fa-solid fa-circle-notch fa-spin";
        stepOCR.className = "loading-progress-step";
        stepOCR.querySelector("i").className = "fa-regular fa-circle";
        stepParse.className = "loading-progress-step";
        stepParse.querySelector("i").className = "fa-regular fa-circle";
        
        // Show loader
        uploaderPanel.classList.add("d-none");
        loaderPanel.classList.remove("d-none");

        // Step 1: Uploading visual animation
        setTimeout(() => {
            stepUpload.className = "loading-progress-step completed";
            stepUpload.querySelector("i").className = "fa-solid fa-circle-check";
            
            stepOCR.className = "loading-progress-step active";
            stepOCR.querySelector("i").className = "fa-solid fa-circle-notch fa-spin";
        }, 400);

        // Step 2: OCR scanning visual animation
        setTimeout(() => {
            stepOCR.className = "loading-progress-step completed";
            stepOCR.querySelector("i").className = "fa-solid fa-circle-check";
            
            stepParse.className = "loading-progress-step active";
            stepParse.querySelector("i").className = "fa-solid fa-circle-notch fa-spin";
            
            // Trigger actual API call
            uploadAndParseReceipt(file);
        }, 800);
    }

    async function uploadAndParseReceipt(file) {
        const formData = new FormData();
        formData.append("file", file);

        try {
            const token = getToken();
            const res = await fetch("/expenses/receipt", {
                method: "POST",
                headers: {
                    "Authorization": `Bearer ${token}`
                },
                body: formData
            });

            if (!res.ok) {
                let errMsg = "OCR pipeline request failed";
                try {
                    const errBody = await res.json();
                    if (errBody.detail) errMsg = errBody.detail;
                } catch (_) {}
                throw new Error(errMsg);
            }

            const data = await res.json();
            fileInput.value = "";

            // Completed final step animation
            stepParse.className = "loading-progress-step completed";
            stepParse.querySelector("i").className = "fa-solid fa-circle-check";

            setTimeout(() => {
                // Hide loader panel
                loaderPanel.classList.add("d-none");
                
                // Populate draft fields
                draftMerchant.value = data.merchant || "";
                draftAmount.value = data.amount || 0.0;
                draftDate.value = data.date || new Date().toISOString().split('T')[0];
                draftCategory.value = data.category_name || "Other";
                if (data.payment_method && draftMethod) draftMethod.value = data.payment_method;
                draftImagePath.value = data.image_path || "";
                draftRawOCR.value = data.raw_ocr_text || "";

                const rawOCRDisplay = document.getElementById("rawOCRDisplay");
                if (rawOCRDisplay) {
                    rawOCRDisplay.textContent = data.raw_ocr_text || "(No raw OCR text captured)";
                }

                // Show confirmation panel
                draftConfirmPanel.classList.remove("d-none");
            }, 400);

        } catch (err) {
            console.error("Receipt OCR upload failed:", err);
            fileInput.value = "";
            alert(`OCR Error: ${err.message}`);
            loaderPanel.classList.add("d-none");
            uploaderPanel.classList.remove("d-none");
        }
    }

    // Confirmation submission form
    confirmDraftForm.addEventListener("submit", async (e) => {
        e.preventDefault();

        const payload = {
            merchant: draftMerchant.value.trim(),
            amount: parseFloat(draftAmount.value),
            date: draftDate.value,
            category_name: draftCategory.value,
            raw_ocr_text: draftRawOCR.value,
            image_path: draftImagePath.value,
            payment_method: draftMethod.value
        };

        try {
            const res = await apiFetch("/expenses/receipt/confirm", {
                method: "POST",
                body: JSON.stringify(payload)
            });

            if (!res.ok) {
                throw new Error("Failed to confirm receipt entry");
            }

            // Redirect back to transactions ledger
            window.location.href = "/static/transactions.html";

        } catch (err) {
            console.error("Confirmation error:", err);
            alert("Failed to confirm ledger entry. Verify details.");
        }
    });

    // Logout handling
    const logoutBtnSidebar = document.getElementById("logoutBtnSidebar");
    const logoutBtnMobile = document.getElementById("logoutBtnMobile");
    if (logoutBtnSidebar) logoutBtnSidebar.addEventListener("click", performLogout);
    if (logoutBtnMobile) logoutBtnMobile.addEventListener("click", performLogout);

    function performLogout(e) {
        e.preventDefault();
        removeToken();
        window.location.href = "/static/login.html";
    }
});
