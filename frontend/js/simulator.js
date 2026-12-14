// What-if simulator logic - simulator.js
document.addEventListener("DOMContentLoaded", () => {
    requireAuth();

    // Sliders
    const sliders = document.querySelectorAll(".category-slider");
    const resetSlidersBtn = document.getElementById("resetSlidersBtn");
    const aiScenarioContainer = document.getElementById("aiScenarioContainer");
    
    // Top Summary elements
    const baseIncomeDisp = document.getElementById("baseIncomeDisp");
    const simExpensesDisp = document.getElementById("simExpensesDisp");
    const simSavingsTopDisp = document.getElementById("simSavingsTopDisp");

    // Result elements
    const simSavings = document.getElementById("simSavings");
    const savingsDeltaBadge = document.getElementById("savingsDeltaBadge");
    const simSavingsRate = document.getElementById("simSavingsRate");
    const simGoalImpact = document.getElementById("simGoalImpact");

    let initialAutoApplied = false;

    // Listeners
    sliders.forEach(slider => {
        slider.addEventListener("input", onSliderChange);
    });

    if (resetSlidersBtn) {
        resetSlidersBtn.addEventListener("click", () => {
            sliders.forEach(slider => {
                slider.value = 0;
                updateSliderBadge(slider, 0);
            });
            if (aiScenarioContainer) aiScenarioContainer.innerHTML = "";
            // Clean URL query parameters without reloading
            if (window.location.search) {
                window.history.replaceState({}, document.title, window.location.pathname);
            }
            triggerSimulation();
        });
    }

    // Run initial startup sequence
    initSimulator();
    loadFixedExpenses();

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

    async function initSimulator() {
        const baselineData = await triggerSimulation();
        if (baselineData && baselineData.category_breakdown && !initialAutoApplied) {
            const applied = checkAndApplyUrlScenario(baselineData.category_breakdown);
            if (applied) {
                initialAutoApplied = true;
                await triggerSimulation();
            }
        }
    }

    function updateSliderBadge(slider, pct) {
        const catName = slider.dataset.cat;
        const labelVal = document.getElementById(`val${catName}`);
        if (!labelVal) return;

        if (pct === 0) {
            labelVal.className = "badge bg-light text-dark border";
            labelVal.textContent = "0% change";
        } else if (pct > 0) {
            labelVal.className = "badge bg-danger-subtle text-danger border border-danger-subtle";
            labelVal.textContent = `+${pct}% spend`;
        } else {
            labelVal.className = "badge bg-success-subtle text-success border border-success-subtle";
            labelVal.textContent = `${pct}% spend`;
        }
    }

    function checkAndApplyUrlScenario(breakdown) {
        const urlParams = new URLSearchParams(window.location.search);
        const hasAuto = urlParams.get("auto_apply") === "true" || urlParams.has("cat") || urlParams.has("cut_amount") || urlParams.has("cut_pct");
        if (!hasAuto) return false;

        const recTitle = urlParams.get("title") || "AI Recommended Savings Plan";
        const targetCat = urlParams.get("cat") || "Food";
        const cutAmount = parseFloat(urlParams.get("cut_amount")) || 0;
        const cutPctParam = parseFloat(urlParams.get("cut_pct"));

        let appliedChanges = [];

        // 1. Specific Target Category
        const slider = document.querySelector(`.category-slider[data-cat="${targetCat}"]`);
        if (slider) {
            let pct = 0;
            if (!isNaN(cutPctParam) && cutPctParam !== 0) {
                pct = cutPctParam;
            } else if (cutAmount > 0 && breakdown && breakdown.length > 0) {
                const catData = breakdown.find(b => b.category.toLowerCase() === targetCat.toLowerCase());
                const baseSpend = (catData && catData.original > 0) ? catData.original : 10000;
                pct = -Math.round((cutAmount / baseSpend) * 100);
                // Snap to steps of 5 and clamp between -50 and 50
                pct = Math.round(pct / 5) * 5;
                pct = Math.max(-50, Math.min(50, pct));
                if (pct === 0) pct = -5;
            } else {
                pct = -20;
            }

            slider.value = pct;
            updateSliderBadge(slider, pct);
            appliedChanges.push({
                cat: targetCat,
                pct: pct,
                amount: cutAmount > 0 ? cutAmount : null
            });

            // Highlight slider container
            const sliderParent = slider.closest(".mb-4");
            if (sliderParent) {
                sliderParent.style.transition = "all 0.3s ease";
                sliderParent.style.padding = "0.75rem";
                sliderParent.style.borderRadius = "0.5rem";
                sliderParent.style.backgroundColor = "rgba(16, 185, 129, 0.08)";
                sliderParent.style.border = "1.5px solid rgba(16, 185, 129, 0.35)";
            }
        }

        // 2. Direct Category Adjustments in URL (e.g. ?Food=-15&Shopping=-15)
        sliders.forEach(s => {
            const catName = s.dataset.cat;
            if (catName !== targetCat && urlParams.has(catName)) {
                const val = parseInt(urlParams.get(catName));
                if (!isNaN(val)) {
                    s.value = val;
                    updateSliderBadge(s, val);
                    appliedChanges.push({ cat: catName, pct: val, amount: null });
                }
            }
        });

        // 3. Render AI Plan Banner
        if (appliedChanges.length > 0 && aiScenarioContainer) {
            let summaryText = "";
            const first = appliedChanges[0];
            if (cutAmount > 0) {
                summaryText = `Reduced <strong>${escapeHtml(first.cat)}</strong> spending by <strong>₹${cutAmount.toLocaleString("en-IN")}</strong> (${Math.abs(first.pct)}% cut) as recommended by your AI Checkup!`;
            } else {
                const parts = appliedChanges.map(c => `<strong>${escapeHtml(c.cat)}</strong> by ${c.pct}%`);
                summaryText = `Automatically adjusted ${parts.join(" and ")} to test your savings plan.`;
            }

            aiScenarioContainer.innerHTML = `
                <div class="alert alert-success d-flex flex-wrap align-items-center justify-content-between p-3 mb-4 rounded-3 border-2 border-success shadow-sm fade-in">
                    <div class="d-flex align-items-center gap-3">
                        <div class="rounded-circle bg-success text-white d-flex align-items-center justify-content-center flex-shrink-0" style="width: 42px; height: 42px; font-size: 1.15rem;">
                            <i class="fa-solid fa-wand-magic-sparkles"></i>
                        </div>
                        <div>
                            <div class="fw-bold text-success d-flex align-items-center gap-2 flex-wrap" style="font-size: 0.95rem;">
                                <span class="badge bg-success text-white px-2 py-0.5">AI Scenario Active</span>
                                <span>${escapeHtml(recTitle)}</span>
                            </div>
                            <div class="small text-dark mt-1">
                                ${summaryText} Check the new projected savings and goal impact below.
                            </div>
                        </div>
                    </div>
                    <div class="mt-2 mt-md-0">
                        <button type="button" class="btn btn-outline-secondary btn-sm" id="clearAiPlanBtn">
                            <i class="fa-solid fa-rotate-left me-1"></i> Reset to Baseline
                        </button>
                    </div>
                </div>
            `;

            const clearBtn = document.getElementById("clearAiPlanBtn");
            if (clearBtn) {
                clearBtn.addEventListener("click", () => {
                    if (resetSlidersBtn) resetSlidersBtn.click();
                });
            }

            return true;
        }

        return false;
    }

    async function loadFixedExpenses() {
        const container = document.getElementById("fixedExpensesBreakdown");
        const totalEl = document.getElementById("fixedExpensesTotal");
        if (!container) return;

        try {
            const res = await apiFetch("/onboarding/baseline");
            if (!res.ok) {
                container.innerHTML = '<div class="text-muted small">No profile data found.</div>';
                return;
            }
            const d = await res.json();

            const items = [
                { label: "Rent / Housing", icon: "fa-house", value: d.rent || 0 },
                { label: "EMI / Loan Repayments", icon: "fa-bank", value: d.emi || 0 },
                { label: "Insurance Premiums", icon: "fa-shield-halved", value: d.insurance || 0 },
                { label: "Subscriptions", icon: "fa-mobile-screen", value: d.subscriptions || 0 },
            ].filter(item => item.value > 0);

            if (items.length === 0) {
                container.innerHTML = '<div class="text-muted small py-1"><i class="fa-solid fa-circle-check text-success me-1"></i>No fixed commitments recorded.</div>';
                if (totalEl) totalEl.textContent = "₹0";
                return;
            }

            const total = items.reduce((sum, i) => sum + i.value, 0);

            container.innerHTML = items.map(item => `
                <div class="d-flex justify-content-between align-items-center py-1 border-bottom" style="font-size:0.875rem;">
                    <span class="text-muted"><i class="fa-solid ${item.icon} me-2 text-warning"></i>${item.label}</span>
                    <span class="fw-semibold text-dark">₹${item.value.toLocaleString("en-IN", { maximumFractionDigits: 0 })}</span>
                </div>
            `).join("");

            if (totalEl) totalEl.textContent = `₹${total.toLocaleString("en-IN", { maximumFractionDigits: 0 })}`;

        } catch (err) {
            container.innerHTML = '<div class="text-muted small">Could not load fixed expenses.</div>';
        }
    }

    let debounceTimeout;
    function onSliderChange(e) {
        const pct = parseInt(e.target.value);
        updateSliderBadge(e.target, pct);

        // Debounce actual API call
        clearTimeout(debounceTimeout);
        debounceTimeout = setTimeout(() => {
            triggerSimulation();
        }, 150);
    }

    async function triggerSimulation() {
        try {
            const category_changes = {};
            sliders.forEach(slider => {
                const cat = slider.dataset.cat;
                const val = parseFloat(slider.value);
                category_changes[cat] = val;
            });

            const res = await apiFetch("/simulate", {
                method: "POST",
                body: JSON.stringify({
                    category_changes: category_changes
                })
            });

            if (!res.ok) throw new Error("Simulator fetch query failed");

            const data = await res.json();

            // Update Top Overview Cards
            if (baseIncomeDisp) animateNumber(baseIncomeDisp, data.original_income, "₹");
            if (simExpensesDisp) animateNumber(simExpensesDisp, data.new_expenses, "₹");
            if (simSavingsTopDisp) animateNumber(simSavingsTopDisp, data.new_savings, "₹");

            // Render Output with countUp animations
            animateNumber(simSavings, data.new_savings, "₹");
            animateNumber(simSavingsRate, data.new_savings_rate, "", "%");

            // Update delta badge
            if (savingsDeltaBadge) {
                const delta = data.new_savings - data.original_savings;
                if (Math.abs(delta) < 1) {
                    savingsDeltaBadge.innerHTML = `Base Savings: ₹${data.original_savings.toLocaleString("en-IN", {maximumFractionDigits: 0})}/mo`;
                    savingsDeltaBadge.className = "small text-muted mt-1";
                } else if (delta > 0) {
                    savingsDeltaBadge.innerHTML = `<span class="text-success fw-semibold"><i class="fa-solid fa-arrow-trend-up me-1"></i>+₹${delta.toLocaleString("en-IN", {maximumFractionDigits: 0})}/mo</span> vs base (₹${data.original_savings.toLocaleString("en-IN", {maximumFractionDigits: 0})})`;
                } else {
                    savingsDeltaBadge.innerHTML = `<span class="text-danger fw-semibold"><i class="fa-solid fa-arrow-trend-down me-1"></i>-₹${Math.abs(delta).toLocaleString("en-IN", {maximumFractionDigits: 0})}/mo</span> vs base (₹${data.original_savings.toLocaleString("en-IN", {maximumFractionDigits: 0})})`;
                }
            }

            // Update category rupee amount tags
            if (data.category_breakdown) {
                data.category_breakdown.forEach(item => {
                    const amtEl = document.getElementById(`amount${item.category}`);
                    if (amtEl) {
                        amtEl.textContent = `₹${item.simulated.toLocaleString("en-IN", {maximumFractionDigits: 0})}`;
                        if (item.diff < 0) {
                            amtEl.className = "text-success fw-semibold small me-2";
                        } else if (item.diff > 0) {
                            amtEl.className = "text-danger fw-semibold small me-2";
                        } else {
                            amtEl.className = "text-muted small me-2";
                        }
                    }
                });
            }

            // Update Goal Impact
            if (data.goal_impact > 0) {
                simGoalImpact.className = "text-success fw-bold small fade-in";
                simGoalImpact.innerHTML = `<i class="fa-solid fa-circle-check me-1"></i>Achieve active goals <strong>${data.goal_impact.toFixed(1)}</strong> months sooner!`;
            } else if (data.goal_impact < 0) {
                simGoalImpact.className = "text-danger fw-bold small fade-in";
                simGoalImpact.innerHTML = `<i class="fa-solid fa-circle-exclamation me-1"></i>Achieve active goals <strong>${Math.abs(data.goal_impact).toFixed(1)}</strong> months later.`;
            } else {
                simGoalImpact.className = "text-muted small fade-in";
                simGoalImpact.innerHTML = `<i class="fa-solid fa-circle-info me-1"></i>No active savings change timeline impact modeled.`;
            }

            return data;

        } catch (err) {
            console.error("Simulation run failed:", err);
            return null;
        }
    }

    function animateNumber(element, target, prefix = "", suffix = "") {
        let current = 0;
        const cleanText = element.textContent.replace(/[₹%,]/g, "");
        current = parseFloat(cleanText) || 0;
        
        const duration = 250; // ms
        const steps = 12;
        const stepTime = duration / steps;
        const diff = target - current;
        let count = 0;

        const timer = setInterval(() => {
            count++;
            const val = current + (diff * (count / steps));
            element.textContent = `${prefix}${val.toLocaleString("en-IN", {maximumFractionDigits: 0})}${suffix}`;
            if (count >= steps) {
                clearInterval(timer);
                element.textContent = `${prefix}${target.toLocaleString("en-IN", {maximumFractionDigits: 0})}${suffix}`;
            }
        }, stepTime);
    }

    function escapeHtml(str) {
        if (!str) return "";
        return String(str)
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }
});

