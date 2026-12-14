// ==============================================================================
// SMARTFINANCE PERIOD REVIEW (MONTHLY / WEEKLY) CONTROLLER — review.js
// Vibrant Minimalist Dashboard Aesthetic matching dashboard.js & trends.js
// ==============================================================================

document.addEventListener("DOMContentLoaded", async () => {
    requireAuth();

    // State
    const now = new Date();
    let periodType = "month"; // "month" or "week"
    let currentYear = now.getFullYear();
    let currentMonth = now.getMonth() + 1; // 1-12
    let currentWeekStart = getMonday(new Date(now)); // Date object
    let filterType = "all"; // "all", "expenses", "incomes", "anomalies"
    let filterCategory = "";
    let searchQuery = "";
    let groupByDay = true;
    let periodData = null;
    let trajectoryChart = null;

    // Palette matching Bklit / Dashboard theme
    const BKLIT_COLORS = [
        '#2563EB', '#0D9488', '#10B981', '#F59E0B', 
        '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', 
        '#64748B', '#F97316', '#14B8A6'
    ];

    // Category visual mapping
    const CATEGORY_ICONS = {
        'Food': { icon: 'fa-utensils', bg: 'rgba(245, 158, 11, 0.1)', color: '#D97706' },
        'Shopping': { icon: 'fa-bag-shopping', bg: 'rgba(236, 72, 153, 0.1)', color: '#DB2777' },
        'Transport': { icon: 'fa-car', bg: 'rgba(14, 165, 233, 0.1)', color: '#0284C7' },
        'Bills': { icon: 'fa-file-invoice-dollar', bg: 'rgba(239, 68, 68, 0.1)', color: '#DC2626' },
        'Entertainment': { icon: 'fa-film', bg: 'rgba(139, 92, 246, 0.1)', color: '#7C3AED' },
        'Rent': { icon: 'fa-house', bg: 'rgba(99, 102, 241, 0.1)', color: '#4F46E5' },
        'EMI/Loan': { icon: 'fa-landmark', bg: 'rgba(100, 116, 139, 0.1)', color: '#475569' },
        'Insurance': { icon: 'fa-shield-halved', bg: 'rgba(16, 185, 129, 0.1)', color: '#059669' },
        'Subscriptions': { icon: 'fa-repeat', bg: 'rgba(168, 85, 247, 0.1)', color: '#9333EA' },
        'Education': { icon: 'fa-graduation-cap', bg: 'rgba(20, 184, 166, 0.1)', color: '#0D9488' },
        'Income': { icon: 'fa-arrow-down', bg: 'rgba(16, 185, 129, 0.12)', color: '#059669' },
        'Other': { icon: 'fa-receipt', bg: 'rgba(148, 163, 184, 0.15)', color: '#64748B' }
    };

    // DOM Elements
    const btnModeMonth = document.getElementById("btnModeMonth");
    const btnModeWeek = document.getElementById("btnModeWeek");
    const navPrevPeriod = document.getElementById("navPrevPeriod");
    const navNextPeriod = document.getElementById("navNextPeriod");
    const navTodayBtn = document.getElementById("navTodayBtn");
    const currentPeriodLabel = document.getElementById("currentPeriodLabel");
    const exportPeriodCsvBtn = document.getElementById("exportPeriodCsvBtn");

    const kpiInflow = document.getElementById("kpiInflow");
    const kpiInflowMeta = document.getElementById("kpiInflowMeta");
    const kpiOutflow = document.getElementById("kpiOutflow");
    const kpiOutflowMeta = document.getElementById("kpiOutflowMeta");
    const kpiSavings = document.getElementById("kpiSavings");
    const kpiSavingsRate = document.getElementById("kpiSavingsRate");
    const kpiAnomalies = document.getElementById("kpiAnomalies");
    const kpiAnomaliesMeta = document.getElementById("kpiAnomaliesMeta");

    const periodDigestText = document.getElementById("periodDigestText");
    const categoryBreakdownContainer = document.getElementById("categoryBreakdownContainer");
    const categoryCountBadge = document.getElementById("categoryCountBadge");
    const periodTxTableBody = document.getElementById("periodTxTableBody");

    const filterTabAll = document.getElementById("filterTabAll");
    const filterTabExpenses = document.getElementById("filterTabExpenses");
    const filterTabIncomes = document.getElementById("filterTabIncomes");
    const filterTabAnomalies = document.getElementById("filterTabAnomalies");
    const filterCategorySelect = document.getElementById("filterCategorySelect");
    const filterSearchInput = document.getElementById("filterSearchInput");
    const toggleGroupViewBtn = document.getElementById("toggleGroupViewBtn");

    const countAll = document.getElementById("countAll");
    const countExpenses = document.getElementById("countExpenses");
    const countIncomes = document.getElementById("countIncomes");
    const countAnomalies = document.getElementById("countAnomalies");

    // Logout Handlers
    function performLogout(e) {
        if (e) e.preventDefault();
        removeToken();
        window.location.href = "/static/login.html";
    }
    const logoutBtnSidebar = document.getElementById("logoutBtnSidebar");
    const logoutBtnMobile = document.getElementById("logoutBtnMobile");
    if (logoutBtnSidebar) logoutBtnSidebar.addEventListener("click", performLogout);
    if (logoutBtnMobile) logoutBtnMobile.addEventListener("click", performLogout);

    // Helpers
    function getMonday(d) {
        const date = new Date(d);
        const day = date.getDay();
        const diff = date.getDate() - day + (day === 0 ? -6 : 1);
        return new Date(date.setDate(diff));
    }

    function formatDateIso(d) {
        const year = d.getFullYear();
        const month = String(d.getMonth() + 1).padStart(2, "0");
        const day = String(d.getDate()).padStart(2, "0");
        return `${year}-${month}-${day}`;
    }

    function formatCurrency(val, currency = "INR") {
        const symbol = currency === "INR" ? "₹" : (currency === "USD" ? "$" : (currency === "EUR" ? "€" : "£"));
        return `${symbol}${Number(val || 0).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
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

    // Load Period Data
    async function loadPeriodData() {
        if (periodTxTableBody) {
            periodTxTableBody.innerHTML = `
                <tr>
                    <td colspan="5" class="text-center py-5 text-muted">
                        <span class="spinner-border spinner-border-sm me-2 text-primary" role="status"></span>Loading period transactions...
                    </td>
                </tr>
            `;
        }

        let url = `/analytics/period-review?period_type=${periodType}`;
        if (periodType === "month") {
            url += `&year=${currentYear}&month=${currentMonth}`;
        } else {
            url += `&week_start=${formatDateIso(currentWeekStart)}`;
        }

        try {
            const res = await apiFetch(url);
            if (!res.ok) throw new Error("Failed to load period review");
            periodData = await res.json();
            renderDashboard();
        } catch (err) {
            console.error("Period review load error:", err);
            if (periodTxTableBody) {
                periodTxTableBody.innerHTML = `
                    <tr>
                        <td colspan="5" class="text-center py-5 text-danger">
                            <i class="fa-solid fa-circle-exclamation d-block fs-3 mb-2"></i>Failed to fetch period review data. Please try again.
                        </td>
                    </tr>
                `;
            }
        }
    }

    // Render Everything
    function renderDashboard() {
        if (!periodData) return;

        const summary = periodData.summary;
        const curr = periodData.currency || "INR";

        // 1. Period Navigator Label
        currentPeriodLabel.textContent = periodData.period_label;

        // 2. Executive KPI Cards
        kpiInflow.textContent = `+${formatCurrency(summary.total_income, curr)}`;
        kpiInflowMeta.textContent = `${summary.income_count} deposit${summary.income_count === 1 ? '' : 's'}`;

        kpiOutflow.textContent = `-${formatCurrency(summary.total_expenses, curr)}`;
        kpiOutflowMeta.textContent = `${summary.expense_count} expense${summary.expense_count === 1 ? '' : 's'}`;

        const net = summary.net_savings;
        kpiSavings.textContent = (net >= 0 ? "+" : "") + formatCurrency(net, curr);
        kpiSavings.className = `kpi-value ${net >= 0 ? 'text-success' : 'text-danger'}`;
        
        kpiSavingsRate.textContent = `${summary.savings_rate.toFixed(1)}% Rate`;
        kpiSavingsRate.className = `kpi-badge-delta ${net >= 0 ? 'bg-success bg-opacity-10 text-success' : 'bg-danger bg-opacity-10 text-danger'}`;

        kpiAnomalies.textContent = `${summary.anomaly_count} Flagged`;
        if (summary.anomaly_count > 0) {
            kpiAnomaliesMeta.className = "kpi-badge-delta bg-danger bg-opacity-10 text-danger";
            kpiAnomaliesMeta.textContent = "Requires Review";
        } else {
            kpiAnomaliesMeta.className = "kpi-badge-delta bg-secondary bg-opacity-10 text-primary";
            kpiAnomaliesMeta.textContent = "Normal Bounds";
        }

        // 3. AI Digest Text
        periodDigestText.textContent = periodData.digest_text || "No activity recorded for this period.";

        // 4. Category Breakdown Progress Meters
        renderCategoryBreakdown(periodData.categories, curr);

        // 5. Trajectory Chart
        renderTrajectoryChart(periodData.daily_stats, curr);

        // 6. Populate Category Filter Dropdown
        populateCategoryFilter(periodData.categories);

        // 7. Update Filter Counts
        countAll.textContent = summary.transaction_count;
        countExpenses.textContent = summary.expense_count;
        countIncomes.textContent = summary.income_count;
        countAnomalies.textContent = summary.anomaly_count;

        // 8. Render Transaction Ledger
        renderTransactionLedger();
    }

    // Category Breakdown Render using Bklit Progress Bars
    function renderCategoryBreakdown(categories, curr) {
        if (!categoryBreakdownContainer) return;

        if (categoryCountBadge) {
            categoryCountBadge.textContent = `${(categories || []).length} categories`;
        }

        if (!categories || categories.length === 0) {
            categoryBreakdownContainer.innerHTML = `
                <div class="text-center py-4 text-muted small">No categorized expenses in this period.</div>
            `;
            return;
        }

        categoryBreakdownContainer.innerHTML = "";
        categories.forEach((cat, idx) => {
            const color = BKLIT_COLORS[idx % BKLIT_COLORS.length];
            const div = document.createElement("div");
            div.className = "category-allocation-item";
            div.innerHTML = `
                <div class="d-flex align-items-center justify-content-between small fw-semibold mb-1">
                    <span class="d-flex align-items-center gap-2">
                        <span style="width: 8px; height: 8px; border-radius: 50%; background-color: ${color}; display: inline-block;"></span>
                        <span class="text-dark fw-bold">${escapeHtml(cat.category)}</span>
                        <span class="badge-fin badge-fin-neutral" style="font-size: 0.65rem; padding: 1px 6px;">${cat.count} tx</span>
                    </span>
                    <span class="text-dark fw-bold">
                        ${formatCurrency(cat.amount, curr)} 
                        <span class="text-muted fw-normal" style="font-size: 0.75rem;">(${cat.percentage}%)</span>
                    </span>
                </div>
                <div class="bklit-progress-track">
                    <div class="bklit-progress-fill" style="width: ${Math.min(cat.percentage, 100)}%; background-color: ${color};"></div>
                </div>
            `;
            categoryBreakdownContainer.appendChild(div);
        });
    }

    // Trajectory Chart Render matching Dashboard Chart.js styling
    function renderTrajectoryChart(dailyStats, curr) {
        const ctx = document.getElementById("periodTrajectoryChart");
        if (!ctx) return;

        if (trajectoryChart) {
            trajectoryChart.destroy();
        }

        const labels = dailyStats.map(d => `${d.day_name} ${d.date.split("-")[2]}`);
        const incomeData = dailyStats.map(d => d.income);
        const expenseData = dailyStats.map(d => d.expenses);

        trajectoryChart = new Chart(ctx, {
            type: "bar",
            data: {
                labels: labels,
                datasets: [
                    {
                        label: "Inflow",
                        data: incomeData,
                        backgroundColor: "rgba(16, 185, 129, 0.85)",
                        hoverBackgroundColor: "#10B981",
                        borderRadius: 4,
                        borderSkipped: false
                    },
                    {
                        label: "Outflow",
                        data: expenseData,
                        backgroundColor: "rgba(239, 68, 68, 0.85)",
                        hoverBackgroundColor: "#EF4444",
                        borderRadius: 4,
                        borderSkipped: false
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: "top",
                        labels: {
                            font: { family: "Inter", weight: "600", size: 11 },
                            boxWidth: 12,
                            color: "#475569"
                        }
                    },
                    tooltip: {
                        backgroundColor: '#0F172A',
                        titleFont: { family: 'Inter', size: 12, weight: 'bold' },
                        bodyFont: { family: 'Inter', size: 12 },
                        padding: 10,
                        cornerRadius: 8,
                        callbacks: {
                            label: (context) => ` ${context.dataset.label}: ${formatCurrency(context.raw, curr)}`
                        }
                    }
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: {
                            font: { family: "Inter", size: 10 },
                            color: "#64748B"
                        }
                    },
                    y: {
                        beginAtZero: true,
                        grid: {
                            color: '#F1F5F9',
                            borderDash: [4, 4]
                        },
                        ticks: {
                            font: { family: "Inter", size: 10 },
                            color: "#64748B",
                            callback: (v) => formatCurrency(v, curr)
                        }
                    }
                }
            }
        });
    }

    // Category Filter Options
    function populateCategoryFilter(categories) {
        const currentVal = filterCategorySelect.value;
        filterCategorySelect.innerHTML = '<option value="">All Categories</option>';
        if (categories) {
            categories.forEach(c => {
                const opt = document.createElement("option");
                opt.value = c.category;
                opt.textContent = `${c.category} (${c.count})`;
                if (c.category === currentVal) opt.selected = true;
                filterCategorySelect.appendChild(opt);
            });
        }
    }

    // Render Transaction Ledger inside .bklit-table
    function renderTransactionLedger() {
        if (!periodData || !periodData.transactions || !periodTxTableBody) return;

        const curr = periodData.currency || "INR";
        let list = [...periodData.transactions];

        // Apply type filter
        if (filterType === "expenses") {
            list = list.filter(t => t.type === "expense");
        } else if (filterType === "incomes") {
            list = list.filter(t => t.type === "income");
        } else if (filterType === "anomalies") {
            list = list.filter(t => t.is_anomaly);
        }

        // Apply category filter
        if (filterCategory) {
            list = list.filter(t => t.category.toLowerCase() === filterCategory.toLowerCase());
        }

        // Apply search query
        if (searchQuery) {
            const q = searchQuery.toLowerCase();
            list = list.filter(t => 
                (t.title && t.title.toLowerCase().includes(q)) ||
                (t.category && t.category.toLowerCase().includes(q)) ||
                (t.payment_method && t.payment_method.toLowerCase().includes(q))
            );
        }

        if (list.length === 0) {
            periodTxTableBody.innerHTML = `
                <tr>
                    <td colspan="5" class="text-center py-5 text-muted">
                        <i class="fa-solid fa-receipt fs-3 d-block mb-2 opacity-50"></i>
                        <div class="fw-semibold">No transactions match your current period filter.</div>
                        <div class="small">Try switching filter tabs or choosing a different period.</div>
                    </td>
                </tr>
            `;
            return;
        }

        periodTxTableBody.innerHTML = "";

        if (groupByDay) {
            // Group by date
            const grouped = {};
            list.forEach(tx => {
                const d = tx.date;
                if (!grouped[d]) grouped[d] = [];
                grouped[d].push(tx);
            });

            // Sort dates descending
            const dates = Object.keys(grouped).sort((a, b) => b.localeCompare(a));
            dates.forEach(dStr => {
                const txs = grouped[dStr];
                const dObj = new Date(dStr + "T00:00:00");
                const dayLabel = dObj.toLocaleDateString("en-IN", {
                    weekday: "long",
                    day: "2-digit",
                    month: "short",
                    year: "numeric"
                });

                const dayInflow = txs.filter(t => t.type === "income").reduce((acc, t) => acc + t.amount, 0);
                const dayOutflow = txs.filter(t => t.type === "expense").reduce((acc, t) => acc + t.amount, 0);

                // Subheader row for the day
                const headerRow = document.createElement("tr");
                headerRow.className = "table-group-header";
                headerRow.innerHTML = `
                    <td colspan="5" class="py-2.5 px-3">
                        <div class="d-flex align-items-center justify-content-between flex-wrap gap-2">
                            <span class="fw-bold small text-dark">
                                <i class="fa-regular fa-calendar text-primary me-2"></i>${dayLabel}
                                <span class="badge-fin badge-fin-neutral ms-2" style="font-size: 0.65rem;">${txs.length} ${txs.length === 1 ? 'entry' : 'entries'}</span>
                            </span>
                            <span class="d-flex align-items-center gap-3 small">
                                ${dayInflow > 0 ? `<span class="text-success fw-bold">+${formatCurrency(dayInflow, curr)}</span>` : ''}
                                ${dayOutflow > 0 ? `<span class="text-danger fw-bold">-${formatCurrency(dayOutflow, curr)}</span>` : ''}
                            </span>
                        </div>
                    </td>
                `;
                periodTxTableBody.appendChild(headerRow);

                // Transaction rows for this day
                txs.forEach(tx => {
                    periodTxTableBody.appendChild(createTransactionRow(tx, curr, false));
                });
            });
        } else {
            // Flat List View
            list.forEach(tx => {
                periodTxTableBody.appendChild(createTransactionRow(tx, curr, true));
            });
        }
    }

    // Helper: Create individual transaction <tr> matching dashboard.js table format
    function createTransactionRow(tx, curr, showDate = false) {
        const isIncome = tx.type === "income";
        const catName = isIncome ? "Income" : (tx.category || "Other");
        const iconConfig = CATEGORY_ICONS[catName] || CATEGORY_ICONS['Other'];

        const dateObj = new Date(tx.date + "T00:00:00");
        const formattedDate = dateObj.toLocaleDateString("en-IN", {
            day: "2-digit",
            month: "short"
        });

        const amountClass = isIncome ? "text-success fw-bold" : "fw-bold text-dark";
        const amountPrefix = isIncome ? "+" : "-";
        const paymentMethod = tx.payment_method || (isIncome ? "Deposit" : "UPI");

        const row = document.createElement("tr");

        row.innerHTML = `
            <td>
                <div class="d-flex align-items-center" style="gap: 14px;">
                    <div class="category-avatar" style="background-color: ${iconConfig.bg}; color: ${iconConfig.color}; flex-shrink: 0; margin-right: 14px;">
                        <i class="fa-solid ${iconConfig.icon}"></i>
                    </div>
                    <div style="min-width: 0;">
                        <div class="d-flex align-items-center gap-2 flex-wrap">
                            <span class="fw-semibold text-dark text-truncate" style="letter-spacing: -0.01em;">${escapeHtml(tx.title)}</span>
                            ${tx.is_anomaly ? `<span class="badge-fin badge-fin-danger" style="font-size: 0.65rem;"><i class="fa-solid fa-triangle-exclamation me-1"></i>Outlier (${tx.z_score ? tx.z_score.toFixed(1) : 'High'})</span>` : ''}
                        </div>
                        <div class="small text-muted" style="font-size: 0.725rem;">
                            ${isIncome ? 'Direct Inflow' : 'Verified Merchant'}
                            ${showDate ? ` &bull; ${tx.date}` : ''}
                        </div>
                    </div>
                </div>
            </td>
            <td>
                <span class="badge-fin ${isIncome ? 'badge-fin-success' : 'badge-fin-neutral'}">
                    ${escapeHtml(catName)}
                </span>
            </td>
            <td>
                <span class="small text-muted fw-medium" style="font-size: 0.775rem;">
                    <i class="fa-solid fa-credit-card me-1 opacity-50"></i>${escapeHtml(paymentMethod)}
                </span>
            </td>
            <td>
                <span class="small text-muted">${formattedDate}</span>
            </td>
            <td class="text-end">
                <span class="${amountClass}" style="font-family: var(--font-heading); font-size: 0.925rem;">
                    ${amountPrefix}${formatCurrency(tx.amount, curr)}
                </span>
            </td>
        `;

        return row;
    }

    // Export CSV of this period
    exportPeriodCsvBtn.addEventListener("click", () => {
        if (!periodData || !periodData.transactions || periodData.transactions.length === 0) {
            alert("No transactions to export for this period.");
            return;
        }

        const headers = ["ID", "Type", "Date", "Title", "Category", "Amount", "Currency", "Payment Method", "Is Anomaly"];
        const rows = periodData.transactions.map(t => [
            t.id,
            t.type,
            t.date,
            `"${(t.title || '').replace(/"/g, '""')}"`,
            `"${(t.category || '').replace(/"/g, '""')}"`,
            t.amount,
            periodData.currency || "INR",
            `"${(t.payment_method || '').replace(/"/g, '""')}"`,
            t.is_anomaly ? "YES" : "NO"
        ]);

        const csvContent = "data:text/csv;charset=utf-8," + [headers.join(","), ...rows.map(r => r.join(","))].join("\n");
        const encodedUri = encodeURI(csvContent);
        const link = document.createElement("a");
        link.setAttribute("href", encodedUri);
        link.setAttribute("download", `finora_${periodType}_review_${periodData.start_date}_to_${periodData.end_date}.csv`);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    });

    // Period Mode Switching
    btnModeMonth.addEventListener("click", () => {
        if (periodType === "month") return;
        periodType = "month";
        btnModeMonth.classList.add("active");
        btnModeWeek.classList.remove("active");
        loadPeriodData();
    });

    btnModeWeek.addEventListener("click", () => {
        if (periodType === "week") return;
        periodType = "week";
        btnModeWeek.classList.add("active");
        btnModeMonth.classList.remove("active");
        loadPeriodData();
    });

    // Period Navigation
    navPrevPeriod.addEventListener("click", () => {
        if (periodType === "month") {
            currentMonth--;
            if (currentMonth < 1) {
                currentMonth = 12;
                currentYear--;
            }
        } else {
            currentWeekStart.setDate(currentWeekStart.getDate() - 7);
        }
        loadPeriodData();
    });

    navNextPeriod.addEventListener("click", () => {
        if (periodType === "month") {
            currentMonth++;
            if (currentMonth > 12) {
                currentMonth = 1;
                currentYear++;
            }
        } else {
            currentWeekStart.setDate(currentWeekStart.getDate() + 7);
        }
        loadPeriodData();
    });

    navTodayBtn.addEventListener("click", () => {
        const today = new Date();
        currentYear = today.getFullYear();
        currentMonth = today.getMonth() + 1;
        currentWeekStart = getMonday(new Date(today));
        loadPeriodData();
    });

    // Filter Segmented Tabs
    function updateTabClasses(activeBtn) {
        [filterTabAll, filterTabExpenses, filterTabIncomes, filterTabAnomalies].forEach(b => {
            b.classList.remove("active");
        });
        activeBtn.classList.add("active");
    }

    filterTabAll.addEventListener("click", () => {
        filterType = "all";
        updateTabClasses(filterTabAll);
        renderTransactionLedger();
    });

    filterTabExpenses.addEventListener("click", () => {
        filterType = "expenses";
        updateTabClasses(filterTabExpenses);
        renderTransactionLedger();
    });

    filterTabIncomes.addEventListener("click", () => {
        filterType = "incomes";
        updateTabClasses(filterTabIncomes);
        renderTransactionLedger();
    });

    filterTabAnomalies.addEventListener("click", () => {
        filterType = "anomalies";
        updateTabClasses(filterTabAnomalies);
        renderTransactionLedger();
    });

    filterCategorySelect.addEventListener("change", (e) => {
        filterCategory = e.target.value;
        renderTransactionLedger();
    });

    filterSearchInput.addEventListener("input", (e) => {
        searchQuery = e.target.value.trim();
        renderTransactionLedger();
    });

    toggleGroupViewBtn.addEventListener("click", () => {
        groupByDay = !groupByDay;
        toggleGroupViewBtn.innerHTML = groupByDay ? 
            '<i class="fa-solid fa-layer-group me-1"></i> Group by Day' : 
            '<i class="fa-solid fa-table-list me-1"></i> Flat View';
        renderTransactionLedger();
    });

    // Initial Load
    await loadPeriodData();
});
