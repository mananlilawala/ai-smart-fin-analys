// Financial goals ledger actions - goals.js
document.addEventListener("DOMContentLoaded", () => {
    requireAuth();

    const goalsListContainer = document.getElementById("goalsListContainer");
    const addGoalForm = document.getElementById("addGoalForm");

    // Init fetch
    loadGoals();

    // Listeners
    addGoalForm.addEventListener("submit", createGoal);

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

    async function loadGoals() {
        goalsListContainer.innerHTML = `
            <div class="col-12 text-center py-5">
                <span class="spinner-border spinner-border-sm me-2" role="status"></span>Loading target milestones...
            </div>
        `;

        try {
            const res = await apiFetch("/goals");
            if (!res.ok) throw new Error("Goals fetch failed");

            const list = await res.json();

            if (list.length === 0) {
                goalsListContainer.innerHTML = `
                    <div class="col-12 text-center py-5 text-muted">
                        <i class="fa-solid fa-bullseye d-block fs-2 mb-2 opacity-50"></i>No active target milestones configured. Create a goal to begin.
                    </div>
                `;
                return;
            }

            goalsListContainer.innerHTML = "";
            list.forEach(goal => {
                const targetAmt = goal.target_amount;
                const currentAmt = goal.current_amount || 0.0;
                
                // Calculate percentage progress
                const rawPct = (currentAmt / targetAmt) * 100;
                const pct = Math.min(100, Math.max(0, rawPct));

                // Calculate months remaining
                const today = new Date();
                const targetDate = new Date(goal.target_date);
                const diffTime = targetDate - today;
                const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                const monthsRemaining = diffDays / 30.4;

                let requiredMonthlySavings = 0;
                let scheduleText = "";

                if (currentAmt >= targetAmt) {
                    scheduleText = `<span class="text-success fw-bold"><i class="fa-solid fa-circle-check me-1"></i>Goal Achieved!</span>`;
                } else if (monthsRemaining <= 0) {
                    scheduleText = `<span class="text-danger fw-bold"><i class="fa-solid fa-clock-rotate-left me-1"></i>Deadline passed</span>`;
                } else {
                    const remainingAmt = targetAmt - currentAmt;
                    requiredMonthlySavings = remainingAmt / monthsRemaining;
                    scheduleText = `Requires savings of <strong>₹${requiredMonthlySavings.toLocaleString("en-IN", {maximumFractionDigits:0})}/mo</strong> to reach on target.`;
                }

                const col = document.createElement("div");
                col.className = "col-md-6";
                col.innerHTML = `
                    <div class="fin-card bg-white h-100 d-flex flex-column justify-content-between">
                        <div>
                            <div class="d-flex justify-content-between align-items-start mb-2">
                                <h5 class="fw-bold mb-0 text-primary">${escapeHtml(goal.goal_name)}</h5>
                                <span class="badge bg-secondary-subtle text-secondary small py-1 px-2 rounded">
                                    Target: ${targetDate.toLocaleDateString("en-IN", {day:"2-digit", month:"short", year:"numeric"})}
                                </span>
                            </div>
                            <span class="text-muted small">Target progress: <strong>₹${currentAmt.toLocaleString("en-IN", {maximumFractionDigits:0})}</strong> of <strong>₹${targetAmt.toLocaleString("en-IN", {maximumFractionDigits:0})}</strong></span>
                            
                            <!-- Custom Gradient Progress Bar -->
                            <div class="progress my-3" style="height: 10px; background-color: var(--border-color);">
                                <div class="progress-bar progress-bar-fin" role="progressbar" style="width: ${pct}%" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"></div>
                            </div>
                        </div>
                        <div class="border-top pt-2 mt-2 d-flex justify-content-between align-items-center small text-muted">
                            <span>${scheduleText}</span>
                            <span class="fw-bold text-accent">${pct.toFixed(0)}%</span>
                        </div>
                    </div>
                `;
                goalsListContainer.appendChild(col);
            });

        } catch (err) {
            console.error("Goals render failed:", err);
            goalsListContainer.innerHTML = `
                <div class="col-12 text-center py-5 text-danger">
                    Failed to fetch financial goals. Check backend services.
                </div>
            `;
        }
    }

    async function createGoal(e) {
        e.preventDefault();

        const nameInput = document.getElementById("goalName");
        const amountInput = document.getElementById("goalAmount");
        const dateInput = document.getElementById("goalDate");

        const payload = {
            goal_name: nameInput.value.trim(),
            target_amount: parseFloat(amountInput.value),
            target_date: dateInput.value
        };

        try {
            const res = await apiFetch("/goals", {
                method: "POST",
                body: JSON.stringify(payload)
            });

            if (!res.ok) throw new Error("Failed to post goal");

            // Clear modal fields and hide
            addGoalForm.reset();
            const modalEl = document.getElementById("addGoalModal");
            const modalInstance = bootstrap.Modal.getInstance(modalEl);
            if (modalInstance) modalInstance.hide();

            // Refresh list
            loadGoals();

        } catch (err) {
            console.error("Goal creation failed:", err);
            alert("Failed to configure target milestone.");
        }
    }

    function escapeHtml(str) {
        if (!str) return "";
        return str.replace(/&/g, "&amp;")
                  .replace(/</g, "&lt;")
                  .replace(/>/g, "&gt;")
                  .replace(/"/g, "&quot;")
                  .replace(/'/g, "&#039;");
    }
});
