// ==============================================================================
// SMARTFINANCE AI FINANCIAL ANALYST — analyst.js (v2.1.0)
// Autonomous Forensic Engine, Z-Score Anomaly Scan, & Conversational Copilot
// ==============================================================================

document.addEventListener("DOMContentLoaded", () => {
    requireAuth();

    // Setup Logout buttons
    const logoutBtnSidebar = document.getElementById("logoutBtnSidebar");
    const logoutBtnMobile = document.getElementById("logoutBtnMobile");
    [logoutBtnSidebar, logoutBtnMobile].forEach(btn => {
        if (btn) {
            btn.addEventListener("click", (e) => {
                e.preventDefault();
                removeToken();
                window.location.href = "/static/login.html";
            });
        }
    });

    // -------------------------------------------------------------------------
    // DOM Element References
    // -------------------------------------------------------------------------
    // States
    const aiInitialState = document.getElementById("aiInitialState");
    const aiScanningState = document.getElementById("aiScanningState");
    const aiResultDashboard = document.getElementById("aiResultDashboard");
    const aiAlertContainer = document.getElementById("aiAlertContainer");

    // Launchpad
    const startAnalysisBtn = document.getElementById("startAnalysisBtn");
    const topRunAuditBtn = document.getElementById("topRunAuditBtn");
    const previousAuditBox = document.getElementById("previousAuditBox");
    const prevAuditTimestamp = document.getElementById("prevAuditTimestamp");
    const viewCachedReportBtn = document.getElementById("viewCachedReportBtn");
    const initialEngineLabel = document.getElementById("initialEngineLabel");
    const configBtnLabel = document.getElementById("configBtnLabel");
    const engineStatusMeta = document.getElementById("engineStatusMeta");
    const telemetryLedgerSpan = document.getElementById("telemetryLedgerSpan");
    const scopeChips = document.querySelectorAll(".scope-chip");

    // Scanning State
    const scanStep1 = document.getElementById("scanStep1");
    const scanStep2 = document.getElementById("scanStep2");
    const scanStep3 = document.getElementById("scanStep3");
    const scanStep4 = document.getElementById("scanStep4");
    const scanProgressFill = document.getElementById("scanProgressFill");
    const scanPercentText = document.getElementById("scanPercentText");
    const scanMainTitle = document.getElementById("scanMainTitle");
    const scanSubtitle = document.getElementById("scanSubtitle");

    // Results Dashboard
    const resHealthScore = document.getElementById("resHealthScore");
    const gaugeMeterCircle = document.getElementById("gaugeMeterCircle");
    const scoreGradeBadge = document.getElementById("scoreGradeBadge");
    const resTrackBadge = document.getElementById("resTrackBadge");
    const resTrackHeading = document.getElementById("resTrackHeading");
    const resTrackSummary = document.getElementById("resTrackSummary");
    const resAuditDate = document.getElementById("resAuditDate");
    const resProviderBadge = document.getElementById("resProviderBadge");

    const kpiSavingsRate = document.getElementById("kpiSavingsRate");
    const kpiSavingsAmount = document.getElementById("kpiSavingsAmount");
    const kpiSavingsBenchmark = document.getElementById("kpiSavingsBenchmark");
    const kpiBudgetScore = document.getElementById("kpiBudgetScore");
    const kpiBudgetStatus = document.getElementById("kpiBudgetStatus");
    const kpiAnomalyRisk = document.getElementById("kpiAnomalyRisk");
    const kpiAnomalyCount = document.getElementById("kpiAnomalyCount");
    const kpiGoalTrack = document.getElementById("kpiGoalTrack");
    const kpiGoalVelocity = document.getElementById("kpiGoalVelocity");
    const kpiGoalEta = document.getElementById("kpiGoalEta");

    // Dimension bars
    const dimCashFlowBar = document.getElementById("dimCashFlowBar");
    const dimCashFlowVal = document.getElementById("dimCashFlowVal");
    const dimSavingsBar = document.getElementById("dimSavingsBar");
    const dimSavingsVal = document.getElementById("dimSavingsVal");
    const dimBudgetBar = document.getElementById("dimBudgetBar");
    const dimBudgetVal = document.getElementById("dimBudgetVal");
    const dimRecurringBar = document.getElementById("dimRecurringBar");
    const dimRecurringVal = document.getElementById("dimRecurringVal");
    const dimStabilityBar = document.getElementById("dimStabilityBar");
    const dimStabilityVal = document.getElementById("dimStabilityVal");

    // Recommendations & Content Blocks
    const resRecommendationsContainer = document.getElementById("resRecommendationsContainer");
    const resIncomeAnalysisBody = document.getElementById("resIncomeAnalysisBody");
    const resCategorySpendBody = document.getElementById("resCategorySpendBody");
    const rawStatementBody = document.getElementById("rawStatementBody");

    const reRunAnalysisBtn = document.getElementById("reRunAnalysisBtn");
    const reRunIcon = document.getElementById("reRunIcon");
    const printReportBtn = document.getElementById("printReportBtn");
    const copyBriefBtn = document.getElementById("copyBriefBtn");
    const copyFullStatementBtn = document.getElementById("copyFullStatementBtn");

    // Tab Navigation
    const analystTabBtns = document.querySelectorAll(".analyst-tab-btn");
    const tabPanes = document.querySelectorAll(".tab-pane-content");
    const tabAnomalyCountBadge = document.getElementById("tabAnomalyCountBadge");
    const tabBudgetCountBadge = document.getElementById("tabBudgetCountBadge");

    // Copilot
    const quickCopilotBtn = document.getElementById("quickCopilotBtn");
    const copilotForm = document.getElementById("copilotForm");
    const copilotInput = document.getElementById("copilotInput");
    const copilotSendBtn = document.getElementById("copilotSendBtn");
    const copilotMessages = document.getElementById("copilotMessages");
    const copilotClearBtn = document.getElementById("copilotClearBtn");
    const copilotQuickChips = document.getElementById("copilotQuickChips");

    // Anomaly Inspector & Budget Matrix
    const anomaliesListContainer = document.getElementById("anomaliesListContainer");
    const budgetMatrixContainer = document.getElementById("budgetMatrixContainer");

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
    const toggleKeyVisibilityBtn = document.getElementById("toggleKeyVisibilityBtn");
    const presetDockerBtn = document.getElementById("presetDockerBtn");
    const presetLocalBtn = document.getElementById("presetLocalBtn");

    // Internal State
    let currentAiConfig = {
        ai_provider: "fallback",
        ai_base_url: "",
        ai_model: "",
        has_api_key: false
    };

    let activeScope = "comprehensive";
    let cachedInsightData = null;
    let cachedHealthData = null;
    let cachedSummaryData = null;
    let cachedGoalsData = null;
    let cachedAnomaliesData = [];
    let cachedBudgetsData = [];
    let userCurrency = "₹";

    // -------------------------------------------------------------------------
    // Initialization
    // -------------------------------------------------------------------------
    loadAiSettings();
    checkExistingAudit();
    loadHeroTelemetry();
    setupEventListeners();

    // -------------------------------------------------------------------------
    // Event Listeners Setup
    // -------------------------------------------------------------------------
    function setupEventListeners() {
        // Trigger Audit
        if (startAnalysisBtn) {
            startAnalysisBtn.addEventListener("click", () => runAnalysisFlow(true));
        }
        if (topRunAuditBtn) {
            topRunAuditBtn.addEventListener("click", () => runAnalysisFlow(true));
        }
        if (reRunAnalysisBtn) {
            reRunAnalysisBtn.addEventListener("click", () => runAnalysisFlow(true));
        }
        if (viewCachedReportBtn) {
            viewCachedReportBtn.addEventListener("click", () => {
                if (cachedInsightData) {
                    renderAuditResults(cachedInsightData, cachedHealthData, cachedSummaryData, cachedGoalsData, cachedAnomaliesData, cachedBudgetsData);
                } else {
                    runAnalysisFlow(false);
                }
            });
        }

        // Scope Chips
        scopeChips.forEach(chip => {
            chip.addEventListener("click", () => {
                scopeChips.forEach(c => c.classList.remove("active"));
                chip.classList.add("active");
                activeScope = chip.dataset.scope || "comprehensive";
            });
        });

        // Tabs
        analystTabBtns.forEach(btn => {
            btn.addEventListener("click", () => {
                const targetTabId = btn.dataset.tab;
                switchTab(targetTabId);
            });
        });

        // Quick Copilot Button in Header
        if (quickCopilotBtn) {
            quickCopilotBtn.addEventListener("click", () => {
                // If on initial state, ensure we reveal dashboard or switch view
                if (!aiResultDashboard.classList.contains("d-none")) {
                    switchTab("tab-copilot");
                    copilotInput.focus();
                } else {
                    // Show dashboard with cached or fresh run
                    if (cachedInsightData) {
                        renderAuditResults(cachedInsightData, cachedHealthData, cachedSummaryData, cachedGoalsData, cachedAnomaliesData, cachedBudgetsData);
                        switchTab("tab-copilot");
                        copilotInput.focus();
                    } else {
                        runAnalysisFlow(false).then(() => {
                            switchTab("tab-copilot");
                            copilotInput.focus();
                        });
                    }
                }
            });
        }

        // Print & Copy Actions
        if (printReportBtn) {
            printReportBtn.addEventListener("click", () => {
                window.print();
            });
        }

        if (copyBriefBtn) {
            copyBriefBtn.addEventListener("click", () => {
                const text = resTrackHeading.textContent + "\n" + resTrackSummary.textContent + "\n\nHealth Score: " + resHealthScore.textContent;
                navigator.clipboard.writeText(text).then(() => {
                    showAlert("Executive summary brief copied to clipboard!", "success");
                }).catch(() => {});
            });
        }

        if (copyFullStatementBtn) {
            copyFullStatementBtn.addEventListener("click", () => {
                if (cachedInsightData && cachedInsightData.insight_text) {
                    navigator.clipboard.writeText(cachedInsightData.insight_text).then(() => {
                        showAlert("Full Markdown statement copied to clipboard!", "success");
                    }).catch(() => {});
                }
            });
        }

        // Copilot Form & Quick Chips
        if (copilotForm) {
            copilotForm.addEventListener("submit", handleCopilotSubmit);
        }

        if (copilotInput) {
            copilotInput.addEventListener("keydown", (e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    copilotForm.dispatchEvent(new Event("submit"));
                }
            });
        }

        if (copilotQuickChips) {
            copilotQuickChips.addEventListener("click", (e) => {
                const chip = e.target.closest(".copilot-chip-btn");
                if (chip && chip.dataset.query) {
                    copilotInput.value = chip.dataset.query;
                    copilotForm.dispatchEvent(new Event("submit"));
                }
            });
        }

        if (copilotClearBtn) {
            copilotClearBtn.addEventListener("click", () => {
                copilotMessages.innerHTML = `
                    <div class="chat-bubble assistant">
                        <div class="d-flex align-items-center gap-2 mb-2">
                            <span class="badge bg-purple text-white px-2 py-0.5 rounded-pill small" style="background-color: #8B5CF6;">AI Copilot</span>
                            <small class="text-muted">Just now</small>
                        </div>
                        <h4 class="mb-1 text-dark fw-bold">Conversation cleared.</h4>
                        <p class="mb-0">How else can I assist with your financial ledger or milestone roadmap?</p>
                    </div>
                `;
            });
        }

        // Modal Form Handlers
        if (modalAiProvider) modalAiProvider.addEventListener("change", handleModalProviderChange);
        if (modalTestConnBtn) modalTestConnBtn.addEventListener("click", handleModalTestConnection);
        if (modalAiForm) modalAiForm.addEventListener("submit", handleModalSave);

        if (toggleKeyVisibilityBtn) {
            toggleKeyVisibilityBtn.addEventListener("click", () => {
                const type = modalAiApiKey.getAttribute("type") === "password" ? "text" : "password";
                modalAiApiKey.setAttribute("type", type);
                toggleKeyVisibilityBtn.innerHTML = type === "text" ? '<i class="fa-regular fa-eye-slash"></i>' : '<i class="fa-regular fa-eye"></i>';
            });
        }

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
    }

    // -------------------------------------------------------------------------
    // Tab Switching Helper
    // -------------------------------------------------------------------------
    function switchTab(tabId) {
        analystTabBtns.forEach(btn => {
            if (btn.dataset.tab === tabId) {
                btn.classList.add("active");
            } else {
                btn.classList.remove("active");
            }
        });

        tabPanes.forEach(pane => {
            if (pane.id === tabId) {
                pane.classList.remove("d-none");
            } else {
                pane.classList.add("d-none");
            }
        });
    }

    // -------------------------------------------------------------------------
    // AI Settings & Provider Management
    // -------------------------------------------------------------------------
    async function loadAiSettings() {
        try {
            const res = await apiFetch("/auth/ai-settings");
            if (!res.ok) throw new Error("Could not fetch AI settings");

            currentAiConfig = await res.json();
            updateEngineLabels(currentAiConfig);
            populateModalForm(currentAiConfig);
        } catch (err) {
            console.warn("AI Settings load error:", err);
            if (initialEngineLabel) initialEngineLabel.textContent = "Offline Statistical Auditor";
        }
    }

    function updateEngineLabels(config) {
        const providerMap = {
            "fallback": "Offline Statistical Auditor",
            "openai": "OpenAI Cloud API",
            "gemini": "Google Gemini Cloud",
            "deepseek": "DeepSeek API",
            "lm-studio": "LM Studio Local LLM",
            "ollama": "Ollama Inference Service"
        };
        const title = providerMap[config.ai_provider] || "Offline Statistical Auditor";
        if (initialEngineLabel) initialEngineLabel.textContent = title;
        if (configBtnLabel) configBtnLabel.textContent = `Engine: ${config.ai_provider.toUpperCase()}`;
        if (resProviderBadge) resProviderBadge.innerHTML = `<i class="fa-solid fa-microchip me-1"></i> Engine: ${title}`;

        if (engineStatusMeta) {
            if (config.ai_provider === "fallback") {
                engineStatusMeta.innerHTML = `<i class="fa-solid fa-shield-halved text-success me-1"></i> Private & On-Device`;
            } else if (config.ai_provider === "lm-studio" || config.ai_provider === "ollama") {
                engineStatusMeta.innerHTML = `<i class="fa-solid fa-server text-info me-1"></i> Local Server Active`;
            } else {
                engineStatusMeta.innerHTML = `<i class="fa-solid fa-cloud text-primary me-1"></i> Cloud LLM Connected`;
            }
        }
    }

    function populateModalForm(config) {
        if (!modalAiProvider) return;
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
            providerHintText.textContent = "Offline statistical audit engine. Uses zero external network calls.";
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
            providerHintText.textContent = "Connects to LM Studio or local OpenAI-compatible endpoint.";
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
                modalTestResult.innerHTML = `<i class="fa-solid fa-circle-check me-1"></i><strong>Success (${data.latency_ms || 0}ms):</strong> ${escapeHtml(data.message)}`;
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

    // -------------------------------------------------------------------------
    // Initial Telemetry & Cached Statement
    // -------------------------------------------------------------------------
    async function loadHeroTelemetry() {
        try {
            const summaryRes = await apiFetch("/dashboard/summary");
            if (summaryRes.ok) {
                const summary = await summaryRes.json();
                cachedSummaryData = summary;
                if (telemetryLedgerSpan) {
                    telemetryLedgerSpan.textContent = `₹${(summary.expenses || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })} spent`;
                }
            }
        } catch (e) {}

        try {
            const budgetsRes = await apiFetch("/budgets");
            if (budgetsRes.ok) {
                const budgets = await budgetsRes.json();
                cachedBudgetsData = budgets;
                if (tabBudgetCountBadge) tabBudgetCountBadge.textContent = budgets.length;
            }
        } catch (e) {}

        try {
            const anomaliesRes = await apiFetch("/analytics/anomalies");
            if (anomaliesRes.ok) {
                const anomalies = await anomaliesRes.json();
                cachedAnomaliesData = anomalies;
                if (tabAnomalyCountBadge) tabAnomalyCountBadge.textContent = anomalies.length;
            }
        } catch (e) {}
    }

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

    // -------------------------------------------------------------------------
    // Forensic Analysis Flow Execution
    // -------------------------------------------------------------------------
    async function runAnalysisFlow(force = true) {
        // Switch UI to Scanning State
        aiInitialState.classList.add("d-none");
        aiResultDashboard.classList.add("d-none");
        aiScanningState.classList.remove("d-none");

        if (reRunIcon) reRunIcon.classList.add("fa-spin");
        resetScanSteps();

        const endpoint = force ? `/insights/latest?force=true` : `/insights/latest`;

        let insightResult = null;
        let healthResult = null;
        let summaryResult = null;
        let goalsResult = null;
        let anomaliesResult = null;
        let budgetsResult = null;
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

        const anomaliesPromise = apiFetch("/analytics/anomalies")
            .then(async res => {
                if (res.ok) anomaliesResult = await res.json();
            })
            .catch(() => {});

        const budgetsPromise = apiFetch("/budgets")
            .then(async res => {
                if (res.ok) budgetsResult = await res.json();
            })
            .catch(() => {});

        // Sequential animated scan progression
        updateScanProgress(25, "Ingesting transaction history & recurring cash flows...");
        await delay(550);
        setStepCompleted(scanStep1, scanStep2);

        updateScanProgress(50, "Evaluating category caps & Z-score statistical anomalies...");
        await delay(550);
        setStepCompleted(scanStep2, scanStep3);

        updateScanProgress(75, "Simulating milestone velocity & savings runway...");
        await delay(550);
        setStepCompleted(scanStep3, scanStep4);

        updateScanProgress(90, "Synthesizing AI Health Index & strategic action plan...");
        
        // Wait for all backend promises
        await Promise.all([insightPromise, healthPromise, summaryPromise, goalsPromise, anomaliesPromise, budgetsPromise]);
        await delay(400);

        updateScanProgress(100, "Audit completed!");
        setStepCompleted(scanStep4, null);

        if (reRunIcon) reRunIcon.classList.remove("fa-spin");

        if (!insightResult && apiError) {
            aiScanningState.classList.add("d-none");
            aiInitialState.classList.remove("d-none");
            showAlert(`Analysis error: ${apiError}`, "danger");
            return;
        }

        cachedInsightData = insightResult;
        cachedHealthData = healthResult;
        cachedSummaryData = summaryResult;
        cachedGoalsData = goalsResult;
        cachedAnomaliesData = anomaliesResult || [];
        cachedBudgetsData = budgetsResult || [];

        renderAuditResults(insightResult, healthResult, summaryResult, goalsResult, cachedAnomaliesData, cachedBudgetsData);
    }

    function resetScanSteps() {
        if (scanProgressFill) scanProgressFill.style.width = "10%";
        if (scanPercentText) scanPercentText.textContent = "10%";

        [scanStep1, scanStep2, scanStep3, scanStep4].forEach((step, idx) => {
            if (!step) return;
            if (idx === 0) {
                step.className = "scan-step-item active";
                step.querySelector(".icon-box").innerHTML = '<i class="fa-solid fa-spinner fa-spin text-primary"></i>';
            } else {
                step.className = "scan-step-item";
                step.querySelector(".icon-box").innerHTML = '<i class="fa-regular fa-circle text-muted"></i>';
            }
        });
    }

    function updateScanProgress(pct, subtitle) {
        if (scanProgressFill) scanProgressFill.style.width = `${pct}%`;
        if (scanPercentText) scanPercentText.textContent = `${pct}%`;
        if (scanSubtitle && subtitle) scanSubtitle.textContent = subtitle;
    }

    function setStepCompleted(currentStep, nextStep) {
        if (currentStep) {
            currentStep.classList.remove("active");
            currentStep.classList.add("completed");
            currentStep.querySelector(".icon-box").innerHTML = '<i class="fa-solid fa-check text-success"></i>';
        }
        if (nextStep) {
            nextStep.classList.add("active");
            nextStep.querySelector(".icon-box").innerHTML = '<i class="fa-solid fa-spinner fa-spin text-primary"></i>';
        }
    }

    // -------------------------------------------------------------------------
    // Render Complete Audit Results
    // -------------------------------------------------------------------------
    function renderAuditResults(insightData, healthData, summaryData, goalsData, anomaliesData, budgetsData) {
        const text = insightData.insight_text || "";

        // 1. Overall Health Score Calculation & Radial SVG Animation
        let scoreVal = 85;
        if (healthData && healthData.overall) {
            scoreVal = Math.round(healthData.overall);
        } else {
            const scoreMatch = text.match(/(\d{1,3}(?:\.\d+)?)\s*%/);
            if (scoreMatch) scoreVal = Math.round(parseFloat(scoreMatch[1]));
        }
        scoreVal = Math.max(0, Math.min(100, scoreVal));

        resHealthScore.textContent = `${scoreVal}%`;

        // SVG Radial Gauge Calculation (r = 50 -> circumference ≈ 314.159)
        const circumference = 314.159;
        const offset = circumference - (circumference * scoreVal / 100);
        if (gaugeMeterCircle) {
            gaugeMeterCircle.style.strokeDashoffset = offset;
        }

        // Color & Grade Theming
        if (scoreVal >= 80) {
            if (gaugeMeterCircle) gaugeMeterCircle.style.stroke = "#10B981";
            scoreGradeBadge.textContent = "GREAT";
            scoreGradeBadge.style.borderColor = "#10B981";
            resTrackBadge.className = "badge bg-success px-3 py-1 fw-bold";
            resTrackBadge.innerHTML = '<i class="fa-solid fa-circle-check me-1"></i> ON TRACK';
            resTrackHeading.textContent = "Your Finances Are in Great Shape!";
            resTrackSummary.textContent = "You are saving consistently, staying within safe spending boundaries, and growing a healthy cushion.";
        } else if (scoreVal >= 65) {
            if (gaugeMeterCircle) gaugeMeterCircle.style.stroke = "#3B82F6";
            scoreGradeBadge.textContent = "GOOD";
            scoreGradeBadge.style.borderColor = "#3B82F6";
            resTrackBadge.className = "badge bg-primary px-3 py-1 fw-bold";
            resTrackBadge.innerHTML = '<i class="fa-solid fa-arrow-trend-up me-1"></i> GOOD PROGRESS';
            resTrackHeading.textContent = "Doing Well — A Few Easy Ways to Save More";
            resTrackSummary.textContent = "You have positive cash flow and steady savings, with a little room to trim extra treats and subscriptions.";
        } else if (scoreVal >= 45) {
            if (gaugeMeterCircle) gaugeMeterCircle.style.stroke = "#F59E0B";
            scoreGradeBadge.textContent = "FAIR";
            scoreGradeBadge.style.borderColor = "#F59E0B";
            resTrackBadge.className = "badge bg-warning text-dark px-3 py-1 fw-bold";
            resTrackBadge.innerHTML = '<i class="fa-solid fa-triangle-exclamation me-1"></i> WATCH SPENDING';
            resTrackHeading.textContent = "Spending Alert: Let's Protect Your Cushion";
            resTrackSummary.textContent = "Expenses are eating into most of your income this month. Check out our simple tips below to quickly get back on track.";
        } else {
            if (gaugeMeterCircle) gaugeMeterCircle.style.stroke = "#EF4444";
            scoreGradeBadge.textContent = "NEEDS CARE";
            scoreGradeBadge.style.borderColor = "#EF4444";
            resTrackBadge.className = "badge bg-danger px-3 py-1 fw-bold";
            resTrackBadge.innerHTML = '<i class="fa-solid fa-circle-xmark me-1"></i> ACTION NEEDED';
            resTrackHeading.textContent = "Action Recommended: Pause Extra Spending";
            resTrackSummary.textContent = "Your expenses are higher than your income this month. Let's focus on essential bills for the next 2 weeks to rebuild your cushion.";
        }

        // Date & Provider
        const dateObj = new Date(insightData.created_at || Date.now());
        resAuditDate.innerHTML = `<i class="fa-regular fa-calendar me-1"></i> ${dateObj.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}`;

        // 2. Populate 4 KPI Cards
        if (summaryData) {
            const savingsRate = Math.round(summaryData.savings_rate || 0);
            kpiSavingsRate.textContent = `${savingsRate}%`;
            kpiSavingsAmount.textContent = `₹${(summaryData.savings || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })} kept`;

            if (savingsRate >= 30) {
                kpiSavingsBenchmark.innerHTML = '<span class="text-success fw-bold"><i class="fa-solid fa-check me-1"></i>Great job! Above 30% goal</span>';
            } else if (savingsRate >= 20) {
                kpiSavingsBenchmark.innerHTML = '<span class="text-primary fw-semibold"><i class="fa-solid fa-thumbs-up me-1"></i>Solid! Reached 20% safe zone</span>';
            } else {
                kpiSavingsBenchmark.innerHTML = `<span class="text-muted">Goal: Save 20-30% of income</span>`;
            }

            if (savingsRate > 25) {
                kpiGoalTrack.textContent = "On Target";
                kpiGoalTrack.className = "kpi-stat-value text-success";
                kpiGoalVelocity.textContent = `+₹${(summaryData.savings || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}/mo saved`;
            } else if (savingsRate > 10) {
                kpiGoalTrack.textContent = "Steady";
                kpiGoalTrack.className = "kpi-stat-value text-primary";
                kpiGoalVelocity.textContent = `+₹${(summaryData.savings || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}/mo saved`;
            } else {
                kpiGoalTrack.textContent = "Slow Pace";
                kpiGoalTrack.className = "kpi-stat-value text-danger";
                kpiGoalVelocity.textContent = "Low monthly savings";
            }
        }

        if (healthData) {
            const bScore = Math.round(healthData.budget_control || 90);
            kpiBudgetScore.textContent = `${bScore}%`;
            kpiBudgetStatus.textContent = bScore >= 80 ? "All budgets safe" : "1 or more caps near limit";

            // Diagnostic Dimensions Scorecard
            const cfScore = Math.round(healthData.cash_flow || 90);
            const savScore = Math.round(healthData.savings || 85);
            const budScore = Math.round(healthData.budget_control || 92);
            const recScore = Math.round(healthData.recurring || 80);
            const staScore = Math.round(healthData.stability || 88);

            if (dimCashFlowBar) dimCashFlowBar.style.width = `${cfScore}%`;
            if (dimCashFlowVal) dimCashFlowVal.textContent = `${cfScore}%`;
            if (dimSavingsBar) dimSavingsBar.style.width = `${savScore}%`;
            if (dimSavingsVal) dimSavingsVal.textContent = `${savScore}%`;
            if (dimBudgetBar) dimBudgetBar.style.width = `${budScore}%`;
            if (dimBudgetVal) dimBudgetVal.textContent = `${budScore}%`;
            if (dimRecurringBar) dimRecurringBar.style.width = `${recScore}%`;
            if (dimRecurringVal) dimRecurringVal.textContent = `${recScore}%`;
            if (dimStabilityBar) dimStabilityBar.style.width = `${staScore}%`;
            if (dimStabilityVal) dimStabilityVal.textContent = `${staScore}%`;
        }

        // Anomaly KPIs
        const anomalyCount = anomaliesData ? anomaliesData.length : 0;
        if (anomalyCount > 0) {
            kpiAnomalyRisk.textContent = `${anomalyCount} Flagged`;
            kpiAnomalyRisk.className = "kpi-stat-value text-warning";
            kpiAnomalyCount.textContent = `${anomalyCount} unusual expense${anomalyCount > 1 ? 's' : ''}`;
        } else {
            kpiAnomalyRisk.textContent = "All Good";
            kpiAnomalyRisk.className = "kpi-stat-value text-success";
            kpiAnomalyCount.textContent = "No surprise spikes";
        }
        if (tabAnomalyCountBadge) tabAnomalyCountBadge.textContent = anomalyCount;

        // Goals KPI
        if (goalsData && goalsData.length > 0) {
            const primaryGoal = goalsData[0];
            const needed = Math.max(0, (primaryGoal.target_amount || 0) - (primaryGoal.current_amount || 0));
            const monthlySavings = (summaryData && summaryData.savings > 0) ? summaryData.savings : 10000;
            const monthsRemaining = Math.max(0.5, Math.round((needed / monthlySavings) * 10) / 10);
            kpiGoalEta.innerHTML = `<strong>${primaryGoal.goal_name}:</strong> ~${monthsRemaining} months to reach`;
        }

        // 3. Parse Sections from Natural Language Report Text
        const parsed = parseInsightSections(text);

        // Render Action Plan Recommendations
        renderRecommendations(parsed.recommendations);

        // Render Income & Cash Flow Balance Body
        resIncomeAnalysisBody.innerHTML = parsed.incomeAnalysis || `
            <p class="mb-2">Your regular income comfortably covers your bills and everyday spending.</p>
            <div class="p-2 bg-white rounded border small">
                <i class="fa-solid fa-circle-check text-success me-1"></i> Positive monthly cash balance.
            </div>
        `;

        // Render Category Spend Body
        resCategorySpendBody.innerHTML = parsed.categoryAnalysis || `
            <p class="mb-2">Your spending across categories is well balanced this month.</p>
            <div class="p-2 bg-white rounded border small">
                <i class="fa-solid fa-shield text-info me-1"></i> No severe budget overruns detected.
            </div>
        `;

        // Full Statement Accordion
        rawStatementBody.innerHTML = formatRawStatement(text);

        // 4. Render Statistical Anomaly Inspector Tab
        renderAnomalyInspector(anomaliesData);

        // 5. Render Budget Health Matrix Tab
        renderBudgetMatrix(budgetsData);

        // Reveal Result Dashboard
        aiScanningState.classList.add("d-none");
        aiInitialState.classList.add("d-none");
        aiResultDashboard.classList.remove("d-none");
    }

    // -------------------------------------------------------------------------
    // Recommendations Formatter with Automated Simulator Action Binding
    // -------------------------------------------------------------------------
    function resolveRecommendationAction(r, i) {
        const title = r.title || "";
        const body = r.body || "";
        const text = `${title} ${body}`;
        const lower = text.toLowerCase();

        // 1. Goal specific
        if (lower.includes("focus on '") || lower.includes("goals tab") || (lower.includes("goal") && !lower.includes("simulator") && !lower.includes("cut") && !lower.includes("trim") && !lower.includes("pocket"))) {
            return {
                actionUrl: "/static/goals.html",
                actionLabel: "View Goals",
                actionIcon: "fa-bullseye",
                impact: "Goal Progress"
            };
        }

        // 2. Settings / Budget caps
        if (lower.includes("settings") && lower.includes("budget")) {
            return {
                actionUrl: "/static/settings.html",
                actionLabel: "Set Budgets",
                actionIcon: "fa-gear",
                impact: "Spending Guard"
            };
        }

        // 3. Anomaly / unusual expenses review
        if (lower.includes("flagged unusual") || lower.includes("check your big purchases") || lower.includes("audit flagged") || (lower.includes("unusual") && lower.includes("review"))) {
            return {
                actionTab: "tab-anomalies",
                actionLabel: "Review Expenses",
                actionIcon: "fa-triangle-exclamation",
                impact: "Review Purchases"
            };
        }

        // 4. Savings / expense reduction -> Test in Simulator with automated cut!
        let cutAmount = 0;
        const amtMatch = text.match(/(?:INR|₹|Rs\.?)\s*([\d,]+)/i) || text.match(/(?:extra|save|pocket|cut|trim)\s*(?:INR|₹|Rs\.?)?\s*([\d,]+)/i);
        if (amtMatch) {
            cutAmount = parseFloat(amtMatch[1].replace(/,/g, "")) || 0;
        }

        let targetCat = "Food"; // Default to Food for general dining/takeaways/groceries/spending
        if (lower.includes("takeaway") || lower.includes("meal") || lower.includes("dining") || lower.includes("food") || lower.includes("restaurant") || lower.includes("eat") || lower.includes("grocery")) {
            targetCat = "Food";
        } else if (lower.includes("shopping") || lower.includes("clothes") || lower.includes("retail") || lower.includes("treat")) {
            targetCat = "Shopping";
        } else if (lower.includes("subscription") || lower.includes("streaming") || lower.includes("entertainment") || lower.includes("digital service") || lower.includes("app")) {
            targetCat = "Entertainment";
        } else if (lower.includes("transport") || lower.includes("fuel") || lower.includes("cab") || lower.includes("travel")) {
            targetCat = "Transport";
        } else if (lower.includes("utility") || lower.includes("bill") || lower.includes("electricity")) {
            targetCat = "Bills";
        }

        const params = new URLSearchParams();
        params.set("auto_apply", "true");
        params.set("cat", targetCat);
        if (cutAmount > 0) {
            params.set("cut_amount", cutAmount.toString());
        } else {
            params.set("cut_pct", "-20");
        }
        params.set("title", title || "AI Recommended Savings Plan");

        const impactText = cutAmount > 0 ? `+₹${cutAmount.toLocaleString("en-IN")}/mo savings` : "Boost Savings";

        return {
            actionUrl: `/static/simulator.html?${params.toString()}`,
            actionLabel: "Test in Simulator",
            actionIcon: "fa-wand-magic-sparkles",
            impact: impactText
        };
    }

    function renderRecommendations(recommendations) {
        if (!resRecommendationsContainer) return;

        const defaultRecs = [
            {
                priority: "high",
                title: "Pocket An Extra ₹2,500",
                body: "Trimming just a couple of takeaway meals or unused digital services will easily get your savings rate over 20%.",
                impact: "+₹2,500/mo savings",
                actionUrl: "/static/simulator.html?auto_apply=true&cat=Food&cut_amount=2500&title=Pocket+An+Extra+%E2%82%B92%2C500",
                actionLabel: "Test in Simulator",
                actionIcon: "fa-wand-magic-sparkles"
            },
            {
                priority: "medium",
                title: "Set 2 Simple Budget Caps",
                body: "Setting a monthly cap on Food and Shopping helps prevent spontaneous weekend overspending.",
                impact: "Cap Discretionary Spend",
                actionUrl: "/static/simulator.html?auto_apply=true&Food=-15&Shopping=-15&title=Simulate+15%25+Budget+Caps",
                actionLabel: "Test in Simulator",
                actionIcon: "fa-wand-magic-sparkles"
            },
            {
                priority: "growth",
                title: "Automate Your Savings First",
                body: "Set aside 15% to 20% of your earnings on payday right into your savings goal so you save before you spend.",
                impact: "Builds Safety Cushion",
                actionUrl: "/static/goals.html",
                actionLabel: "View Goals",
                actionIcon: "fa-bullseye"
            }
        ];

        let items = defaultRecs;
        if (recommendations && recommendations.length > 0) {
            items = recommendations.map((r, i) => {
                const priority = i === 0 ? "high" : (i === 1 ? "medium" : "growth");
                const actionMeta = resolveRecommendationAction(r, i);
                return {
                    priority,
                    title: r.title || `Practical Tip #${i+1}`,
                    body: r.body || r.title,
                    impact: actionMeta.impact,
                    actionUrl: actionMeta.actionUrl,
                    actionTab: actionMeta.actionTab,
                    actionLabel: actionMeta.actionLabel,
                    actionIcon: actionMeta.actionIcon
                };
            });
        }

        resRecommendationsContainer.innerHTML = items.map(item => `
            <div class="rec-item-card d-flex flex-wrap align-items-center justify-content-between gap-3">
                <div class="d-flex align-items-start gap-3 flex-grow-1" style="min-width: 260px;">
                    <span class="rec-priority-badge priority-${item.priority}">
                        ${item.priority.toUpperCase()}
                    </span>
                    <div>
                        <div class="fw-bold text-dark mb-1" style="font-size: 0.95rem;">${escapeHtml(item.title)}</div>
                        <div class="small text-muted" style="line-height: 1.5;">${escapeHtml(item.body)}</div>
                    </div>
                </div>
                <div class="d-flex align-items-center gap-2 flex-wrap">
                    <span class="impact-pill">
                        <i class="fa-solid fa-bolt text-warning me-1"></i>${escapeHtml(item.impact)}
                    </span>
                    ${item.actionTab ? `
                        <button type="button" class="btn btn-fin-outline btn-sm py-1 px-3" onclick="document.querySelector('[data-tab=\\'${item.actionTab}\\']').click()">
                            <i class="fa-solid ${item.actionIcon || 'fa-arrow-right'} me-1"></i>${escapeHtml(item.actionLabel)}
                        </button>
                    ` : `
                        <a href="${item.actionUrl}" class="btn btn-fin-outline btn-sm py-1 px-3">
                            <i class="fa-solid ${item.actionIcon || 'fa-arrow-right'} me-1"></i>${escapeHtml(item.actionLabel)}
                        </a>
                    `}
                </div>
            </div>
        `).join("");
    }

    // -------------------------------------------------------------------------
    // Anomaly Inspector Tab Renderer
    // -------------------------------------------------------------------------
    function renderAnomalyInspector(anomalies) {
        if (!anomaliesListContainer) return;

        if (!anomalies || anomalies.length === 0) {
            anomaliesListContainer.innerHTML = `
                <div class="p-5 text-center bg-light rounded-3 border">
                    <div class="rounded-circle bg-success bg-opacity-10 text-success d-inline-flex p-3 mb-3">
                        <i class="fa-solid fa-shield-check fs-2"></i>
                    </div>
                    <h5 class="fw-bold text-dark mb-1">No Unusual Spending Found</h5>
                    <p class="text-muted small col-md-8 mx-auto mb-0">
                        All your recent purchases match your typical spending habits. No unexpected spikes or mystery charges detected.
                    </p>
                </div>
            `;
            return;
        }

        anomaliesListContainer.innerHTML = anomalies.map(a => `
            <div class="anomaly-card d-flex flex-wrap justify-content-between align-items-center gap-3">
                <div>
                    <div class="d-flex align-items-center gap-2 mb-1">
                        <span class="badge bg-danger bg-opacity-10 text-danger fw-bold border border-danger border-opacity-25 px-2 py-0.5">
                            <i class="fa-solid fa-arrow-trend-up me-1"></i>Noticeably High
                        </span>
                        <span class="badge bg-light text-dark border small">${escapeHtml(a.category_name || "General")}</span>
                        <small class="text-muted"><i class="fa-regular fa-calendar me-1"></i>${escapeHtml(a.date)}</small>
                    </div>
                    <h6 class="fw-bold mb-1 text-dark">${escapeHtml(a.merchant || "Unusual Purchase")}</h6>
                    <p class="small text-muted mb-0">${escapeHtml(a.reason || "Much higher than your typical purchase in this category.")}</p>
                </div>
                <div class="text-end">
                    <div class="fs-5 fw-extrabold text-danger">₹${(a.expense_amount || 0).toLocaleString("en-IN", { maximumFractionDigits: 0 })}</div>
                    <span class="badge bg-warning bg-opacity-10 text-dark small mt-1">Check Purchase</span>
                </div>
            </div>
        `).join("");
    }

    // -------------------------------------------------------------------------
    // Budget Health Matrix Tab Renderer
    // -------------------------------------------------------------------------
    function renderBudgetMatrix(budgets) {
        if (!budgetMatrixContainer) return;

        if (!budgets || budgets.length === 0) {
            budgetMatrixContainer.innerHTML = `
                <div class="p-5 text-center bg-light rounded-3 border">
                    <div class="rounded-circle bg-primary bg-opacity-10 text-primary d-inline-flex p-3 mb-3">
                        <i class="fa-solid fa-tags fs-2"></i>
                    </div>
                    <h5 class="fw-bold text-dark mb-1">No Category Budgets Set Yet</h5>
                    <p class="text-muted small col-md-8 mx-auto mb-3">
                        Setting a spending limit for your top 2 categories (like Food, Shopping, or Bills) helps you stay on track and avoid end-of-month surprises.
                    </p>
                    <a href="/static/settings.html" class="btn btn-fin-primary btn-sm">
                        <i class="fa-solid fa-plus me-1"></i> Set Up Budgets in Settings
                    </a>
                </div>
            `;
            return;
        }

        budgetMatrixContainer.innerHTML = budgets.map(b => {
            const spent = b.spent || 0;
            const limit = b.monthly_limit || 1;
            const pct = Math.min(150, Math.round((spent / limit) * 100));

            let barColor = "#10B981"; // Safe
            let statusBadge = `<span class="badge bg-success bg-opacity-10 text-success fw-bold border border-success border-opacity-25">Within Budget (&lt; 75%)</span>`;

            if (pct >= 100) {
                barColor = "#EF4444";
                statusBadge = `<span class="badge bg-danger bg-opacity-10 text-danger fw-bold border border-danger border-opacity-25">Over Budget (+${pct-100}%)</span>`;
            } else if (pct >= 75) {
                barColor = "#F59E0B";
                statusBadge = `<span class="badge bg-warning bg-opacity-10 text-warning fw-bold border border-warning border-opacity-25">Almost at Limit (${pct}%)</span>`;
            }

            return `
                <div class="budget-matrix-row">
                    <div style="min-width: 200px; flex: 1;">
                        <div class="d-flex align-items-center justify-content-between mb-1">
                            <strong class="text-dark">${escapeHtml(b.category_name || b.category)}</strong>
                            ${statusBadge}
                        </div>
                        <div class="budget-progress-track">
                            <div class="budget-progress-fill" style="width: ${Math.min(100, pct)}%; background-color: ${barColor};"></div>
                        </div>
                    </div>
                    <div class="text-end" style="min-width: 140px;">
                        <div class="fw-bold text-dark small">₹${spent.toLocaleString("en-IN", { maximumFractionDigits: 0 })} / ₹${limit.toLocaleString("en-IN", { maximumFractionDigits: 0 })}</div>
                        <small class="text-muted">${pct}% of budget spent</small>
                    </div>
                </div>
            `;
        }).join("");
    }

    // -------------------------------------------------------------------------
    // Interactive Copilot Q&A
    // -------------------------------------------------------------------------
    async function handleCopilotSubmit(e) {
        if (e) e.preventDefault();
        const query = copilotInput.value.trim();
        if (!query) return;

        // Append user bubble
        appendChatBubble("user", query);
        copilotInput.value = "";
        copilotSendBtn.disabled = true;
        copilotSendBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i>';

        // Temporary typing placeholder
        const placeholderId = `ai-typing-${Date.now()}`;
        appendTypingPlaceholder(placeholderId);

        try {
            const res = await apiFetch("/insights/ask", {
                method: "POST",
                body: JSON.stringify({
                    question: query
                })
            });

            removeTypingPlaceholder(placeholderId);

            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.detail || "Copilot response failed.");
            }

            const data = await res.json();
            appendChatBubble("assistant", data.answer || "No response received.", data.suggested_actions);

        } catch (err) {
            removeTypingPlaceholder(placeholderId);
            appendChatBubble("assistant", `I encountered an issue processing your query: ${err.message}. Please try asking again.`);
        } finally {
            copilotSendBtn.disabled = false;
            copilotSendBtn.innerHTML = '<i class="fa-solid fa-paper-plane"></i>';
        }
    }

    function appendChatBubble(role, content, suggestedActions = null) {
        const bubble = document.createElement("div");
        bubble.className = `chat-bubble ${role}`;

        if (role === "user") {
            bubble.textContent = content;
        } else {
            const timeStr = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
            let formattedHtml = formatChatMarkdown(content);

            let actionsHtml = "";
            if (suggestedActions && suggestedActions.length > 0) {
                actionsHtml = `
                    <div class="mt-3 pt-2 border-top d-flex flex-wrap gap-1">
                        <small class="text-muted w-100 mb-1" style="font-size: 0.72rem;">Suggested Actions:</small>
                        ${suggestedActions.map(a => `<button type="button" class="copilot-chip-btn" data-query="${escapeHtml(a)}">${escapeHtml(a)}</button>`).join("")}
                    </div>
                `;
            }

            bubble.innerHTML = `
                <div class="d-flex align-items-center gap-2 mb-2">
                    <span class="badge bg-purple text-white px-2 py-0.5 rounded-pill small" style="background-color: #8B5CF6;">AI Copilot</span>
                    <small class="text-muted">${timeStr}</small>
                </div>
                ${formattedHtml}
                ${actionsHtml}
            `;
        }

        copilotMessages.appendChild(bubble);
        copilotMessages.scrollTop = copilotMessages.scrollHeight;
    }

    function appendTypingPlaceholder(id) {
        const placeholder = document.createElement("div");
        placeholder.id = id;
        placeholder.className = "chat-bubble assistant";
        placeholder.innerHTML = `
            <div class="d-flex align-items-center gap-2">
                <span class="spinner-border spinner-border-sm text-primary" role="status"></span>
                <span class="small text-muted">Reviewing your numbers & preparing friendly advice...</span>
            </div>
        `;
        copilotMessages.appendChild(placeholder);
        copilotMessages.scrollTop = copilotMessages.scrollHeight;
    }

    function removeTypingPlaceholder(id) {
        const el = document.getElementById(id);
        if (el) el.remove();
    }

    function formatChatMarkdown(text) {
        if (!text) return "";
        let html = escapeHtml(text);

        // Subheadings
        html = html.replace(/^### (.*$)/gim, '<h4 class="fw-bold text-dark mt-2 mb-1">$1</h4>');
        html = html.replace(/^## (.*$)/gim, '<h3 class="fw-bold text-dark mt-2 mb-1">$1</h3>');

        // Bold
        html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>');

        // Bullet lists
        html = html.replace(/^\- (.*$)/gim, '<li>$1</li>');
        html = html.replace(/(<li>[\s\S]*?<\/li>)/gim, '<ul class="mb-2">$1</ul>');

        // Line breaks
        html = html.replace(/\n\n/g, '<br><br>');

        return html;
    }

    // -------------------------------------------------------------------------
    // Natural Language Text Parser for Full Statement
    // -------------------------------------------------------------------------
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

            if (lower.includes("overall audit") || lower.includes("overall assessment") || lower.includes("health report") || lower.includes("health summary")) {
                currentSection = "overall";
            } else if (lower.includes("income & savings") || lower.includes("income analysis") || lower.includes("money in vs")) {
                currentSection = "income";
            } else if (lower.includes("category spending") || lower.includes("budget control") || lower.includes("where money went")) {
                currentSection = "category";
            } else if (lower.includes("recommendation") || lower.includes("strategic") || lower.includes("simple tips") || lower.includes("action plan")) {
                currentSection = "recommendations";
            } else if (lower.includes("statistical anomalies") || lower.includes("unusual spending") || lower.includes("target forecast")) {
                currentSection = "other";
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
                return `<h6 class="fw-bold text-primary mt-3 mb-1"><i class="fa-solid fa-file-lines me-2"></i>${escapeHtml(t)}</h6>`;
            }
            return `<p class="mb-1">${escapeHtml(t)}</p>`;
        }).join("");
    }

    // -------------------------------------------------------------------------
    // Utilities
    // -------------------------------------------------------------------------
    function delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }

    function showAlert(msg, type = "info") {
        if (aiAlertContainer) {
            aiAlertContainer.innerHTML = `
                <div class="alert alert-${type} alert-dismissible fade show py-2 small shadow-sm" role="alert">
                    <i class="fa-solid fa-info-circle me-1"></i> ${msg}
                    <button type="button" class="btn-close" data-bs-dismiss="alert" aria-label="Close"></button>
                </div>
            `;
            aiAlertContainer.classList.remove("d-none");
            window.scrollTo({ top: 0, behavior: "smooth" });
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
