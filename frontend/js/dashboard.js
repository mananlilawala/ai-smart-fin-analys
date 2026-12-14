// Financial Intelligence Dashboard Logic - dashboard.js (Bklit-UI Minimalist Edition)
document.addEventListener("DOMContentLoaded", () => {
    // Auth Guard
    requireAuth();

    // DOM Elements
    const greetingHeader = document.getElementById("greetingHeader");
    const healthScoreBadge = document.getElementById("healthScoreBadge");
    const currentPeriodLabel = document.getElementById("currentPeriodLabel");
    const sidebarUserName = document.getElementById("sidebarUserName");
    const sidebarUserInitials = document.getElementById("sidebarUserInitials");

    const kpiIncome = document.getElementById("kpiIncome");
    const kpiExpenses = document.getElementById("kpiExpenses");
    const kpiSavings = document.getElementById("kpiSavings");
    const kpiSavingsRate = document.getElementById("kpiSavingsRate");
    const kpiExpensePacing = document.getElementById("kpiExpensePacing");
    const kpiSavingsStatus = document.getElementById("kpiSavingsStatus");

    // Donut & List elements
    const categoryDonutCanvas = document.getElementById("categoryDonutChart");
    const donutTotalText = document.getElementById("donutTotalText");
    const categoryCountBadge = document.getElementById("categoryCountBadge");
    const categoryMiniList = document.getElementById("categoryMiniList");

    // Transaction elements
    const transactionEmptyState = document.getElementById("transactionEmptyState");
    const transactionListContainer = document.getElementById("transactionListContainer");
    const transactionTableBody = document.getElementById("transactionTableBody");
    const txQuickSearch = document.getElementById("txQuickSearch");

    // Health Score dimension elements
    const scoreCashFlowVal = document.getElementById("scoreCashFlowVal");
    const scoreCashFlowBar = document.getElementById("scoreCashFlowBar");
    const scoreSavingsVal = document.getElementById("scoreSavingsVal");
    const scoreSavingsBar = document.getElementById("scoreSavingsBar");
    const scoreBudgetVal = document.getElementById("scoreBudgetVal");
    const scoreBudgetBar = document.getElementById("scoreBudgetBar");
    const scoreStabilityVal = document.getElementById("scoreStabilityVal");
    const scoreStabilityBar = document.getElementById("scoreStabilityBar");

    // Modal elements
    const addTransactionForm = document.getElementById("addTransactionForm");
    const txTypeExpense = document.getElementById("txTypeExpense");
    const txTypeIncome = document.getElementById("txTypeIncome");
    const categoryGroup = document.getElementById("categoryGroup");
    const paymentMethodGroup = document.getElementById("paymentMethodGroup");
    const txDetailLabel = document.getElementById("txDetailLabel");
    const txDetailInput = document.getElementById("txDetail");
    const txDateInput = document.getElementById("txDate");
    const modalAlertBox = document.getElementById("modalAlertBox");

    const modalReceiptGroup = document.getElementById("modalReceiptGroup");
    const txReceipt = document.getElementById("txReceipt");
    const txReceiptLabel = document.getElementById("txReceiptLabel");
    const txReceiptHelp = document.getElementById("txReceiptHelp");
    const txReceiptPath = document.getElementById("txReceiptPath");
    const txRawOCR = document.getElementById("txRawOCR");

    // Chart Instances holder
    const charts = {
        kpiIncome: null,
        kpiExpense: null,
        kpiSavings: null,
        kpiRate: null,
        cashFlow: null,
        categoryDonut: null,
        weeklyVelocity: null
    };

    // Cache transactions for live search
    let rawTransactions = [];
    let currentFlowMode = "all";
    let currentGranularity = "monthly";
    let cashFlowCache = {
        monthly: { labels: [], incomes: [], expenses: [], netFlow: [] },
        daily: { labels: [], incomes: [], expenses: [], netFlow: [] }
    };

    // Set Date & Greeting
    setGreetingAndUser();
    setCurrentPeriodText();

    // Set Default Modal Date to Today
    const todayStr = new Date().toISOString().split('T')[0];
    if (txDateInput) txDateInput.value = todayStr;

    // Load All Dashboard Data
    refreshDashboard();

    // Cashflow Granularity (Monthly vs Daily) Listener
    const cashFlowGranularityBtns = document.querySelectorAll("#cashFlowGranularityGroup .bklit-tab-btn");
    cashFlowGranularityBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            cashFlowGranularityBtns.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            currentGranularity = btn.getAttribute("data-granularity") || "monthly";
            const sub = document.getElementById("cashFlowSubtitle");
            if (sub) {
                sub.textContent = currentGranularity === "monthly"
                    ? "Monthly income, outflow, and net balance overview"
                    : "Current month daily income, outflow, and net accumulation";
            }
            renderCashFlowTrajectoryChart(currentFlowMode, currentGranularity);
        });
    });

    // Cashflow Filter Tabs Listener
    const cashFlowFilterBtns = document.querySelectorAll("#cashFlowFilterGroup .bklit-tab-btn");
    cashFlowFilterBtns.forEach(btn => {
        btn.addEventListener("click", () => {
            cashFlowFilterBtns.forEach(b => b.classList.remove("active"));
            btn.classList.add("active");
            currentFlowMode = btn.getAttribute("data-flow") || "all";
            updateCashFlowChartMode(currentFlowMode);
        });
    });

    // Quick Search Listener
    if (txQuickSearch) {
        txQuickSearch.addEventListener("input", (e) => {
            const query = e.target.value.toLowerCase().trim();
            filterTransactionTable(query);
        });
    }

    // Modal Tx Type Toggle
    if (txTypeExpense && txTypeIncome) {
        txTypeExpense.addEventListener("change", handleTxTypeChange);
        txTypeIncome.addEventListener("change", handleTxTypeChange);
    }

    function handleTxTypeChange() {
        if (txTypeIncome.checked) {
            categoryGroup.classList.add("d-none");
            paymentMethodGroup.classList.add("d-none");
            modalReceiptGroup.classList.add("d-none");
            txDetailLabel.innerText = "Income Source";
            txDetailInput.placeholder = "e.g. Monthly Salary, Freelance, Dividend";
        } else {
            categoryGroup.classList.remove("d-none");
            paymentMethodGroup.classList.remove("d-none");
            modalReceiptGroup.classList.remove("d-none");
            txDetailLabel.innerText = "Merchant / Payee";
            txDetailInput.placeholder = "e.g. Amazon, Starbucks, Uber";
        }
    }

    // OCR Listener inside Modal
    if (txReceipt) {
        txReceipt.addEventListener("change", async () => {
            if (txReceipt.files.length === 0) return;
            
            const file = txReceipt.files[0];
            const formData = new FormData();
            formData.append("file", file);

            txReceiptLabel.innerHTML = '<span class="spinner-border spinner-border-sm me-1 text-primary" role="status"></span>Scanning OCR...';
            txReceiptHelp.className = "small text-primary mt-1";
            txReceiptHelp.textContent = "AI is parsing merchant, amount & category...";

            try {
                const token = getToken();
                const res = await fetch("/expenses/receipt", {
                    method: "POST",
                    headers: { "Authorization": `Bearer ${token}` },
                    body: formData
                });

                if (!res.ok) throw new Error("Receipt parsing failed");
                const data = await res.json();
                
                document.getElementById("txAmount").value = data.amount || "";
                document.getElementById("txCategory").value = data.category_name || "Other";
                txDetailInput.value = data.merchant || "";
                txDateInput.value = data.date || todayStr;
                
                txReceiptPath.value = data.image_path;
                txRawOCR.value = data.raw_ocr_text;

                txReceiptLabel.className = "form-label-fin text-success";
                txReceiptLabel.innerHTML = '<i class="fa-solid fa-circle-check me-1"></i>Receipt Autofilled!';
                txReceiptHelp.className = "small text-success mt-1";
                txReceiptHelp.textContent = "Data extracted from receipt successfully.";
            } catch (err) {
                console.error("Receipt OCR error:", err);
                txReceiptLabel.className = "form-label-fin text-danger";
                txReceiptLabel.textContent = "Receipt scanning failed";
                txReceiptHelp.className = "small text-danger mt-1";
                txReceiptHelp.textContent = "Could not read receipt automatically. Please enter values manually.";
            }
        });
    }

    // Modal Form Submit
    if (addTransactionForm) {
        addTransactionForm.addEventListener("submit", async (e) => {
            e.preventDefault();

            const isIncome = txTypeIncome.checked;
            const amount = parseFloat(document.getElementById("txAmount").value);
            const detail = txDetailInput.value.trim();
            const dateStr = txDateInput.value;
            const category = document.getElementById("txCategory").value;
            const paymentMethod = document.getElementById("txPaymentMethod").value;
            const modalSubmitBtn = document.getElementById("modalSubmitBtn");

            if (isNaN(amount) || amount <= 0) {
                showModalError("Please input a valid amount greater than 0.");
                return;
            }
            if (!detail) {
                showModalError(`Please input a valid ${isIncome ? "income source" : "merchant name"}.`);
                return;
            }
            if (!dateStr) {
                showModalError("Please specify transaction date.");
                return;
            }

            modalSubmitBtn.disabled = true;
            modalSubmitBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2" role="status"></span>Saving...';
            hideModalError();

            let endpoint = "/expenses";
            let payload = {
                category_name: category,
                merchant: detail,
                amount,
                date: dateStr,
                payment_method: paymentMethod
            };

            if (isIncome) {
                endpoint = "/income";
                payload = { source: detail, amount, date: dateStr };
            } else if (txReceiptPath.value) {
                endpoint = "/expenses/receipt/confirm";
                payload = {
                    merchant: detail,
                    amount,
                    date: dateStr,
                    category_name: category,
                    raw_ocr_text: txRawOCR.value,
                    image_path: txReceiptPath.value,
                    payment_method: paymentMethod
                };
            }

            try {
                const response = await apiFetch(endpoint, {
                    method: "POST",
                    body: JSON.stringify(payload)
                });

                if (response.ok) {
                    addTransactionForm.reset();
                    if (txDateInput) txDateInput.value = todayStr;
                    txReceiptPath.value = "";
                    txRawOCR.value = "";
                    handleTxTypeChange();

                    const modalElement = document.getElementById("addTransactionModal");
                    const modalInstance = bootstrap.Modal.getInstance(modalElement);
                    if (modalInstance) modalInstance.hide();

                    refreshDashboard();
                } else {
                    const errData = await response.json();
                    showModalError(errData.detail || "Failed to record transaction.");
                }
            } catch (err) {
                console.error("Save transaction error:", err);
                showModalError("Network error. Please try again.");
            } finally {
                modalSubmitBtn.disabled = false;
                modalSubmitBtn.innerText = "Save";
            }
        });
    }

    // Logout triggers
    const logoutBtnSidebar = document.getElementById("logoutBtnSidebar");
    const logoutBtnMobile = document.getElementById("logoutBtnMobile");
    if (logoutBtnSidebar) logoutBtnSidebar.addEventListener("click", performLogout);
    if (logoutBtnMobile) logoutBtnMobile.addEventListener("click", performLogout);

    function performLogout(e) {
        e.preventDefault();
        removeToken();
        window.location.href = "/static/login.html";
    }

    // Header & Greeting Setup
    async function setGreetingAndUser() {
        const hr = new Date().getHours();
        let greeting = "Good evening";
        if (hr < 12) greeting = "Good morning";
        else if (hr < 17) greeting = "Good afternoon";

        try {
            const [userRes, healthRes] = await Promise.all([
                apiFetch("/auth/me").then(r => r.json()),
                apiFetch("/dashboard/health-score").then(r => r.json())
            ]);

            if (userRes && userRes.name) {
                greetingHeader.innerText = `${greeting}, ${userRes.name}`;
                if (sidebarUserName) sidebarUserName.innerText = userRes.name;
                if (sidebarUserInitials) sidebarUserInitials.innerText = userRes.name.charAt(0).toUpperCase();
            } else {
                greetingHeader.innerText = greeting;
            }

            if (healthRes) {
                const overall = healthRes.overall || 100;
                let badgeClass = "badge-fin-success";
                let pulseClass = "bg-success";
                if (overall < 50) {
                    badgeClass = "badge-fin-danger";
                    pulseClass = "bg-danger";
                } else if (overall < 80) {
                    badgeClass = "badge-fin-warning";
                    pulseClass = "bg-warning";
                }

                healthScoreBadge.className = `badge-fin ${badgeClass}`;
                healthScoreBadge.innerHTML = `<span class="pulsing-dot me-1 ${pulseClass}"></span>Health Score: ${overall.toFixed(0)}%`;

                // Update Health Dimension progress bars
                updateHealthDimensions(healthRes);
            }
        } catch (err) {
            greetingHeader.innerText = greeting;
        }
    }

    function setCurrentPeriodText() {
        const now = new Date();
        const monthName = now.toLocaleString("default", { month: "long" });
        const year = now.getFullYear();
        if (currentPeriodLabel) {
            currentPeriodLabel.innerText = `Financial Intelligence Overview — ${monthName} ${year}`;
        }
    }

    function updateHealthDimensions(health) {
        const cashFlow = health.cash_flow ?? 85;
        const savings = health.savings ?? 75;
        const budget = health.budget_control ?? 90;
        const stability = health.stability ?? 80;

        if (scoreCashFlowVal) scoreCashFlowVal.innerText = `${cashFlow.toFixed(0)}%`;
        if (scoreCashFlowBar) scoreCashFlowBar.style.width = `${Math.min(100, Math.max(0, cashFlow))}%`;

        if (scoreSavingsVal) scoreSavingsVal.innerText = `${savings.toFixed(0)}%`;
        if (scoreSavingsBar) scoreSavingsBar.style.width = `${Math.min(100, Math.max(0, savings))}%`;

        if (scoreBudgetVal) scoreBudgetVal.innerText = `${budget.toFixed(0)}%`;
        if (scoreBudgetBar) scoreBudgetBar.style.width = `${Math.min(100, Math.max(0, budget))}%`;

        if (scoreStabilityVal) scoreStabilityVal.innerText = `${stability.toFixed(0)}%`;
        if (scoreStabilityBar) scoreStabilityBar.style.width = `${Math.min(100, Math.max(0, stability))}%`;
    }

    // Refresh Full Dashboard
    async function refreshDashboard() {
        try {
            await Promise.all([
                loadSummary(),
                loadCategories(),
                loadTransactionsAndCharts()
            ]);
        } catch (err) {
            console.error("Dashboard refresh failed:", err);
        }
    }

    // 1. Summary Metrics
    async function loadSummary() {
        const res = await apiFetch("/dashboard/summary");
        if (res.ok) {
            const data = await res.json();
            kpiIncome.innerText = formatCurrency(data.income);
            kpiExpenses.innerText = formatCurrency(data.expenses);
            kpiSavings.innerText = formatCurrency(data.savings);
            kpiSavingsRate.innerText = `${data.savings_rate.toFixed(1)}%`;

            if (data.savings < 0) {
                kpiSavingsStatus.className = "kpi-badge-delta bg-danger bg-opacity-10 text-danger";
                kpiSavingsStatus.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i> Deficit';
            } else {
                kpiSavingsStatus.className = "kpi-badge-delta bg-success bg-opacity-10 text-success";
                kpiSavingsStatus.innerHTML = '<i class="fa-solid fa-arrow-up"></i> Surplus';
            }

            if (data.income > 0 && (data.expenses / data.income) > 0.8) {
                kpiExpensePacing.className = "kpi-badge-delta bg-warning bg-opacity-10 text-warning";
                kpiExpensePacing.innerText = "Heavy Outflow";
            } else {
                kpiExpensePacing.className = "kpi-badge-delta bg-secondary bg-opacity-10 text-primary";
                kpiExpensePacing.innerText = "Pacing Normal";
            }
        }
    }

    // 2. Category Share Breakdown & Donut Chart
    async function loadCategories() {
        const res = await apiFetch("/dashboard/categories");
        if (!res.ok) return;

        const data = await res.json();
        const categories = data.categories || [];
        const total = categories.reduce((sum, c) => sum + c.amount, 0);

        if (donutTotalText) donutTotalText.innerText = formatCurrency(total);
        if (categoryCountBadge) categoryCountBadge.innerText = `${categories.length} categories`;

        // Render Bklit Donut Chart
        renderCategoryDonutChart(categories);

        // Render Category Mini Breakdown List
        renderCategoryMiniList(categories);
    }

    // 3. Transactions, Cash Flow Trajectory & Sparklines
    async function loadTransactionsAndCharts() {
        const [incRes, expRes] = await Promise.all([
            apiFetch("/income"),
            apiFetch("/expenses")
        ]);

        let incomes = incRes.ok ? await incRes.json() : [];
        let expenses = expRes.ok ? await expRes.json() : [];

        // Unified list
        const unified = [
            ...incomes.map(i => ({ ...i, type: "income" })),
            ...expenses.map(e => ({ ...e, type: "expense" }))
        ];

        unified.sort((a, b) => new Date(b.date) - new Date(a.date));
        rawTransactions = unified;

        // Render Table
        renderTransactionTable(unified);

        // Process data for charts
        processAndRenderAllCharts(incomes, expenses);
    }

    // Process Time Series Data & Render Sparklines + Area Chart + Weekly Chart
    function processAndRenderAllCharts(incomes, expenses) {
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth();
        const daysInMonth = new Date(year, month + 1, 0).getDate();

        // ---------------------------------------------------------
        // 1. MONTHLY AGGREGATION (Default View — Consistent Months)
        // ---------------------------------------------------------
        const monthlyMap = {};
        // Seed last 6 months ending at current month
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
        const monthlyLabels = sortedMonths.map(mKey => {
            const [y, m] = mKey.split("-");
            return `${monthNames[parseInt(m, 10) - 1]} ${y}`;
        });
        const monthlyIncomes = sortedMonths.map(mKey => Math.round(monthlyMap[mKey].inc));
        const monthlyExpenses = sortedMonths.map(mKey => Math.round(monthlyMap[mKey].exp));
        const monthlyNet = sortedMonths.map((_, idx) => monthlyIncomes[idx] - monthlyExpenses[idx]);

        // ---------------------------------------------------------
        // 2. DAILY AGGREGATION (Current Month — Only When Selected)
        // ---------------------------------------------------------
        const dailyMap = {};
        for (let d = 1; d <= daysInMonth; d++) {
            const dateKey = `${year}-${String(month + 1).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
            dailyMap[dateKey] = { inc: 0, exp: 0, day: d };
        }

        incomes.forEach(i => {
            if (dailyMap[i.date]) dailyMap[i.date].inc += Number(i.amount || 0);
        });

        expenses.forEach(e => {
            if (dailyMap[e.date]) dailyMap[e.date].exp += Number(e.amount || 0);
        });

        const sortedDates = Object.keys(dailyMap).sort();
        const dailyLabels = sortedDates.map(d => `${parseInt(d.split('-')[2], 10)}`);

        let cumIncome = 0;
        let cumExpense = 0;
        const cumIncomes = sortedDates.map(d => {
            cumIncome += dailyMap[d].inc;
            return Math.round(cumIncome);
        });
        const cumExpenses = sortedDates.map(d => {
            cumExpense += dailyMap[d].exp;
            return Math.round(cumExpense);
        });
        const dailyNet = cumIncomes.map((inc, idx) => inc - cumExpenses[idx]);

        // Cache both granularities
        cashFlowCache = {
            monthly: {
                labels: monthlyLabels,
                incomes: monthlyIncomes,
                expenses: monthlyExpenses,
                netFlow: monthlyNet
            },
            daily: {
                labels: dailyLabels,
                incomes: cumIncomes,
                expenses: cumExpenses,
                netFlow: dailyNet
            }
        };

        // 1. Render Sparklines using Monthly totals for consistency
        renderIncomeSparkline(monthlyIncomes);
        renderExpenseSparkline(monthlyExpenses);
        renderSavingsSparkline(monthlyNet);
        renderRateSparkline(monthlyIncomes, monthlyExpenses);

        // 2. Render Main Cash Flow Trajectory Area Chart (Monthly by default)
        renderCashFlowTrajectoryChart(currentFlowMode, currentGranularity);

        // 3. Render Weekly Spending Velocity Bar Chart
        renderWeeklyVelocityChart(sortedDates, dailyMap);
    }

    // ==========================================
    // BKLIT-STYLE CHART RENDERERS (Chart.js)
    // ==========================================

    // Color Palette matching Bklit / Shadcn
    const BKLIT_COLORS = [
        '#2563EB', '#0D9488', '#10B981', '#F59E0B', 
        '#EF4444', '#8B5CF6', '#EC4899', '#06B6D4', 
        '#64748B', '#F97316', '#14B8A6'
    ];

    // Minimalist Custom Tooltip Options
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

    // 1. Main Cash Flow Trajectory Chart (Monthly by default, Daily when toggled)
    function renderCashFlowTrajectoryChart(mode = "all", granularity = currentGranularity) {
        const ctx = document.getElementById('cashFlowTrajectoryChart');
        if (!ctx) return;

        if (charts.cashFlow) {
            charts.cashFlow.destroy();
        }

        const series = cashFlowCache[granularity] || cashFlowCache.monthly;
        const isMonthly = granularity === "monthly";
        const chartCtx = ctx.getContext('2d');

        // Income Gradient (Emerald)
        const incomeGrad = chartCtx.createLinearGradient(0, 0, 0, 300);
        incomeGrad.addColorStop(0, 'rgba(16, 185, 129, 0.28)');
        incomeGrad.addColorStop(1, 'rgba(16, 185, 129, 0.00)');

        // Expense Gradient (Rose)
        const expenseGrad = chartCtx.createLinearGradient(0, 0, 0, 300);
        expenseGrad.addColorStop(0, 'rgba(239, 68, 68, 0.24)');
        expenseGrad.addColorStop(1, 'rgba(239, 68, 68, 0.00)');

        // Net Flow Gradient (Royal Blue)
        const netGrad = chartCtx.createLinearGradient(0, 0, 0, 300);
        netGrad.addColorStop(0, 'rgba(37, 99, 235, 0.28)');
        netGrad.addColorStop(1, 'rgba(37, 99, 235, 0.00)');

        let datasets = [];

        if (mode === "all" || mode === "income") {
            datasets.push({
                label: isMonthly ? 'Monthly Income' : 'Cumulative Income',
                data: series.incomes,
                borderColor: '#10B981',
                backgroundColor: incomeGrad,
                fill: true,
                tension: 0.35,
                borderWidth: 2.5,
                pointRadius: isMonthly ? 4 : 0,
                pointBackgroundColor: '#10B981',
                pointHoverRadius: 6,
                pointHoverBackgroundColor: '#10B981',
                pointHoverBorderColor: '#FFFFFF',
                pointHoverBorderWidth: 2
            });
        }

        if (mode === "all" || mode === "expense") {
            datasets.push({
                label: isMonthly ? 'Monthly Outflow' : 'Cumulative Outflow',
                data: series.expenses,
                borderColor: '#EF4444',
                backgroundColor: expenseGrad,
                fill: true,
                tension: 0.35,
                borderWidth: 2.5,
                pointRadius: isMonthly ? 4 : 0,
                pointBackgroundColor: '#EF4444',
                pointHoverRadius: 6,
                pointHoverBackgroundColor: '#EF4444',
                pointHoverBorderColor: '#FFFFFF',
                pointHoverBorderWidth: 2
            });
        }

        if (mode === "net") {
            datasets.push({
                label: isMonthly ? 'Monthly Net Balance' : 'Net Balance Trajectory',
                data: series.netFlow,
                borderColor: '#2563EB',
                backgroundColor: netGrad,
                fill: true,
                tension: 0.35,
                borderWidth: 2.5,
                pointRadius: isMonthly ? 4 : 0,
                pointBackgroundColor: '#2563EB',
                pointHoverRadius: 6,
                pointHoverBackgroundColor: '#2563EB',
                pointHoverBorderColor: '#FFFFFF',
                pointHoverBorderWidth: 2
            });
        }

        charts.cashFlow = new Chart(ctx, {
            type: 'line',
            data: {
                labels: series.labels,
                datasets: datasets
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                interaction: {
                    intersect: false,
                    mode: 'index'
                },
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
                            color: '#64748B',
                            padding: 15
                        }
                    },
                    tooltip: getBklitTooltipOptions()
                },
                scales: {
                    x: {
                        grid: {
                            display: false,
                            drawBorder: false
                        },
                        ticks: {
                            font: { family: 'Inter', size: 11 },
                            color: '#64748B',
                            maxRotation: 0,
                            autoSkip: true,
                            maxTicksLimit: isMonthly ? 12 : 15
                        }
                    },
                    y: {
                        grid: {
                            color: '#F1F5F9',
                            borderDash: [4, 4],
                            drawBorder: false
                        },
                        ticks: {
                            font: { family: 'Inter', size: 10 },
                            color: '#94A3B8',
                            callback: function(val) {
                                if (Math.abs(val) >= 1000) return `₹${(val / 1000).toFixed(0)}k`;
                                return `₹${val}`;
                            }
                        }
                    }
                }
            }
        });
    }

    function updateCashFlowChartMode(mode) {
        renderCashFlowTrajectoryChart(mode, currentGranularity);
    }

    // 2. Category Share Donut Chart
    function renderCategoryDonutChart(categories) {
        if (!categoryDonutCanvas) return;
        if (charts.categoryDonut) charts.categoryDonut.destroy();

        if (categories.length === 0) {
            // Default placeholder circle
            charts.categoryDonut = new Chart(categoryDonutCanvas, {
                type: 'doughnut',
                data: {
                    labels: ['No Data'],
                    datasets: [{
                        data: [1],
                        backgroundColor: ['#E2E8F0'],
                        borderWidth: 0
                    }]
                },
                options: {
                    cutout: '76%',
                    responsive: true,
                    maintainAspectRatio: false,
                    plugins: { legend: { display: false }, tooltip: { enabled: false } }
                }
            });
            return;
        }

        const labels = categories.map(c => c.category_name);
        const data = categories.map(c => c.amount);

        charts.categoryDonut = new Chart(categoryDonutCanvas, {
            type: 'doughnut',
            data: {
                labels: labels,
                datasets: [{
                    data: data,
                    backgroundColor: BKLIT_COLORS.slice(0, categories.length),
                    borderWidth: 2,
                    borderColor: '#FFFFFF',
                    hoverOffset: 4
                }]
            },
            options: {
                cutout: '74%',
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: { display: false },
                    tooltip: getBklitTooltipOptions()
                }
            }
        });
    }

    // Render Category Mini List
    function renderCategoryMiniList(categories) {
        if (!categoryMiniList) return;
        if (categories.length === 0) {
            categoryMiniList.innerHTML = '<div class="text-center text-muted small py-2">No category data logged yet</div>';
            return;
        }

        categoryMiniList.innerHTML = '';
        categories.slice(0, 5).forEach((cat, idx) => {
            const color = BKLIT_COLORS[idx % BKLIT_COLORS.length];
            const item = document.createElement('div');
            item.className = 'category-breakdown-item';
            item.innerHTML = `
                <div class="d-flex align-items-center gap-2">
                    <span class="cat-indicator-dot" style="background-color: ${color};"></span>
                    <span class="small fw-semibold text-truncate" style="max-width: 110px;">${escapeHtml(cat.category_name)}</span>
                </div>
                <div class="d-flex align-items-center gap-2">
                    <span class="small text-muted" style="font-size: 0.75rem;">${cat.percentage.toFixed(0)}%</span>
                    <span class="small fw-bold" style="font-size: 0.8rem;">${formatCurrency(cat.amount)}</span>
                </div>
            `;
            categoryMiniList.appendChild(item);
        });
    }

    // 3. Weekly Spending Velocity Bar Chart
    function renderWeeklyVelocityChart(sortedDates, dailyMap) {
        const ctx = document.getElementById('weeklyVelocityChart');
        if (!ctx) return;
        if (charts.weeklyVelocity) charts.weeklyVelocity.destroy();

        // Bucket into 4-5 weeks
        const weeks = ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5'];
        const weeklyExpenses = [0, 0, 0, 0, 0];

        sortedDates.forEach(d => {
            const day = dailyMap[d].day;
            const weekIdx = Math.min(4, Math.floor((day - 1) / 7));
            weeklyExpenses[weekIdx] += dailyMap[d].exp;
        });

        // Compute average benchmark
        const totalExp = weeklyExpenses.reduce((a, b) => a + b, 0);
        const avgWeekly = totalExp > 0 ? (totalExp / 4) : 10000;

        charts.weeklyVelocity = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['W1 (1-7)', 'W2 (8-14)', 'W3 (15-21)', 'W4 (22-28)', 'W5 (29+)'],
                datasets: [
                    {
                        label: 'Weekly Outflow',
                        data: weeklyExpenses,
                        backgroundColor: '#0F172A',
                        borderRadius: 6,
                        borderSkipped: false,
                        barPercentage: 0.55
                    },
                    {
                        type: 'line',
                        label: 'Average Weekly Target',
                        data: [avgWeekly, avgWeekly, avgWeekly, avgWeekly, avgWeekly],
                        borderColor: '#94A3B8',
                        borderDash: [5, 5],
                        borderWidth: 1.5,
                        pointRadius: 0,
                        fill: false
                    }
                ]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: {
                    legend: {
                        position: 'top',
                        align: 'end',
                        labels: {
                            boxWidth: 8,
                            boxHeight: 8,
                            usePointStyle: true,
                            font: { family: 'Inter', size: 11 },
                            color: '#64748B'
                        }
                    },
                    tooltip: getBklitTooltipOptions()
                },
                scales: {
                    x: {
                        grid: { display: false },
                        ticks: { font: { family: 'Inter', size: 10 }, color: '#94A3B8' }
                    },
                    y: {
                        grid: { color: '#F1F5F9', borderDash: [4, 4] },
                        ticks: {
                            font: { family: 'Inter', size: 10 },
                            color: '#94A3B8',
                            callback: v => `₹${(v / 1000).toFixed(0)}k`
                        }
                    }
                }
            }
        });
    }

    // 4. Sparkline Micro-Charts for KPI Cards
    function renderIncomeSparkline(dataPoints) {
        const ctx = document.getElementById('kpiIncomeChart');
        if (!ctx) return;
        if (charts.kpiIncome) charts.kpiIncome.destroy();

        charts.kpiIncome = new Chart(ctx, {
            type: 'line',
            data: {
                labels: dataPoints.map((_, i) => i),
                datasets: [{
                    data: dataPoints.length ? dataPoints : [0, 5, 2, 8, 4, 10],
                    borderColor: '#10B981',
                    backgroundColor: 'rgba(16, 185, 129, 0.12)',
                    fill: true,
                    tension: 0.4,
                    borderWidth: 1.8,
                    pointRadius: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false }, tooltip: { enabled: false } },
                scales: { x: { display: false }, y: { display: false } }
            }
        });
    }

    function renderExpenseSparkline(dataPoints) {
        const ctx = document.getElementById('kpiExpenseChart');
        if (!ctx) return;
        if (charts.kpiExpense) charts.kpiExpense.destroy();

        charts.kpiExpense = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: dataPoints.map((_, i) => i),
                datasets: [{
                    data: dataPoints.length ? dataPoints : [2, 4, 1, 6, 3, 7],
                    backgroundColor: 'rgba(239, 68, 68, 0.4)',
                    hoverBackgroundColor: '#EF4444',
                    borderRadius: 3,
                    borderSkipped: false
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false }, tooltip: { enabled: false } },
                scales: { x: { display: false }, y: { display: false } }
            }
        });
    }

    function renderSavingsSparkline(netPoints) {
        const ctx = document.getElementById('kpiSavingsChart');
        if (!ctx) return;
        if (charts.kpiSavings) charts.kpiSavings.destroy();

        charts.kpiSavings = new Chart(ctx, {
            type: 'line',
            data: {
                labels: netPoints.map((_, i) => i),
                datasets: [{
                    data: netPoints.length ? netPoints : [0, 3, 4, 2, 7, 9],
                    borderColor: '#2563EB',
                    backgroundColor: 'rgba(37, 99, 235, 0.12)',
                    fill: true,
                    tension: 0.4,
                    borderWidth: 1.8,
                    pointRadius: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false }, tooltip: { enabled: false } },
                scales: { x: { display: false }, y: { display: false } }
            }
        });
    }

    function renderRateSparkline(cumIncomes, cumExpenses) {
        const ctx = document.getElementById('kpiRateChart');
        if (!ctx) return;
        if (charts.kpiRate) charts.kpiRate.destroy();

        const rates = cumIncomes.map((inc, idx) => {
            const exp = cumExpenses[idx] || 0;
            return inc > 0 ? Math.max(0, ((inc - exp) / inc) * 100) : 0;
        });

        charts.kpiRate = new Chart(ctx, {
            type: 'line',
            data: {
                labels: rates.map((_, i) => i),
                datasets: [{
                    data: rates.length ? rates : [20, 25, 30, 28, 35],
                    borderColor: '#0EA5E9',
                    backgroundColor: 'rgba(14, 165, 233, 0.12)',
                    fill: true,
                    tension: 0.4,
                    borderWidth: 1.8,
                    pointRadius: 0
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                plugins: { legend: { display: false }, tooltip: { enabled: false } },
                scales: { x: { display: false }, y: { display: false } }
            }
        });
    }

    // ==========================================
    // RECENT TRANSACTIONS TABLE RENDERING
    // ==========================================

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

    function renderTransactionTable(txList) {
        if (!transactionTableBody) return;

        if (txList.length === 0) {
            if (transactionEmptyState) transactionEmptyState.classList.remove("d-none");
            if (transactionListContainer) transactionListContainer.classList.add("d-none");
            return;
        }

        if (transactionEmptyState) transactionEmptyState.classList.add("d-none");
        if (transactionListContainer) transactionListContainer.classList.remove("d-none");

        transactionTableBody.innerHTML = "";
        txList.slice(0, 10).forEach(tx => {
            const isIncome = tx.type === "income";
            const dateObj = new Date(tx.date);
            const formattedDate = dateObj.toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short"
            });

            const detailName = isIncome ? (tx.source || "Income Source") : (tx.merchant || "Expense Merchant");
            const catName = isIncome ? "Income" : (tx.category_name || "Other");
            const iconConfig = CATEGORY_ICONS[catName] || CATEGORY_ICONS['Other'];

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
                            <div class="fw-semibold text-dark text-truncate" style="letter-spacing: -0.01em;">${escapeHtml(detailName)}</div>
                            <div class="small text-muted" style="font-size: 0.725rem;">${isIncome ? 'Direct Inflow' : 'Verified Merchant'}</div>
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
                        ${amountPrefix}${formatCurrency(tx.amount)}
                    </span>
                </td>
            `;
            transactionTableBody.appendChild(row);
        });
    }

    function filterTransactionTable(query) {
        if (!query) {
            renderTransactionTable(rawTransactions);
            return;
        }
        const filtered = rawTransactions.filter(tx => {
            const detail = (tx.source || tx.merchant || "").toLowerCase();
            const cat = (tx.category_name || "").toLowerCase();
            return detail.includes(query) || cat.includes(query);
        });
        renderTransactionTable(filtered);
    }

    // Helper Formatters
    function formatCurrency(val) {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 0
        }).format(val || 0);
    }

    function showModalError(msg) {
        if (modalAlertBox) {
            modalAlertBox.innerText = msg;
            modalAlertBox.classList.remove("d-none");
        }
    }

    function hideModalError() {
        if (modalAlertBox) {
            modalAlertBox.classList.add("d-none");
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
