// Transactions ledger actions - transactions.js
document.addEventListener("DOMContentLoaded", () => {
    requireAuth();

    // Elements
    const filterType = document.getElementById("filterType");
    const filterCategory = document.getElementById("filterCategory");
    const filterStartDate = document.getElementById("filterStartDate");
    const filterEndDate = document.getElementById("filterEndDate");
    const ledgerTableBody = document.getElementById("ledgerTableBody");

    // Listeners
    filterType.addEventListener("change", () => {
        // Disable/enable category dropdown depending on type selection
        if (filterType.value === "income") {
            filterCategory.disabled = true;
            filterCategory.value = "";
        } else {
            filterCategory.disabled = false;
        }
        loadLedger();
    });
    
    filterCategory.addEventListener("change", loadLedger);
    filterStartDate.addEventListener("change", loadLedger);
    filterEndDate.addEventListener("change", loadLedger);

    // Initial Load
    loadLedger();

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

    async function loadLedger() {
        const type = filterType.value;
        const category = filterCategory.value;
        const start = filterStartDate.value;
        const end = filterEndDate.value;

        // Visual loading state
        ledgerTableBody.innerHTML = `
            <tr>
                <td colspan="5" class="text-center py-5 text-muted">
                    <span class="spinner-border spinner-border-sm me-2" role="status"></span>Loading transactions...
                </td>
            </tr>
        `;

        try {
            let incomes = [];
            let expenses = [];

            // Helper to build queries
            let queryParams = [];
            if (start) queryParams.push(`start_date=${start}`);
            if (end) queryParams.push(`end_date=${end}`);
            
            const queryStr = queryParams.length > 0 ? `?${queryParams.join("&")}` : "";

            // Query only what is selected
            if (type === "all" || type === "income") {
                const incRes = await apiFetch(`/income${queryStr}`);
                if (incRes.ok) incomes = await incRes.json();
            }

            if (type === "all" || type === "expense") {
                let expQuery = `/expenses${queryStr}`;
                if (category) {
                    queryParams.push(`category=${category}`);
                    expQuery = `/expenses?${queryParams.join("&")}`;
                }
                const expRes = await apiFetch(expQuery);
                if (expRes.ok) expenses = await expRes.json();
            }

            // Map and Merge lists
            const unified = [
                ...incomes.map(i => ({ ...i, type: "income" })),
                ...expenses.map(e => ({ ...e, type: "expense" }))
            ];

            // Sort by Date descending
            unified.sort((a, b) => new Date(b.date) - new Date(a.date));

            if (unified.length === 0) {
                ledgerTableBody.innerHTML = `
                    <tr>
                        <td colspan="6" class="text-center py-5 text-muted">
                            <i class="fa-solid fa-folder-open d-block fs-3 mb-2 opacity-50"></i>No transaction history matching these filters was found.
                        </td>
                    </tr>
                `;
                return;
            }

            // Render Rows
            ledgerTableBody.innerHTML = "";
            unified.forEach(tx => {
                const dateObj = new Date(tx.date);
                const formattedDate = dateObj.toLocaleDateString("en-IN", {
                    day: "2-digit",
                    month: "short",
                    year: "numeric"
                });

                const isIncome = tx.type === "income";
                const amountClass = isIncome ? "text-success fw-bold" : "fw-bold text-dark";
                const amountPrefix = isIncome ? "+" : "";
                
                const detailName = isIncome ? (tx.source || "Income Source") : (tx.merchant || "Expense Merchant");
                const categoryTag = isIncome ? '<span class="badge-fin badge-fin-info">Income</span>' : `<span class="badge-fin badge-fin-warning">${escapeHtml(tx.category_name)}</span>`;
                const sourceTag = isIncome ? "Bank Transfer" : (tx.payment_method || "UPI");

                const row = document.createElement("tr");
                row.innerHTML = `
                    <td class="text-muted ps-4">${formattedDate}</td>
                    <td class="fw-semibold">${escapeHtml(detailName)}</td>
                    <td>${categoryTag}</td>
                    <td class="text-muted">${sourceTag}</td>
                    <td class="text-end ${amountClass}">${amountPrefix}${formatCurrency(tx.amount)}</td>
                    <td class="text-center pe-4">
                        <div class="btn-group btn-group-sm">
                            <button class="btn btn-outline-primary btn-sm py-1 px-2 btn-edit" title="Edit">
                                <i class="fa-solid fa-pen-to-square"></i>
                            </button>
                            <button class="btn btn-outline-danger btn-sm py-1 px-2 btn-delete" title="Delete">
                                <i class="fa-solid fa-trash"></i>
                            </button>
                        </div>
                    </td>
                `;

                // Wire up actions
                const editBtn = row.querySelector(".btn-edit");
                const deleteBtn = row.querySelector(".btn-delete");

                editBtn.addEventListener("click", () => openEditModal(tx));
                deleteBtn.addEventListener("click", () => openDeleteModal(tx));

                ledgerTableBody.appendChild(row);
            });

        } catch (err) {
            console.error("Ledger query failure:", err);
            ledgerTableBody.innerHTML = `
                <tr>
                    <td colspan="6" class="text-center py-5 text-danger">
                        <i class="fa-solid fa-circle-exclamation d-block fs-3 mb-2"></i>Failed to fetch transaction data. Check network status.
                    </td>
                </tr>
            `;
        }
    }

    // Modal references
    const editModalEl = document.getElementById("editTxModal");
    const editModal = editModalEl ? new bootstrap.Modal(editModalEl) : null;
    const editTxForm = document.getElementById("editTxForm");
    const editTxId = document.getElementById("editTxId");
    const editTxType = document.getElementById("editTxType");
    const editTxTypeBadge = document.getElementById("editTxTypeBadge");
    const editTxAmount = document.getElementById("editTxAmount");
    const editTxDetail = document.getElementById("editTxDetail");
    const editTxDetailLabel = document.getElementById("editTxDetailLabel");
    const editTxDate = document.getElementById("editTxDate");
    const editTxCategory = document.getElementById("editTxCategory");
    const editCategoryGroup = document.getElementById("editCategoryGroup");
    const editTxMethod = document.getElementById("editTxMethod");
    const editPaymentMethodGroup = document.getElementById("editPaymentMethodGroup");
    const editModalAlert = document.getElementById("editModalAlert");
    const editSaveBtn = document.getElementById("editSaveBtn");

    const deleteModalEl = document.getElementById("deleteTxModal");
    const deleteModal = deleteModalEl ? new bootstrap.Modal(deleteModalEl) : null;
    const deleteTxId = document.getElementById("deleteTxId");
    const deleteTxType = document.getElementById("deleteTxType");
    const deleteTxSummary = document.getElementById("deleteTxSummary");
    const confirmDeleteBtn = document.getElementById("confirmDeleteBtn");

    function openEditModal(tx) {
        if (!editModal) return;
        editModalAlert.classList.add("d-none");
        editTxId.value = tx.id;
        editTxType.value = tx.type;
        editTxAmount.value = tx.amount;
        editTxDate.value = typeof tx.date === "string" ? tx.date.split("T")[0] : tx.date;

        if (tx.type === "income") {
            editTxTypeBadge.className = "badge bg-info-subtle text-info border border-info border-opacity-25";
            editTxTypeBadge.textContent = "Income Record";
            editTxDetailLabel.textContent = "Source";
            editTxDetail.value = tx.source || "";
            editCategoryGroup.classList.add("d-none");
            editPaymentMethodGroup.classList.add("d-none");
        } else {
            editTxTypeBadge.className = "badge bg-warning-subtle text-warning border border-warning border-opacity-25";
            editTxTypeBadge.textContent = "Expense Record";
            editTxDetailLabel.textContent = "Merchant / Payee";
            editTxDetail.value = tx.merchant || "";
            editCategoryGroup.classList.remove("d-none");
            editPaymentMethodGroup.classList.remove("d-none");
            if (tx.category_name) editTxCategory.value = tx.category_name;
            if (tx.payment_method) editTxMethod.value = tx.payment_method;
        }

        editModal.show();
    }

    if (editTxForm) {
        editTxForm.addEventListener("submit", async (e) => {
            e.preventDefault();
            const id = editTxId.value;
            const type = editTxType.value;
            const amount = parseFloat(editTxAmount.value);
            const detail = editTxDetail.value.trim();
            const dateVal = editTxDate.value;

            if (isNaN(amount) || amount <= 0) {
                editModalAlert.textContent = "Please enter a valid amount greater than 0.";
                editModalAlert.classList.remove("d-none");
                return;
            }
            if (!detail) {
                editModalAlert.textContent = "Please specify a merchant/source.";
                editModalAlert.classList.remove("d-none");
                return;
            }

            editSaveBtn.disabled = true;
            editSaveBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Saving...';

            try {
                let url = type === "income" ? `/income/${id}` : `/expenses/${id}`;
                let payload = type === "income" ? {
                    source: detail,
                    amount: amount,
                    date: dateVal
                } : {
                    merchant: detail,
                    amount: amount,
                    date: dateVal,
                    category_name: editTxCategory.value,
                    payment_method: editTxMethod.value
                };

                const res = await apiFetch(url, {
                    method: "PUT",
                    body: JSON.stringify(payload)
                });

                if (!res.ok) {
                    const errData = await res.json().catch(() => ({}));
                    throw new Error(errData.detail || "Failed to update transaction");
                }

                editModal.hide();
                loadLedger();
            } catch (err) {
                console.error("Update transaction error:", err);
                editModalAlert.textContent = err.message || "Failed to save changes.";
                editModalAlert.classList.remove("d-none");
            } finally {
                editSaveBtn.disabled = false;
                editSaveBtn.textContent = "Save Changes";
            }
        });
    }

    function openDeleteModal(tx) {
        if (!deleteModal) return;
        deleteTxId.value = tx.id;
        deleteTxType.value = tx.type;
        const name = tx.type === "income" ? (tx.source || "Income") : (tx.merchant || "Expense");
        deleteTxSummary.textContent = `Are you sure you want to delete ${tx.type.toUpperCase()}: "${name}" for ${formatCurrency(tx.amount)}?`;
        deleteModal.show();
    }

    if (confirmDeleteBtn) {
        confirmDeleteBtn.addEventListener("click", async () => {
            const id = deleteTxId.value;
            const type = deleteTxType.value;
            confirmDeleteBtn.disabled = true;
            confirmDeleteBtn.innerHTML = '<span class="spinner-border spinner-border-sm me-2"></span>Deleting...';

            try {
                const url = type === "income" ? `/income/${id}` : `/expenses/${id}`;
                const res = await apiFetch(url, {
                    method: "DELETE"
                });

                if (!res.ok) {
                    const errData = await res.json().catch(() => ({}));
                    throw new Error(errData.detail || "Failed to delete transaction");
                }

                deleteModal.hide();
                loadLedger();
            } catch (err) {
                console.error("Delete transaction error:", err);
                alert(err.message || "Failed to delete record.");
            } finally {
                confirmDeleteBtn.disabled = false;
                confirmDeleteBtn.textContent = "Delete";
            }
        });
    }

    function formatCurrency(val) {
        return new Intl.NumberFormat('en-IN', {
            style: 'currency',
            currency: 'INR',
            maximumFractionDigits: 0
        }).format(val);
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
