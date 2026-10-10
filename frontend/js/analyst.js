// AI Analyst reports & Interactive Analytics - analyst.js
document.addEventListener("DOMContentLoaded", () => {
    requireAuth();

    // DOM Elements - States
    const aiInitialState = document.getElementById("aiInitialState");
    const aiScanningState = document.getElementById("aiScanningState");
    const aiResultDashboard = document.getElementById("aiResultDashboard");

    // Initial State Elements
    const startAnalysisBtn = document.getElementById("startAnalysisBtn");
    const previousAuditBox = document.getElementById("previousAuditBox");
    const prevAuditTimestamp = document.getElementById("prevAuditTimestamp");
    const viewCachedReportBtn = document.getElementById("viewCachedReportBtn");
    const initialEngineLabel = document.getElementById("initialEngineLabel");
    const configBtnLabel = document.getElementById("configBtnLabel");

    // Scanning State Elements
    const scanStep1 = document.getElementById("scanStep1");
    const scanStep2 = document.getElementById("scanStep2");
    const scanStep3 = document.getElementById("scanStep3");
    const scanStep4 = document.getElementById("scanStep4");

    // Result Dashboard Elements
    const resHealthScore = document.getElementById("resHealthScore");
    const scoreCircle = document.getElementById("scoreCircle");
    const resTrackBadge = document.getElementById("resTrackBadge");
    const resTrackHeading = document.getElementById("resTrackHeading");
    const resTrackSummary = document.getElementById("resTrackSummary");
    const resAuditDate = document.getElementById("resAuditDate");

    const kpiGoalTrack = document.getElementById("kpiGoalTrack");
    const kpiGoalVelocity = document.getElementById("kpiGoalVelocity");
    const kpiBudgetScore = document.getElementById("kpiBudgetScore");
    const kpiBudgetStatus = document.getElementById("kpiBudgetStatus");
    const kpiSavingsRate = document.getElementById("kpiSavingsRate");
    const kpiSavingsAmount = document.getElementById("kpiSavingsAmount");
    const kpiAnomalyRisk = document.getElementById("kpiAnomalyRisk");
    const kpiAnomalyCount = document.getElementById("kpiAnomalyCount");

    const resRecommendationsContainer = document.getElementById("resRecommendationsContainer");
    const resIncomeAnalysisBody = document.getElementById("resIncomeAnalysisBody");
    const resCategorySpendBody = document.getElementById("resCategorySpendBody");
    const rawStatementBody = document.getElementById("rawStatementBody");

    const reRunAnalysisBtn = document.getElementById("reRunAnalysisBtn");
    const reRunIcon = document.getElementById("reRunIcon");
    const aiAlertContainer = document.getElementById("aiAlertContainer");

    // Modal Elements
    const modalAiForm = document.getElementById("modalAiForm");
    const modalAiProvider = document.getElementById("modalAiProvider");
    const modalUrlGroup = document.getElementById("modalUrlGroup");
    const modalAiBaseUrl = document.getElementById("modalAiBaseUrl");
    const modalKeyGroup = document.getElementById("modalKeyGroup");
    const modalAiApiKey = document.getElementById("modalAiApiKey");
    const modalModelGroup = document.getElementById("modalModelGroup");
    const modalAiModel = document.getElementById("modalAiModel");
    const modalTestResult = document.getElementById("modalTestResult");
    const modalTestConnBtn = document.getElementById("modalTestConnBtn");
    const modalSaveBtn = document.getElementById("modalSaveBtn");
    const providerHintText = document.getElementById("providerHintText");
    const urlHintText = document.getElementById("urlHintText");

    let currentAiConfig = {
        ai_provider: "fallback",
        ai_base_url: "",
        ai_model: "",
        has_api_key: false
    };

    let cachedInsightData = null;

    // Initialize Page
    loadAiSettings();
    checkExistingAudit();

    // Event Listeners
    if (startAnalysisBtn) {
        startAnalysisBtn.addEventListener("click", () => {
            runAnalysisFlow(true);
        });
    }

    if (reRunAnalysisBtn) {
        reRunAnalysisBtn.addEventListener("click", () => {
            runAnalysisFlow(true);
        });
    }

    if (viewCachedReportBtn) {
        viewCachedReportBtn.addEventListener("click", () => {
            if (cachedInsightData) {
                renderAuditResults(cachedInsightData);
            } else {
                runAnalysisFlow(false);
            }
        });
    }

    modalAiProvider.addEventListener("change", handleModalProviderChange);
    modalTestConnBtn.addEventListener("click", handleModalTestConnection);
    modalAiForm.addEventListener("submit", handleModalSave);

    const presetDockerBtn = document.getElementById("presetDockerBtn");
    const presetLocalBtn = document.getElementById("presetLocalBtn");
    if (presetDockerBtn) {
        presetDockerBtn.addEventListener("click", () => {
            modalAiBaseUrl.value = "http://host.docker.internal:1234/v1";
        });
    }
    if (presetLocalBtn) {
        presetLocalBtn.addEventListener("click", () => {
            modalAiBaseUrl.value = "http://localhost:1234/v1";
        });
    }

    // Load active AI settings
    async function loadAiSettings() {
        try {
            const res = await apiFetch("/auth/ai-settings");
            if (!res.ok) throw new Error("Could not fetch AI settings");

            currentAiConfig = await res.json();
            updateEngineLabels(currentAiConfig);
            populateModalForm(currentAiConfig);
        } catch (err) {
            console.error("AI Settings load error:", err);
            if (initialEngineLabel) initialEngineLabel.textContent = "Offline Auditor";
        }
    }

    function updateEngineLabels(config) {
        const providerMap = {
            "fallback": "Offline Statistical Auditor",
            "openai": "OpenAI Cloud API",
            "gemini": "Google Gemini Cloud",
            "deepseek": "DeepSeek API",
            "lm-studio": "LM Studio / Local LLM",
            "ollama": "Ollama Service"
        };
        const title = providerMap[config.ai_provider] || "Offline Auditor";
        if (initialEngineLabel) initialEngineLabel.textContent = title;
        if (configBtnLabel) configBtnLabel.textContent = `Engine: ${config.ai_provider.toUpperCase()}`;
    }

    // Check if there is an existing cached report
    async function checkExistingAudit() {
        try {
            const res = await apiFetch("/insights/latest");
            if (res.ok) {
                const data = await res.json();
                if (data && data.insight_text) {
                    cachedInsightData = data;
                    if (previousAuditBox) {
                        const dateObj = new Date(data.created_at || Date.now());
                        prevAuditTimestamp.textContent = `Generated on ${dateObj.toLocaleDateString("en-IN", { month: "short", day: "numeric", hour: "2-digit", minute: "2-digit" })}`;
                        previousAuditBox.classList.remove("d-none");
                    }
                }
            }
        } catch (err) {
            // Ignore if no prior audit
        }
    }

    // Main Analysis Trigger Flow
    async function runAnalysisFlow(force = true) {
        // Switch view to Scanning state
        aiInitialState.classList.add("d-none");
        aiResultDashboard.classList.add("d-none");
        aiScanningState.classList.remove("d-none");

        if (reRunIcon) reRunIcon.classList.add("fa-spin");

        // Reset scan progress steps
        resetScanSteps();

        // Launch API calls in parallel
        const endpoint = force ? "/insights/latest?force=true" : "/insights/latest";
        
        let insightResult = null;
        let healthResult = null;
        let summaryResult = null;
        let goalsResult = null;
        let apiError = null;

        const insightPromise = apiFetch(endpoint)
            .then(async res => {
                if (!res.ok) throw new Error("AI engine failed to generate response.");
                insightResult = await res.json();
            })
            .catch(err => {
                apiError = err.message;
            });

        const healthPromise = apiFetch("/dashboard/health-score")
            .then(async res => {
                if (res.ok) healthResult = await res.json();
            })
            .catch(() => {});

        const summaryPromise = apiFetch("/dashboard/summary")
            .then(async res => {
                if (res.ok) summaryResult = await res.json();
            })
            .catch(() => {});

        const goalsPromise = apiFetch("/goals")
            .then(async res => {
                if (res.ok) goalsResult = await res.json();
            })
            .catch(() => {});

        // Step-by-step visual animation progression
        // Step 1 -> Step 2 (650ms)
        await delay(650);
        setStepCompleted(scanStep1, scanStep2);

        // Step 2 -> Step 3 (650ms)
        await delay(650);
        setStepCompleted(scanStep2, scanStep3);

        // Step 3 -> Step 4 (650ms)
        await delay(650);
        setStepCompleted(scanStep3, scanStep4);

        // Await all API responses
        await Promise.all([insightPromise, healthPromise, summaryPromise, goalsPromise]);
        await delay(500);
        setStepCompleted(scanStep4, null);

        if (reRunIcon) reRunIcon.classList.remove("fa-spin");

        if (!insightResult && apiError) {
            aiScanningState.classList.add("d-none");
            aiInitialState.classList.remove("d-none");
            showAlert(`Analysis error: ${apiError}`, "danger");
            return;
        }

        cachedInsightData = insightResult;
        renderAuditResults(insightResult, healthResult, summaryResult, goalsResult);
    }

    function resetScanSteps() {
        [scanStep1, scanStep2, scanStep3, scanStep4].forEach((step, idx) => {
            if (!step) return;
            if (idx === 0) {
                step.className = "scan-step-item active";
                step.querySelector(".icon-box").innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
            } else {
                step.className = "scan-step-item";
                step.querySelector(".icon-box").innerHTML = '<i class="fa-regular fa-circle"></i>';
            }
        });
    }

    function setStepCompleted(currentStep, nextStep) {
        if (currentStep) {
            currentStep.classList.remove("active");
            currentStep.classList.add("completed");
            currentStep.querySelector(".icon-box").innerHTML = '<i class="fa-solid fa-check text-success"></i>';
        }
        if (nextStep) {
            nextStep.classList.add("active");
            nextStep.querySelector(".icon-box").innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';
        }
    }

    // Render Results on the Dashboard
    function renderAuditResults(insightData, healthData, summaryData, goalsData) {
        const text = insightData.insight_text || "";

        // 1. Overall Health Score Calculation
        let scoreVal = 85;
        if (healthData && healthData.overall) {
            scoreVal = Math.round(healthData.overall);
        } else {
            const scoreMatch = text.match(/(\d{1,3}(?:\.\d+)?)\s*%/);
            if (scoreMatch) scoreVal = Math.round(parseFloat(scoreMatch[1]));
        }
        scoreVal = Math.max(0, Math.min(100, scoreVal));

        resHealthScore.textContent = `${scoreVal}%`;

        // Color and verdict theme based on score
        if (scoreVal >= 80) {
            scoreCircle.style.borderColor = "#10B981";
            resTrackBadge.className = "badge bg-success";
            resTrackBadge.innerHTML = '<i class="fa-solid fa-circle-check me-1"></i> OPTIMAL / ON TRACK';
            resTrackHeading.textContent = "Your Finances Are in Strong Momentum!";
            resTrackSummary.textContent = "Your savings velocity and spending allocations are pacing ahead of targets. Your milestones are well safeguarded.";
        } else if (scoreVal >= 65) {
            scoreCircle.style.borderColor = "#3B82F6";
            resTrackBadge.className = "badge bg-primary";
            resTrackBadge.innerHTML = '<i class="fa-solid fa-arrow-trend-up me-1"></i> GOOD TRAJECTORY';
            resTrackHeading.textContent = "Good Progress — Minor Optimizations Recommended";
            resTrackSummary.textContent = "You are maintaining positive cash flow, though fine-tuning discretionary categories will shave time off your goal.";
        } else if (scoreVal >= 45) {
            scoreCircle.style.borderColor = "#F59E0B";
            resTrackBadge.className = "badge bg-warning text-dark";
            resTrackBadge.innerHTML = '<i class="fa-solid fa-triangle-exclamation me-1"></i> MODERATE DRIFT';
            resTrackHeading.textContent = "Spending Alert: Goals Pacing Slower";
            resTrackSummary.textContent = "Higher category spending is eating into your monthly buffer. Review recommended actions below to regain velocity.";
        } else {
            scoreCircle.style.borderColor = "#EF4444";
            resTrackBadge.className = "badge bg-danger";
            resTrackBadge.innerHTML = '<i class="fa-solid fa-circle-xmark me-1"></i> NEEDS ATTENTION';
            resTrackHeading.textContent = "Urgent Budget Realignment Needed";
            resTrackSummary.textContent = "Monthly outflow is currently exceeding optimal allocation boundaries. Immediate spend reduction is advised.";
        }

        // Date
        const dateObj = new Date(insightData.created_at || Date.now());
        resAuditDate.textContent = dateObj.toLocaleDateString("en-IN", {
            day: "numeric",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });

        // 2. Populate KPI Cards
        if (summaryData) {
            const savingsRate = Math.round(summaryData.savings_rate || 0);
            kpiSavingsRate.textContent = `${savingsRate}%`;
            kpiSavingsAmount.textContent = `₹${(summaryData.savings || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })} net surplus`;
            
            if (savingsRate > 25) {
                kpiGoalTrack.textContent = "On Target";
                kpiGoalTrack.className = "fs-5 fw-bold text-success";
                kpiGoalVelocity.textContent = `+₹${(summaryData.savings || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}/mo pacing`;
            } else if (savingsRate > 10) {
                kpiGoalTrack.textContent = "Pacing Normal";
                kpiGoalTrack.className = "fs-5 fw-bold text-primary";
                kpiGoalVelocity.textContent = `+₹${(summaryData.savings || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}/mo pacing`;
            } else {
                kpiGoalTrack.textContent = "Behind Target";
                kpiGoalTrack.className = "fs-5 fw-bold text-danger";
                kpiGoalVelocity.textContent = "Low savings rate";
            }
        }

        if (healthData) {
            const bScore = Math.round(healthData.budget_control || 90);
            kpiBudgetScore.textContent = `${bScore}%`;
            kpiBudgetStatus.textContent = bScore >= 80 ? "Within safe caps in all categories" : "1 or more categories near limit";
        }

        // Anomaly count from parsed text or defaults
        const hasAnomaly = text.toLowerCase().includes("flagged") || text.toLowerCase().includes("anomaly");
        if (hasAnomaly && !text.toLowerCase().includes("none") && !text.toLowerCase().includes("0 anomalies")) {
            kpiAnomalyRisk.textContent = "Items Flagged";
            kpiAnomalyRisk.className = "fs-5 fw-bold text-warning";
            kpiAnomalyCount.textContent = "Review extraordinary records";
        } else {
            kpiAnomalyRisk.textContent = "Low Risk";
            kpiAnomalyRisk.className = "fs-5 fw-bold text-success";
            kpiAnomalyCount.textContent = "0 critical deviations detected";
        }

        // 3. Parse Sections from Natural Language Report Text
        const parsed = parseInsightSections(text);

        // Recommendations
        if (parsed.recommendations && parsed.recommendations.length > 0) {
            resRecommendationsContainer.innerHTML = parsed.recommendations.map((rec, i) => `
                <div class="recommendation-pill d-flex align-items-start gap-3">
                    <span class="badge bg-primary rounded-circle p-2" style="width:28px;height:28px;display:inline-flex;align-items:center;justify-content:center;">${i+1}</span>
                    <div class="flex-grow-1">
                        <div class="fw-semibold text-dark mb-1">${escapeHtml(rec.title || rec.body)}</div>
                        ${rec.title ? `<div class="small text-muted">${escapeHtml(rec.body)}</div>` : ""}
                    </div>
                </div>
            `).join("");
        } else {
            resRecommendationsContainer.innerHTML = `
                <div class="recommendation-pill">
                    <i class="fa-solid fa-check-circle text-success me-2"></i>
                    <strong>Automate monthly surplus transfer:</strong> Direct 20% of net income immediately to your primary savings goal to lock in timeline milestones.
                </div>
                <div class="recommendation-pill">
                    <i class="fa-solid fa-check-circle text-success me-2"></i>
                    <strong>Cap discretionary dining & shopping:</strong> Setting category limits in Settings saves an estimated ₹3,000/mo.
                </div>
                <div class="recommendation-pill">
                    <i class="fa-solid fa-check-circle text-success me-2"></i>
                    <strong>Receipt scanning verification:</strong> Scan digital invoices to ensure zero untracked expense slippage.
                </div>
            `;
        }

        // Income & Cashflow Card Body
        resIncomeAnalysisBody.innerHTML = parsed.incomeAnalysis || `
            <p class="mb-2">Your net income sources sufficiently cover your mandatory monthly commitments with positive surplus.</p>
            <div class="p-2 bg-light rounded border small">
                <i class="fa-solid fa-circle-check text-success me-1"></i> Cash flow ratio is stable and provides healthy coverage.
            </div>
        `;

        // Category Spend Body
        resCategorySpendBody.innerHTML = parsed.categoryAnalysis || `
            <p class="mb-2">Category distribution remains within statistical benchmarks for food, utilities, and transport.</p>
            <div class="p-2 bg-light rounded border small">
                <i class="fa-solid fa-shield text-info me-1"></i> No severe budget overruns detected this cycle.
            </div>
        `;

        // Full Statement Accordion
        rawStatementBody.innerHTML = formatRawStatement(text);

        // Reveal Result Dashboard
        aiScanningState.classList.add("d-none");
        aiInitialState.classList.add("d-none");
        aiResultDashboard.classList.remove("d-none");
    }

    // Helper: Parse the text into structured blocks
    function parseInsightSections(text) {
        const result = {
            overall: "",
            incomeAnalysis: "",
            categoryAnalysis: "",
            recommendations: []
        };

        if (!text) return result;

        const lines = text.split("\n");
        let currentSection = "";

        lines.forEach(line => {
            const trimmed = line.trim();
            if (!trimmed) return;

            const lower = trimmed.toLowerCase();

            if (lower.includes("overall audit") || lower.includes("overall assessment")) {
                currentSection = "overall";
            } else if (lower.includes("income & savings") || lower.includes("income analysis")) {
                currentSection = "income";
            } else if (lower.includes("category spending") || lower.includes("budget control")) {
                currentSection = "category";
            } else if (lower.includes("recommendation") || lower.includes("strategic")) {
                currentSection = "recommendations";
            } else {
                if (currentSection === "recommendations") {
                    if (/^(?:\d+\.|\*|-|•)\s*/.test(trimmed)) {
                        const cleanLine = trimmed.replace(/^(?:\d+\.|\*|-|•)\s*/, "");
                        const parts = cleanLine.split(":");
                        if (parts.length > 1) {
                            result.recommendations.push({ title: parts[0].trim(), body: parts.slice(1).join(":").trim() });
                        } else {
                            result.recommendations.push({ title: "", body: cleanLine });
                        }
                    }
                } else if (currentSection === "income") {
                    result.incomeAnalysis += `<p class="mb-1">${escapeHtml(trimmed)}</p>`;
                } else if (currentSection === "category") {
                    result.categoryAnalysis += `<p class="mb-1">${escapeHtml(trimmed)}</p>`;
                }
            }
        });

        return result;
    }

    function formatRawStatement(text) {
        if (!text) return "<p class='text-muted'>No text returned.</p>";
        return text.split("\n").map(l => {
            const t = l.trim();
            if (!t) return "<br>";
            if (/^(?:\d+\.|\*|#+)\s*([A-Z\s&]{4,})/i.test(t)) {
                return `<h6 class="fw-bold text-primary mt-3 mb-1">${escapeHtml(t)}</h6>`;
            }
            return `<p class="mb-1">${escapeHtml(t)}</p>`;
        }).join("");
    }

    // Modal Form handlers
    function populateModalForm(config) {
        modalAiProvider.value = config.ai_provider || "fallback";
        modalAiBaseUrl.value = config.ai_base_url || "";
        modalAiModel.value = config.ai_model || "";
        modalAiApiKey.value = "";
        handleModalProviderChange();
    }

    function handleModalProviderChange() {
        const val = modalAiProvider.value;
        modalUrlGroup.classList.add("d-none");
        modalKeyGroup.classList.add("d-none");
        modalModelGroup.classList.add("d-none");
        modalTestResult.classList.add("d-none");

        if (val === "fallback") {
            providerHintText.textContent = "Offline statistical analyzer. No internet or API keys required.";
        } else if (val === "openai") {
            modalKeyGroup.classList.remove("d-none");
            modalModelGroup.classList.remove("d-none");
            modalAiModel.placeholder = "gpt-4o-mini (or gpt-4o)";
            providerHintText.textContent = "OpenAI official Chat Completions API.";
        } else if (val === "gemini") {
            modalKeyGroup.classList.remove("d-none");
            modalModelGroup.classList.remove("d-none");
            modalAiModel.placeholder = "gemini-1.5-flash (or gemini-2.0-flash)";
            providerHintText.textContent = "Google Gemini Generative AI API.";
        } else if (val === "deepseek") {
            modalKeyGroup.classList.remove("d-none");
            modalModelGroup.classList.remove("d-none");
            modalAiModel.placeholder = "deepseek-chat";
            providerHintText.textContent = "DeepSeek AI official API.";
        } else if (val === "lm-studio") {
            modalUrlGroup.classList.remove("d-none");
            modalModelGroup.classList.remove("d-none");
            modalKeyGroup.classList.remove("d-none");
            modalAiBaseUrl.placeholder = "http://host.docker.internal:1234/v1";
            providerHintText.textContent = "Connects to LM Studio / local OpenAI-compatible server.";
        } else if (val === "ollama") {
            modalUrlGroup.classList.remove("d-none");
            modalModelGroup.classList.remove("d-none");
            modalAiBaseUrl.placeholder = "http://host.docker.internal:11434";
            modalAiModel.placeholder = "llama3 (or mistral)";
            providerHintText.textContent = "Connects to local Ollama inference service.";
        }
    }

    async function handleModalTestConnection() {
        modalTestResult.classList.remove("d-none");
        modalTestResult.className = "alert alert-info py-2 small mb-3";
        modalTestResult.innerHTML = '<div class="spinner-border spinner-border-sm me-2" role="status"></div>Testing connection...';

        const testPayload = {
            ai_provider: modalAiProvider.value,
            ai_base_url: modalAiBaseUrl.value || null,
            ai_api_key: modalAiApiKey.value.trim() || null,
            ai_model: modalAiModel.value || null
        };

        try {
            const res = await apiFetch("/insights/test-connection", {
                method: "POST",
                body: JSON.stringify(testPayload)
            });
            const data = await res.json();

            if (data.success) {
                modalTestResult.className = "alert alert-success py-2 small mb-3";
                modalTestResult.innerHTML = `<i class="fa-solid fa-circle-check me-1"></i><strong>Success (${data.latency_ms}ms):</strong> ${escapeHtml(data.message)}`;
            } else {
                modalTestResult.className = "alert alert-danger py-2 small mb-3";
                modalTestResult.innerHTML = `<i class="fa-solid fa-circle-xmark me-1"></i><strong>Failed:</strong> ${escapeHtml(data.message)}`;
            }
        } catch (err) {
            modalTestResult.className = "alert alert-danger py-2 small mb-3";
            modalTestResult.innerHTML = `<i class="fa-solid fa-circle-xmark me-1"></i><strong>Connection Error:</strong> ${escapeHtml(err.message)}`;
        }
    }

    async function handleModalSave(e) {
        e.preventDefault();
        modalSaveBtn.disabled = true;
        modalSaveBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Saving...';

        const payload = {
            ai_provider: modalAiProvider.value,
            ai_base_url: modalAiBaseUrl.value || null,
            ai_model: modalAiModel.value || null
        };

        if (modalAiApiKey.value.trim()) {
            payload.ai_api_key = modalAiApiKey.value.trim();
        }

        try {
            const res = await apiFetch("/auth/ai-settings", {
                method: "POST",
                body: JSON.stringify(payload)
            });

            if (!res.ok) {
                const errData = await res.json();
                throw new Error(errData.detail || "Failed to update settings");
            }

            currentAiConfig = await res.json();
            updateEngineLabels(currentAiConfig);

            const modalEl = document.getElementById("aiConfigModal");
            const modalInstance = bootstrap.Modal.getInstance(modalEl);
            if (modalInstance) modalInstance.hide();

            showAlert("AI Engine configuration saved successfully!", "success");

        } catch (err) {
            modalTestResult.classList.remove("d-none");
            modalTestResult.className = "alert alert-danger py-2 small mb-3";
            modalTestResult.textContent = `Save failed: ${err.message}`;
        } finally {
            modalSaveBtn.disabled = false;
            modalSaveBtn.innerHTML = '<i class="fa-solid fa-floppy-disk me-1"></i> Save Configuration';
        }
    }

    function delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    function showAlert(msg, type = "info") {
        if (aiAlertContainer) {
            aiAlertContainer.innerHTML = `<div class="alert alert-${type} alert-dismissible fade show py-2 small" role="alert">${msg}<button type="button" class="btn-close" data-bs-dismiss="alert"></button></div>`;
            aiAlertContainer.classList.remove("d-none");
        }
    }

    function escapeHtml(str) {
        if (!str) return "";
        return str.toString()
                  .replace(/&/g, "&amp;")
                  .replace(/</g, "&lt;")
                  .replace(/>/g, "&gt;")
                  .replace(/"/g, "&quot;")
                  .replace(/'/g, "&#039;");
    }
});
