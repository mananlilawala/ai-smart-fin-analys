// Analytics Trends Logic - analytics.js (Bklit-UI Minimalist Edition)
document.addEventListener("DOMContentLoaded", () => {
    requireAuth();

    const anomalyTableBody = document.getElementById("anomalyTableBody");
    const catCountBadge = document.getElementById("catCountBadge");
    const sidebarUserName = document.getElementById("sidebarUserName");
    const sidebarUserInitials = document.getElementById("sidebarUserInitials");

    // Init User Details
    apiFetch("/auth/me")
        .then(r => r.json())
        .then(user => {
            if (user && user.name) {
                if (sidebarUserName) sidebarUserName.innerText = user.name;
                if (sidebarUserInitials) sidebarUserInitials.innerText = user.name.charAt(0).toUpperCase();
            }
        })
        .catch(() => {});

    // Init Charts
    loadCategoryChart();
    loadCashFlowChart();
    loadAnomalies();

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

    const BKLIT_COLORS = [
        '#2563EB', '#0D9488', '#10B981', '#F59E0B', 
        '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', 
        '#64748B', '#F97316', '#14B8A6'
    ];

    function getBklitTooltipOptions() {
        return {
            backgroundColor: '#0F172A',
            titleColor: '#FFFFFF',
            bodyColor: '#F8FAFC',
            titleFont: { family: 'Plus Jakarta Sans', size: 12, weight: '800' },
            bodyFont: { family: 'JetBrains Mono', size: 12, weight: '600' },
            padding: { top: 10, bottom: 10, left: 14, right: 14 },
            cornerRadius: 10,
            boxPadding: 6,
            borderColor: '#FFFFFF',
            borderWidth: 2,
            displayColors: true,
            callbacks: {
                label: function(context) {
                    const label = context.dataset.label || '';
                    const val = context.parsed.y !== undefined ? context.parsed.y : context.parsed;
                    return ` ${label}: ₹${Number(val).toLocaleString('en-IN')}`;
                }
            }
        };
    }

    async function loadCategoryChart() {
        const canvas = document.getElementById('categoryChart');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        
        try {
            const res = await apiFetch("/dashboard/categories");
            if (!res.ok) throw new Error("Failed to load category statistics");
            
            const data = await res.json();
            const list = data.categories || [];
            if (catCountBadge) catCountBadge.innerText = `${list.length} categories`;

            if (list.length === 0) {
                new Chart(ctx, {
                    type: 'doughnut',
                    data: {
                        labels: ['No Data'],
                        datasets: [{ data: [1], backgroundColor: ['#E2E8F0'], borderWidth: 0 }]
                    },
                    options: {
                        cutout: '72%',
                        responsive: true,
                        maintainAspectRatio: false,
                        plugins: { legend: { display: false }, tooltip: { enabled: false } }
                    }
                });
                return;
            }

            const labels = list.map(c => c.category_name);
            const amounts = list.map(c => c.amount);

            new Chart(ctx, {
                type: 'doughnut',
                data: {
                    labels: labels,
                    datasets: [{
                        data: amounts,
                        backgroundColor: BKLIT_COLORS.slice(0, list.length),
                        borderWidth: 2,
                        borderColor: '#FFFFFF',
                        hoverOffset: 4
                    }]
                },
                options: {
                    cutout: '72%',
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: {
                        legend: {
                            position: 'bottom',
                            labels: {
                                boxWidth: 8,
                                boxHeight: 8,
                                usePointStyle: true,
                                pointStyle: 'circle',
                                font: { family: 'Inter', size: 11, weight: '500' },
                                color: '#64748B',
                                padding: 12
                            }
                        },
                        tooltip: getBklitTooltipOptions()
                    }
                }
            });

        } catch (err) {
            console.error("Category chart load failed:", err);
        }
    }

    let cashFlowChartInstance = null;
    let cashFlowGranularity = "monthly";
    let cachedTrendsIncomes = [];
    let cachedTrendsExpenses = [];

    const granBtns = document.querySelectorAll("#cashFlowGranularityGroup .bklit-tab-btn");
    granBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            granBtns.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            cashFlowGranularity = btn.getAttribute("data-granularity") || "monthly";
            const sub = document.getElementById("cashFlowTimelineSubtitle");
            if (sub) {
                sub.textContent = cashFlowGranularity === "monthly"
                    ? "Monthly income vs outflow comparison"
                    : "Current month daily income vs outflow";
            }
            renderCashFlowTimelineChart();
        });
    });

    async function loadCashFlowChart() {
        const canvas = document.getElementById('cashFlowChart');
        if (!canvas) return;

        try {
            const [incRes, expRes] = await Promise.all([
                apiFetch("/income"),
                apiFetch("/expenses")
            ]);

            cachedTrendsIncomes = incRes.ok ? await incRes.json() : [];
            cachedTrendsExpenses = expRes.ok ? await expRes.json() : [];
            renderCashFlowTimelineChart();
        } catch (err) {
            console.error("Cash flow chart load failed:", err);
        }
    }

    function renderCashFlowTimelineChart() {
        const canvas = document.getElementById('cashFlowChart');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        if (cashFlowChartInstance) cashFlowChartInstance.destroy();

        const incomes = cachedTrendsIncomes;
        const expenses = cachedTrendsExpenses;
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth();

        let labels = [];
        let incomePoints = [];
        let expensePoints = [];
        const isMonthly = cashFlowGranularity === "monthly";

        if (isMonthly) {
            const monthlyMap = {};
            for (let offset = 5; offset >= 0; offset--) {
                const d = new Date(year, month - offset, 1);
                const mKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
                monthlyMap[mKey] = { inc: 0, exp: 0 };
            }
            incomes.forEach(i => {
                if (!i.date) return;
                const mKey = String(i.date).slice(0, 7);
                if (!monthlyMap[mKey]) monthlyMap[mKey] = { inc: 0, exp: 0 };
                monthlyMap[mKey].inc += Number(i.amount || 0);
            });
            expenses.forEach(e => {
                if (!e.date) return;
                const mKey = String(e.date).slice(0, 7);
                if (!monthlyMap[mKey]) monthlyMap[mKey] = { inc: 0, exp: 0 };
                monthlyMap[mKey].exp += Number(e.amount || 0);
            });

            const sortedMonths = Object.keys(monthlyMap).sort();
            const monthNames = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
            labels = sortedMonths.map(mKey => {
                const [y, m] = mKey.split("-");
                return `${monthNames[parseInt(m, 10) - 1]} ${y}`;
            });
            incomePoints = sortedMonths.map(mKey => Math.round(monthlyMap[mKey].inc));
            expensePoints = sortedMonths.map(mKey => Math.round(monthlyMap[mKey].exp));
        } else {
            const daysInMonth = new Date(year, month + 1, 0).getDate();
            const dailyMap = {};
            for (let d = 1; d <= daysInMonth; d++) {
                const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
                dailyMap[dateKey] = { inc: 0, exp: 0 };
            }
            incomes.forEach(i => { if (dailyMap[i.date]) dailyMap[i.date].inc += Number(i.amount || 0); });
            expenses.forEach(e => { if (dailyMap[e.date]) dailyMap[e.date].exp += Number(e.amount || 0); });

            const sortedDates = Object.keys(dailyMap).sort();
            labels = sortedDates.map(d => `${parseInt(d.split('-')[2], 10)}`);
            let cumIncSum = 0, cumExpSum = 0;
            incomePoints = sortedDates.map(d => { cumIncSum += dailyMap[d].inc; return Math.round(cumIncSum); });
            expensePoints = sortedDates.map(d => { cumExpSum += dailyMap[d].exp; return Math.round(cumExpSum); });
        }

        const incGrad = ctx.createLinearGradient(0, 0, 0, 300);
        incGrad.addColorStop(0, 'rgba(16, 185, 129, 0.25)');
        incGrad.addColorStop(1, 'rgba(16, 185, 129, 0.00)');

        const expGrad = ctx.createLinearGradient(0, 0, 0, 300);
        expGrad.addColorStop(0, 'rgba(239, 68, 68, 0.22)');
        expGrad.addColorStop(1, 'rgba(239, 68, 68, 0.00)');

        cashFlowChartInstance = new Chart(ctx, {
            type: 'line',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: isMonthly ? 'Monthly Income' : 'Cumulative Income',
                        data: incomePoints,
                        borderColor: '#10B981',
                        backgroundColor: incGrad,
                        fill: true,
                        tension: 0.35,
                        borderWidth: 2.5,
                        pointRadius: isMonthly ? 4 : 0,
                        pointBackgroundColor: '#10B981',
                        pointHoverRadius: 6,
                        pointHoverBackgroundColor: '#10B981'
                    },
                    {
                        label: isMonthly ? 'Monthly Outflow' : 'Cumulative Outflow',
                        data: expensePoints,
                        borderColor: '#EF4444',
                        backgroundColor: expGrad,
                        fill: true,
                        tension: 0.35,
                        borderWidth: 2.5,
                        pointRadius: isMonthly ? 4 : 0,
                        pointBackgroundColor: '#EF4444',
                        pointHoverRadius: 6,
                        pointHoverBackgroundColor: '#EF4444'
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: { intersect: false, mode: 'index' },
                plugins: {
                    legend: {
                        position: 'top',
                        align: 'end',
                        labels: {
                            boxWidth: 8,
                            boxHeight: 8,
                            usePointStyle: true,
                            pointStyle: 'circle',
                            font: { family: 'Inter', size: 11, weight: '600' },
                            color: '#64748B'
                        }
                    },
                    tooltip: getBklitTooltipOptions()
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: { font: { family: 'Inter', size: 11 }, color: '#64748B', autoSkip: true, maxTicksLimit: 12 }
                    },
                    y: {
                        grid: { color: '#F1F5F9', borderDash: [4, 4] },
                        ticks: {
                            font: { family: 'Inter', size: 10 },
                            color: '#94A3B8',
                            callback: v => v >= 1000 ? `₹${(v / 1000).toFixed(0)}k` : `₹${v}`
                        }
                    }
                }
            }
        });
    }

    async function loadAnomalies() {
        try {
            const res = await apiFetch("/analytics/anomalies");
            if (!res.ok) throw new Error("Failed to query statistical anomalies");
            
            const list = await res.json();
            
            if (list.length === 0) {
                anomalyTableBody.innerHTML = `
                    <tr>
                        <td colspan="6" class="text-center py-5 text-muted">
                            <i class="fa-solid fa-circle-check d-block fs-2 mb-2 text-success opacity-75"></i>
                            <div class="fw-semibold">All Records Normal</div>
                            <div class="small">No transaction variance exceeds the 2.5 Z-score threshold.</div>
                        </td>
                    </tr>
                `;
                return;
            }

            anomalyTableBody.innerHTML = "";
            list.forEach(a => {
                const row = document.createElement("tr");
                row.innerHTML = `
                    <td class="text-muted">${new Date(a.date).toLocaleDateString("en-IN", { day: '2-digit', month: 'short' })}</td>
                    <td class="fw-semibold text-dark">${escapeHtml(a.merchant || "Unknown")}</td>
                    <td><span class="badge-fin badge-fin-danger">${escapeHtml(a.category_name)}</span></td>
                    <td><span class="fw-bold text-danger">${a.z_score.toFixed(2)}σ</span></td>
                    <td class="fw-bold text-dark">₹${a.expense_amount.toLocaleString("en-IN")}</td>
                    <td class="text-muted small">${escapeHtml(a.reason)}</td>
                `;
                anomalyTableBody.appendChild(row);
            });

        } catch (err) {
            console.error("Anomalies load failed:", err);
            anomalyTableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center py-4 text-danger">Failed to calculate anomalies.</td>
                </tr>
            `;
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
