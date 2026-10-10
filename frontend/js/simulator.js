// What-if simulator logic - simulator.js
document.addEventListener("DOMContentLoaded", () => {
    requireAuth();

    // Sliders
    const sliders = document.querySelectorAll(".category-slider");
    const resetSlidersBtn = document.getElementById("resetSlidersBtn");
    
    // Top Summary elements
    const baseIncomeDisp = document.getElementById("baseIncomeDisp");
    const simExpensesDisp = document.getElementById("simExpensesDisp");
    const simSavingsTopDisp = document.getElementById("simSavingsTopDisp");

    // Result elements
    const simSavings = document.getElementById("simSavings");
    const savingsDeltaBadge = document.getElementById("savingsDeltaBadge");
    const simSavingsRate = document.getElementById("simSavingsRate");
    const simGoalImpact = document.getElementById("simGoalImpact");

    // Listeners
    sliders.forEach(slider => {
        slider.addEventListener("input", onSliderChange);
    });

    if (resetSlidersBtn) {
        resetSlidersBtn.addEventListener("click", () => {
            sliders.forEach(slider => {
                slider.value = 0;
                const catName = slider.dataset.cat;
                const labelVal = document.getElementById(`val${catName}`);
                if (labelVal) {
                    labelVal.className = "badge bg-light text-dark border";
                    labelVal.textContent = "0% change";
                }
            });
            triggerSimulation();
        });
    }

    // Run initial baseline fetch
    triggerSimulation();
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
        const catName = e.target.dataset.cat;
        const pct = parseInt(e.target.value);
        
        // Update label badge style & text
        const labelVal = document.getElementById(`val${catName}`);
        if (labelVal) {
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

        } catch (err) {
            console.error("Simulation run failed:", err);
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
});

