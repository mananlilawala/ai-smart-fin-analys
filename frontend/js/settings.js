// Application Settings actions - settings.js
document.addEventListener("DOMContentLoaded", () => {
    requireAuth();

    // Profile elements
    const profileName = document.getElementById("profileName");
    const profileEmail = document.getElementById("profileEmail");
    const profileCurrency = document.getElementById("profileCurrency");
    
    // Budgets elements
    const configureBudgetForm = document.getElementById("configureBudgetForm");
    const budgetsTableBody = document.getElementById("budgetsTableBody");
    const resetQuizBtn = document.getElementById("resetQuizBtn");

    // AI Settings elements
    const aiSettingsForm = document.getElementById("aiSettingsForm");
    const aiProviderSelect = document.getElementById("aiProviderSelect");
    const aiUrlGroup = document.getElementById("aiUrlGroup");
    const aiBaseUrlInput = document.getElementById("aiBaseUrlInput");
    const aiKeyGroup = document.getElementById("aiKeyGroup");
    const aiApiKeyInput = document.getElementById("aiApiKeyInput");
    const aiKeySavedInfo = document.getElementById("aiKeySavedInfo");
    const aiModelGroup = document.getElementById("aiModelGroup");
    const aiModelInput = document.getElementById("aiModelInput");
    const aiSettingsTestResult = document.getElementById("aiSettingsTestResult");
    const testAiSettingsBtn = document.getElementById("testAiSettingsBtn");
    const toggleSettingsKeyBtn = document.getElementById("toggleSettingsKeyBtn");
    const saveAiSettingsBtn = document.getElementById("saveAiSettingsBtn");

    // Financial Profile form elements
    const financialProfileForm = document.getElementById("financialProfileForm");
    const profileAlertBox = document.getElementById("profileAlertBox");
    const fpMonthlyIncome = document.getElementById("fpMonthlyIncome");
    const fpAdditionalIncome = document.getElementById("fpAdditionalIncome");
    const fpRent = document.getElementById("fpRent");
    const fpEmi = document.getElementById("fpEmi");
    const fpInsurance = document.getElementById("fpInsurance");
    const fpSubscriptions = document.getElementById("fpSubscriptions");
    const fpFood = document.getElementById("fpFood");
    const fpShopping = document.getElementById("fpShopping");
    const fpTransport = document.getElementById("fpTransport");
    const fpEntertainment = document.getElementById("fpEntertainment");
    const fpBills = document.getElementById("fpBills");
    const fpOther = document.getElementById("fpOther");
    const saveProfileBtn = document.getElementById("saveProfileBtn");

    // Wire up financial profile form
    if (financialProfileForm) {
        financialProfileForm.addEventListener("submit", saveFinancialProfile);
    }

    // Load initial config
    loadProfile();
    loadFinancialProfile();
    loadBudgets();
    loadAISettings();

    // Listeners
    configureBudgetForm.addEventListener("submit", configureBudget);
    aiProviderSelect.addEventListener("change", handleAIProviderChange);
    aiSettingsForm.addEventListener("submit", saveAISettings);
    if (testAiSettingsBtn) testAiSettingsBtn.addEventListener("click", testAISettings);
    if (toggleSettingsKeyBtn) {
        toggleSettingsKeyBtn.addEventListener("click", () => {
            if (aiApiKeyInput.type === "password") {
                aiApiKeyInput.type = "text";
                toggleSettingsKeyBtn.innerHTML = '<i class="fa-regular fa-eye-slash"></i>';
            } else {
                aiApiKeyInput.type = "password";
                toggleSettingsKeyBtn.innerHTML = '<i class="fa-regular fa-eye"></i>';
            }
        });
    }

    resetQuizBtn.addEventListener("click", () => {
        // Redirect to onboarding quiz
        window.location.href = "/static/onboarding.html";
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

    async function loadProfile() {
        try {
            const res = await apiFetch("/auth/me");
            if (!res.ok) throw new Error("Profile retrieval failed");

            const data = await res.json();
            if (profileName) profileName.textContent = data.name;
            if (profileEmail) profileEmail.textContent = data.email || "Local On-Device Profile";
            if (profileCurrency) profileCurrency.textContent = data.currency || "INR";

        } catch (err) {
            console.error("Profile load failed:", err);
        }
    }

    async function loadFinancialProfile() {
        try {
            const res = await apiFetch("/onboarding/baseline");
            if (!res.ok) {
                // No baseline yet — hide the form gracefully
                return;
            }
            const d = await res.json();
            if (fpMonthlyIncome) fpMonthlyIncome.value = d.monthly_income || "";
            if (fpAdditionalIncome) fpAdditionalIncome.value = d.additional_income || "";
            if (fpRent) fpRent.value = d.rent || "";
            if (fpEmi) fpEmi.value = d.emi || "";
            if (fpInsurance) fpInsurance.value = d.insurance || "";
            if (fpSubscriptions) fpSubscriptions.value = d.subscriptions || "";
            if (fpFood) fpFood.value = d.est_food || "";
            if (fpShopping) fpShopping.value = d.est_shopping || "";
            if (fpTransport) fpTransport.value = d.est_transport || "";
            if (fpEntertainment) fpEntertainment.value = d.est_entertainment || "";
            if (fpBills) fpBills.value = d.est_bills || "";
            if (fpOther) fpOther.value = d.est_other || "";
        } catch (err) {
            console.error("Financial profile load failed:", err);
        }
    }

    async function saveFinancialProfile(e) {
        e.preventDefault();
        if (saveProfileBtn) {
            saveProfileBtn.disabled = true;
            saveProfileBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Saving...';
        }

        const payload = {
            monthly_income: fpMonthlyIncome?.value ? parseFloat(fpMonthlyIncome.value) : undefined,
            additional_income: fpAdditionalIncome?.value ? parseFloat(fpAdditionalIncome.value) : undefined,
            rent: fpRent?.value !== "" ? parseFloat(fpRent.value) : undefined,
            emi: fpEmi?.value !== "" ? parseFloat(fpEmi.value) : undefined,
            insurance: fpInsurance?.value !== "" ? parseFloat(fpInsurance.value) : undefined,
            subscriptions: fpSubscriptions?.value !== "" ? parseFloat(fpSubscriptions.value) : undefined,
            est_food: fpFood?.value !== "" ? parseFloat(fpFood.value) : undefined,
            est_shopping: fpShopping?.value !== "" ? parseFloat(fpShopping.value) : undefined,
            est_transport: fpTransport?.value !== "" ? parseFloat(fpTransport.value) : undefined,
            est_entertainment: fpEntertainment?.value !== "" ? parseFloat(fpEntertainment.value) : undefined,
            est_bills: fpBills?.value !== "" ? parseFloat(fpBills.value) : undefined,
            est_other: fpOther?.value !== "" ? parseFloat(fpOther.value) : undefined,
        };

        // Remove undefined keys
        Object.keys(payload).forEach(k => payload[k] === undefined && delete payload[k]);

        try {
            const res = await apiFetch("/onboarding/baseline", {
                method: "PUT",
                body: JSON.stringify(payload)
            });

            if (!res.ok) {
                const err = await res.json();
                throw new Error(err.detail || "Failed to save profile");
            }

            showProfileAlert('<i class="fa-solid fa-circle-check me-1"></i> Financial profile saved! Dashboard, Simulator and AI Analyst will now reflect updated figures.', "success");

        } catch (err) {
            showProfileAlert(`<i class="fa-solid fa-circle-xmark me-1"></i> ${err.message}`, "danger");
        } finally {
            if (saveProfileBtn) {
                saveProfileBtn.disabled = false;
                saveProfileBtn.innerHTML = '<i class="fa-solid fa-floppy-disk me-2"></i> Save Financial Profile';
            }
        }
    }

    function showProfileAlert(msg, type = "info") {
        if (profileAlertBox) {
            profileAlertBox.className = `alert alert-${type} py-2 small`;
            profileAlertBox.innerHTML = msg;
            profileAlertBox.classList.remove("d-none");
            setTimeout(() => profileAlertBox.classList.add("d-none"), 5000);
        }
    }

    async function loadBudgets() {
        try {
            const res = await apiFetch("/budgets");
            if (!res.ok) throw new Error("Budgets query failed");

            const list = await res.json();

            if (list.length === 0) {
                budgetsTableBody.innerHTML = `
                    <tr>
                        <td colspan="2" class="text-center py-4 text-muted">
                            No active category limits defined.
                        </td>
                    </tr>
                `;
                return;
            }

            budgetsTableBody.innerHTML = "";
            list.forEach(b => {
                const row = document.createElement("tr");
                row.innerHTML = `
                    <td class="ps-3 fw-semibold">${escapeHtml(b.category_name)}</td>
                    <td class="text-end pe-3 fw-bold">₹${b.monthly_limit.toLocaleString("en-IN", {maximumFractionDigits: 0})}</td>
                `;
                budgetsTableBody.appendChild(row);
            });

        } catch (err) {
            console.error("Budgets fetch failed:", err);
        }
    }

    async function configureBudget(e) {
        e.preventDefault();

        const catSelect = document.getElementById("budgetCategory");
        const limitInput = document.getElementById("budgetLimit");

        const payload = {
            category_name: catSelect.value,
            monthly_limit: parseFloat(limitInput.value)
        };

        try {
            const res = await apiFetch("/budgets", {
                method: "POST",
                body: JSON.stringify(payload)
            });

            if (!res.ok) throw new Error("Failed to configure category limit");

            // Reset form fields
            catSelect.value = "";
            limitInput.value = "";

            // Refresh table list
            loadBudgets();

        } catch (err) {
            console.error("Budget submission failed:", err);
            alert("Failed to submit budget limits. Verify inputs.");
        }
    }

    const settingsPresetDockerBtn = document.getElementById("settingsPresetDockerBtn");
    const settingsPresetLocalBtn = document.getElementById("settingsPresetLocalBtn");

    if (settingsPresetDockerBtn) {
        settingsPresetDockerBtn.addEventListener("click", () => {
            aiBaseUrlInput.value = "http://host.docker.internal:1234/v1";
        });
    }

    if (settingsPresetLocalBtn) {
        settingsPresetLocalBtn.addEventListener("click", () => {
            aiBaseUrlInput.value = "http://localhost:1234/v1";
        });
    }

    function handleAIProviderChange() {
        const val = aiProviderSelect.value;
        
        // Hide all by default
        aiUrlGroup.classList.add("d-none");
        aiKeyGroup.classList.add("d-none");
        aiModelGroup.classList.add("d-none");
        if (aiSettingsTestResult) aiSettingsTestResult.classList.add("d-none");
        
        aiBaseUrlInput.removeAttribute("required");
        aiApiKeyInput.removeAttribute("required");
        aiModelInput.removeAttribute("required");

        if (val === "fallback") {
            // No extra fields needed
        } else if (val === "deepseek") {
            aiKeyGroup.classList.remove("d-none");
            aiModelGroup.classList.remove("d-none");
            aiModelInput.placeholder = "e.g. deepseek-chat";
        } else if (val === "lm-studio") {
            aiUrlGroup.classList.remove("d-none");
            aiModelGroup.classList.remove("d-none");
            aiKeyGroup.classList.remove("d-none");
            aiBaseUrlInput.placeholder = "http://host.docker.internal:1234/v1";
            aiModelInput.placeholder = "lm-studio";
        } else if (val === "ollama") {
            aiUrlGroup.classList.remove("d-none");
            aiModelGroup.classList.remove("d-none");
            aiBaseUrlInput.placeholder = "http://host.docker.internal:11434";
            aiModelInput.placeholder = "e.g. llama3";
        } else if (val === "openai") {
            aiKeyGroup.classList.remove("d-none");
            aiModelGroup.classList.remove("d-none");
            aiModelInput.placeholder = "e.g. gpt-4o-mini";
        } else if (val === "gemini") {
            aiKeyGroup.classList.remove("d-none");
            aiModelGroup.classList.remove("d-none");
            aiModelInput.placeholder = "e.g. gemini-1.5-flash";
        }
    }

    async function loadAISettings() {
        try {
            const res = await apiFetch("/auth/ai-settings");
            if (!res.ok) throw new Error("AI settings retrieval failed");

            const data = await res.json();
            aiProviderSelect.value = data.ai_provider || "fallback";
            aiBaseUrlInput.value = data.ai_base_url || "";
            aiModelInput.value = data.ai_model || "";
            aiApiKeyInput.value = ""; // Security: don't reveal API key
            
            if (aiKeySavedInfo) {
                if (data.has_api_key) {
                    aiKeySavedInfo.innerHTML = '<span class="text-success fw-semibold"><i class="fa-solid fa-circle-check me-1"></i>API key saved.</span> Leave empty to keep it unchanged.';
                } else {
                    aiKeySavedInfo.textContent = 'Enter API key (leave empty to keep unchanged).';
                }
            }

            // Toggle form fields
            handleAIProviderChange();
        } catch (err) {
            console.error("AI settings load failed:", err);
        }
    }


    async function testAISettings() {
        if (!aiSettingsTestResult) return;
        aiSettingsTestResult.classList.remove("d-none");
        aiSettingsTestResult.className = "alert alert-info py-2 small mb-3";
        aiSettingsTestResult.innerHTML = '<div class="spinner-border spinner-border-sm me-2" role="status"></div>Testing connection...';

        const payload = {
            ai_provider: aiProviderSelect.value,
            ai_base_url: aiBaseUrlInput.value || null,
            ai_api_key: aiApiKeyInput.value.trim() ? aiApiKeyInput.value.trim() : null,
            ai_model: aiModelInput.value || null
        };

        try {
            const res = await apiFetch("/insights/test-connection", {
                method: "POST",
                body: JSON.stringify(payload)
            });
            const data = await res.json();

            if (data.success) {
                aiSettingsTestResult.className = "alert alert-success py-2 small mb-3";
                aiSettingsTestResult.innerHTML = `<i class="fa-solid fa-circle-check me-1"></i><strong>Success (${data.latency_ms}ms):</strong> ${escapeHtml(data.message)}`;
            } else {
                aiSettingsTestResult.className = "alert alert-danger py-2 small mb-3";
                aiSettingsTestResult.innerHTML = `<i class="fa-solid fa-circle-xmark me-1"></i><strong>Failed:</strong> ${escapeHtml(data.message)}`;
            }
        } catch (err) {
            aiSettingsTestResult.className = "alert alert-danger py-2 small mb-3";
            aiSettingsTestResult.innerHTML = `<i class="fa-solid fa-circle-xmark me-1"></i><strong>Error:</strong> ${escapeHtml(err.message)}`;
        }
    }

    async function saveAISettings(e) {
        e.preventDefault();

        if (saveAiSettingsBtn) {
            saveAiSettingsBtn.disabled = true;
            saveAiSettingsBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-1"></span> Saving...';
        }

        const payload = {
            ai_provider: aiProviderSelect.value,
            ai_base_url: aiBaseUrlInput.value || null,
            ai_model: aiModelInput.value || null,
            ai_api_key: aiApiKeyInput.value.trim() ? aiApiKeyInput.value.trim() : null
        };

        try {
            const res = await apiFetch("/auth/ai-settings", {
                method: "POST",
                body: JSON.stringify(payload)
            });

            if (!res.ok) throw new Error("Failed to save AI configuration");

            if (aiSettingsTestResult) {
                aiSettingsTestResult.classList.remove("d-none");
                aiSettingsTestResult.className = "alert alert-success py-2 small mb-3";
                aiSettingsTestResult.innerHTML = '<i class="fa-solid fa-circle-check me-1"></i>AI Configuration saved successfully!';
            }

            loadAISettings();
        } catch (err) {
            console.error("AI Settings save failed:", err);
            if (aiSettingsTestResult) {
                aiSettingsTestResult.classList.remove("d-none");
                aiSettingsTestResult.className = "alert alert-danger py-2 small mb-3";
                aiSettingsTestResult.textContent = `Failed to save: ${err.message}`;
            }
        } finally {
            if (saveAiSettingsBtn) {
                saveAiSettingsBtn.disabled = false;
                saveAiSettingsBtn.innerHTML = '<i class="fa-solid fa-floppy-disk me-1"></i> Save';
            }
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

