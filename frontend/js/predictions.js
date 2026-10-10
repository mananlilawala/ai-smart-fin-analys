// Predictions logic - predictions.js
document.addEventListener("DOMContentLoaded", () => {
    requireAuth();

    const forecastListContainer = document.getElementById("forecastListContainer");

    // Init load
    loadForecasts();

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

    async function loadForecasts() {
        try {
            // Retrieve forecasts and budgets concurrently
            const fRes = await apiFetch("/analytics/forecast");
            const bRes = await apiFetch("/budgets");

            let forecasts = [];
            let budgets = [];

            if (fRes.ok) {
                const data = await fRes.json();
                forecasts = data.forecasts || [];
            }
            if (bRes.ok) {
                budgets = await bRes.json();
            }

            // Map budgets by category name for quick reference
            const budgetMap = {};
            budgets.forEach(b => {
                budgetMap[b.category_name.toLowerCase()] = b.monthly_limit;
            });

            if (forecasts.length === 0) {
                // Return beautiful mock pre-loaded demo view so the page has high premium aesthetics
                renderMockForecasts(budgetMap);
                return;
            }

            // Render actual forecasts
            forecastListContainer.innerHTML = "";
            forecasts.forEach(f => {
                const limit = budgetMap[f.category_name.toLowerCase()];
                const averageForecast = (f.predicted_low + f.predicted_high) / 2;
                
                let isRisk = false;
                let statusBadge = `<span class="badge-fin badge-fin-success"><i class="fa-solid fa-circle-check me-1"></i>Stable</span>`;
                let borderClass = "";

                if (limit && averageForecast > limit) {
                    isRisk = true;
                    statusBadge = `<span class="badge-fin badge-fin-danger"><i class="fa-solid fa-triangle-exclamation me-1"></i>Overrun Risk</span>`;
                    borderClass = "border-start border-danger border-4";
                }

                const card = document.createElement("div");
                card.className = `fin-card bg-white mb-3 ${borderClass} d-flex align-items-center justify-content-between p-3`;
                card.innerHTML = `
                    <div>
                        <h6 class="fw-bold mb-1">${escapeHtml(f.category_name)}</h6>
                        <span class="text-muted small">Projected: <strong>₹${f.predicted_low.toLocaleString("en-IN", {maximumFractionDigits: 0})}</strong> - <strong>₹${f.predicted_high.toLocaleString("en-IN", {maximumFractionDigits: 0})}</strong></span>
                    </div>
                    <div class="text-end">
                        <div class="mb-1">${statusBadge}</div>
                        <span class="text-muted small d-block">${limit ? `Limit: ₹${limit.toLocaleString("en-IN", {maximumFractionDigits:0})}` : "No budget limit"}</span>
                    </div>
                `;
                forecastListContainer.appendChild(card);
            });

        } catch (err) {
            console.error("Forecast query error:", err);
            forecastListContainer.innerHTML = `
                <div class="alert alert-danger">
                    Failed to fetch forecast details. Check backend services.
                </div>
            `;
        }
    }

    function renderMockForecasts(budgetMap) {
        forecastListContainer.innerHTML = `
            <div class="alert alert-warning py-3 mb-4 border-0">
                <i class="fa-solid fa-circle-info me-2"></i>
                <strong>Reference Model Displayed:</strong> Projections require at least 2 months of consecutive transaction logs. Below is a simulation estimate for reference.
            </div>
        `;

        const mockData = [
            { category_name: "Food", predicted_low: 12000, predicted_high: 14500 },
            { category_name: "Shopping", predicted_low: 6500, predicted_high: 8000 },
            { category_name: "Transport", predicted_low: 4000, predicted_high: 4800 },
            { category_name: "Bills", predicted_low: 5000, predicted_high: 5500 }
        ];

        mockData.forEach(f => {
            const limit = budgetMap[f.category_name.toLowerCase()] || (f.category_name === "Food" ? 10000 : 9000);
            const averageForecast = (f.predicted_low + f.predicted_high) / 2;
            
            let isRisk = false;
            let statusBadge = `<span class="badge-fin badge-fin-success"><i class="fa-solid fa-circle-check me-1"></i>Stable</span>`;
            let borderClass = "";

            if (averageForecast > limit) {
                isRisk = true;
                statusBadge = `<span class="badge-fin badge-fin-danger"><i class="fa-solid fa-triangle-exclamation me-1"></i>Overrun Risk</span>`;
                borderClass = "border-start border-danger border-4";
            }

            const card = document.createElement("div");
            card.className = `fin-card bg-white mb-3 ${borderClass} d-flex align-items-center justify-content-between p-3`;
            card.innerHTML = `
                <div>
                    <h6 class="fw-bold mb-1">${f.category_name} <span class="text-muted fw-normal" style="font-size: 0.75rem;">(Simulated)</span></h6>
                    <span class="text-muted small">Projected: <strong>₹${f.predicted_low.toLocaleString("en-IN")}</strong> - <strong>₹${f.predicted_high.toLocaleString("en-IN")}</strong></span>
                </div>
                <div class="text-end">
                    <div class="mb-1">${statusBadge}</div>
                    <span class="text-muted small d-block">Limit: ₹${limit.toLocaleString("en-IN")}</span>
                </div>
            `;
            forecastListContainer.appendChild(card);
        });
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
