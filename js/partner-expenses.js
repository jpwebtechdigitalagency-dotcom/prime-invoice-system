
// ==========================================
// PRIME INVOICE SYSTEM
// PARTNER EXPENSE MANAGEMENT
// UPI ONLY - NEW BUSINESS EXPENSES
// ==========================================


// ==========================================
// GLOBAL DATA
// ==========================================

let expensePartners = [];
let expenseAccounts = [];
let allPartnerExpenses = [];


// ==========================================
// TOAST HELPER
// ==========================================

function showExpenseToast(message, type = "info") {

    if (typeof window.showToast === "function") {

        window.showToast(message, type);

    } else {

        console.log("Expense Message:", message);

    }

}


// ==========================================
// INITIALIZE PAGE
// ==========================================

document.addEventListener("DOMContentLoaded", async function () {

    try {

        const hasAccess = await window.pageAccessPromise;

        if (!hasAccess) return;

        await loadExpensePartners();
        await loadExpenseAccounts();

        if (document.getElementById("expenseForm")) {

            initializeExpenseForm();

        } else if (document.getElementById("expenseTableBody")) {

            initializeExpenseHistory();

        }

    } catch (error) {

        console.error("Expense Initialization Error:", error);

        showExpenseToast(
            "Unable to initialize Expense Management.",
            "error"
        );

    }

});


// ==========================================
// LOAD PARTNERS
// ==========================================

async function loadExpensePartners() {

    const { data, error } = await supabaseClient
        .from("partners")
        .select("*")
        .eq("is_active", true)
        .order("id");

    if (error) throw error;

    expensePartners = data || [];

    const paidBySelect = document.getElementById("expensePaidBy");
    const partnerFilter = document.getElementById("expensePartnerFilter");

    if (paidBySelect) {

        paidBySelect.innerHTML =
            '<option value="">Select Partner</option>';

        expensePartners.forEach(partner => {

            paidBySelect.innerHTML += `
                <option value="${partner.id}">
                    ${escapeExpenseHTML(partner.full_name)}
                </option>
            `;

        });

    }

    if (partnerFilter) {

        partnerFilter.innerHTML =
            '<option value="">All Partners</option>';

        expensePartners.forEach(partner => {

            partnerFilter.innerHTML += `
                <option value="${partner.id}">
                    ${escapeExpenseHTML(partner.full_name)}
                </option>
            `;

        });

    }

}


// ==========================================
// LOAD ALL ACTIVE ACCOUNTS
// HISTORY PRESERVATION
// ==========================================

async function loadExpenseAccounts() {

    const { data, error } = await supabaseClient
        .from("partner_accounts")
        .select("*")
        .eq("is_active", true)
        .order("id");

    if (error) throw error;

    // Keep all active accounts for historical records.
    expenseAccounts = data || [];

}


// ==========================================
// GET UPI ACCOUNTS
// ==========================================

function getExpenseUpiAccounts() {

    return expenseAccounts.filter(account =>

        String(account.account_type || "")
            .toLowerCase()
            .includes("upi")

    );

}


// ==========================================
// INITIALIZE EXPENSE FORM
// ==========================================

function initializeExpenseForm() {

    const form = document.getElementById("expenseForm");

    const dateInput = document.getElementById("expenseDate");

    const paidBy = document.getElementById("expensePaidBy");

    const paymentSource = document.getElementById("expensePaymentSource");

    const accountGroup = document.getElementById("expenseAccountGroup");

    const reimbursementGroup = document.getElementById("reimbursementGroup");

    const accountSelect = document.getElementById("expenseAccount");


    if (dateInput && !dateInput.value) {

        dateInput.value = new Date().toISOString().split("T")[0];

    }


    if (paidBy) {

        paidBy.addEventListener("change", updateExpenseAccounts);

    }


    if (paymentSource) {

        paymentSource.addEventListener("change", function () {

            const source = this.value;

            if (source === "Business") {

                accountGroup.classList.remove("d-none");

                reimbursementGroup.classList.add("d-none");

                if (accountSelect) {

                    accountSelect.required = true;

                }

                const reimbursementStatus =
                    document.getElementById("reimbursementStatus");

                if (reimbursementStatus) {

                    reimbursementStatus.required = false;

                }

                updateExpenseAccounts();

            } else if (source === "Personal") {

                accountGroup.classList.add("d-none");

                reimbursementGroup.classList.remove("d-none");

                if (accountSelect) {

                    accountSelect.required = false;
                    accountSelect.value = "";

                }

                const reimbursementStatus =
                    document.getElementById("reimbursementStatus");

                if (reimbursementStatus) {

                    reimbursementStatus.required = true;

                }

            } else {

                accountGroup.classList.add("d-none");

                reimbursementGroup.classList.add("d-none");

                if (accountSelect) {

                    accountSelect.required = false;
                    accountSelect.value = "";

                }

            }

        });

    }


    form.addEventListener("submit", savePartnerExpense);

}


// ==========================================
// UPDATE ACCOUNTS BASED ON PARTNER
// UPI ONLY
// ==========================================

function updateExpenseAccounts() {

    const partnerId =
        document.getElementById("expensePaidBy").value;

    const accountSelect =
        document.getElementById("expenseAccount");

    if (!accountSelect) return;

    accountSelect.innerHTML =
        '<option value="">Select UPI Account</option>';


    const filteredAccounts = getExpenseUpiAccounts().filter(account =>

        String(account.partner_id) === String(partnerId)

    );


    if (!filteredAccounts.length) {

        accountSelect.innerHTML =
            '<option value="">No UPI Account Available</option>';

        return;

    }


    filteredAccounts.forEach(account => {

        accountSelect.innerHTML += `
            <option value="${account.id}">
                ${escapeExpenseHTML(account.account_name)} (UPI)
            </option>
        `;

    });

}


// ==========================================
// SAVE EXPENSE
// ==========================================

async function savePartnerExpense(event) {

    event.preventDefault();

    const saveButton = document.getElementById("saveExpenseBtn");

    const expenseDate =
        document.getElementById("expenseDate").value;

    const category =
        document.getElementById("expenseCategory").value;

    const amount =
        Number(document.getElementById("expenseAmount").value);

    const paidBy =
        document.getElementById("expensePaidBy").value;

    const paymentSource =
        document.getElementById("expensePaymentSource").value;

    const accountId =
        document.getElementById("expenseAccount").value;

    const reimbursementStatus =
        document.getElementById("reimbursementStatus").value;

    const notes =
        document.getElementById("expenseNotes").value.trim();


    // Basic Validation

    if (
        !expenseDate ||
        !category ||
        !Number.isFinite(amount) ||
        amount <= 0 ||
        !paidBy ||
        !paymentSource
    ) {

        showExpenseToast(
            "Please fill all required fields correctly.",
            "warning"
        );

        return;

    }


    if (!["Personal", "Business"].includes(paymentSource)) {

        showExpenseToast(
            "Please select a valid Payment Source.",
            "warning"
        );

        return;

    }


    // Validate Partner

    const selectedPartner = expensePartners.find(partner =>

        String(partner.id) === String(paidBy)

    );

    if (!selectedPartner) {

        showExpenseToast(
            "Invalid Partner selected.",
            "warning"
        );

        return;

    }


    // Business Account Validation

    if (paymentSource === "Business" && !accountId) {

        showExpenseToast(
            "Please select UPI Account.",
            "warning"
        );

        return;

    }


    // Personal Reimbursement Validation

    if (
        paymentSource === "Personal" &&
        !["pending", "paid"].includes(reimbursementStatus)
    ) {

        showExpenseToast(
            "Please select Reimbursement Status.",
            "warning"
        );

        return;

    }


    // Validate Selected UPI Account Belongs To Partner

    if (paymentSource === "Business") {

        const selectedAccount = getExpenseUpiAccounts().find(account =>

            String(account.id) === String(accountId) &&
            String(account.partner_id) === String(paidBy)

        );

        if (!selectedAccount) {

            showExpenseToast(
                "Please select a valid UPI Account for this Partner.",
                "warning"
            );

            return;

        }

    }


    // Reimbursement Amount

    const reimbursedAmount =

        paymentSource === "Personal" &&
        reimbursementStatus === "paid"

            ? amount

            : 0;


    // Expense Data

    const expenseData = {

        expense_date: expenseDate,

        expense_category: category,

        amount: amount,

        paid_by_partner_id: Number(paidBy),

        payment_source: paymentSource,

        account_id: paymentSource === "Business"
            ? Number(accountId)
            : null,

        reimbursed_amount: reimbursedAmount,

        notes: notes || null

    };


    try {

        if (saveButton) {

            saveButton.disabled = true;
            saveButton.textContent = "Saving...";

        }


        const { error } = await supabaseClient
            .from("partner_expenses")
            .insert([expenseData]);


        if (error) throw error;


        // Store Success Toast Before Redirect

        sessionStorage.setItem(
            "appToastMessage",
            "Expense Saved Successfully!"
        );

        sessionStorage.setItem(
            "appToastType",
            "success"
        );


        window.location.href = "partner-expenses.html";


    } catch (error) {

        console.error("Save Expense Error:", error);

        showExpenseToast(
            "Error Saving Expense: " + error.message,
            "error"
        );

        if (saveButton) {

            saveButton.disabled = false;
            saveButton.textContent = "Save Expense";

        }

    }

}


// ==========================================
// INITIALIZE EXPENSE HISTORY
// ==========================================

function initializeExpenseHistory() {

    document.getElementById("expenseSearch")
        ?.addEventListener("input", filterExpenseHistory);

    document.getElementById("expensePartnerFilter")
        ?.addEventListener("change", filterExpenseHistory);

    document.getElementById("expenseCategoryFilter")
        ?.addEventListener("change", filterExpenseHistory);

    document.getElementById("expenseDateFilter")
        ?.addEventListener("change", filterExpenseHistory);

    document.getElementById("resetExpenseFilter")
        ?.addEventListener("click", resetExpenseFilters);


    loadExpenseHistory();

}


// ==========================================
// LOAD EXPENSE HISTORY
// ==========================================

async function loadExpenseHistory() {

    const tableBody = document.getElementById("expenseTableBody");

    if (!tableBody) return;

    tableBody.innerHTML = `
        <tr>
            <td colspan="9" class="text-center">
                Loading Expenses...
            </td>
        </tr>
    `;


    try {

        const { data, error } = await supabaseClient
            .from("partner_expenses")
            .select("*")
            .order("expense_date", { ascending: false })
            .order("id", { ascending: false });


        if (error) throw error;

        allPartnerExpenses = data || [];

        filterExpenseHistory();


    } catch (error) {

        console.error("Load Expense Error:", error);

        tableBody.innerHTML = `
            <tr>
                <td colspan="9" class="text-center text-danger">
                    Unable to Load Expenses.
                </td>
            </tr>
        `;

        showExpenseToast(
            "Unable to Load Expenses.",
            "error"
        );

    }

}


// ==========================================
// FILTER EXPENSE HISTORY
// ==========================================

function filterExpenseHistory() {

    const search = document.getElementById("expenseSearch")
        ?.value.toLowerCase().trim() || "";

    const partnerId =
        document.getElementById("expensePartnerFilter")?.value || "";

    const category =
        document.getElementById("expenseCategoryFilter")?.value || "";

    const date =
        document.getElementById("expenseDateFilter")?.value || "";


    const filtered = allPartnerExpenses.filter(expense => {

        const partner = expensePartners.find(partner =>

            String(partner.id) === String(expense.paid_by_partner_id)

        );

        const account = expenseAccounts.find(account =>

            String(account.id) === String(expense.account_id)

        );


        const searchText = [

            expense.expense_category,
            expense.notes,
            partner?.full_name,
            account?.account_name,
            expense.payment_source

        ].join(" ").toLowerCase();


        return (

            (!search || searchText.includes(search)) &&

            (!partnerId ||
                String(expense.paid_by_partner_id) === String(partnerId)) &&

            (!category ||
                expense.expense_category === category) &&

            (!date ||
                expense.expense_date === date)

        );

    });


    renderExpenseHistory(filtered);

}


// ==========================================
// RENDER EXPENSE HISTORY
// ==========================================

function renderExpenseHistory(expenses) {

    const tableBody = document.getElementById("expenseTableBody");

    if (!tableBody) return;


    if (!expenses.length) {

        tableBody.innerHTML = `
            <tr>
                <td colspan="9" class="text-center">
                    No Expenses Found.
                </td>
            </tr>
        `;

        return;

    }


    tableBody.innerHTML = expenses.map((expense, index) => {

        const partner = expensePartners.find(partner =>

            String(partner.id) === String(expense.paid_by_partner_id)

        );

        const account = expenseAccounts.find(account =>

            String(account.id) === String(expense.account_id)

        );


        const isPersonal = expense.payment_source === "Personal";


        let paymentSource = isPersonal
            ? "Personal Pocket"
            : "Partner Account";


        if (!isPersonal && account) {

            paymentSource += ` - ${escapeExpenseHTML(account.account_name)}`;

        }


        let reimbursement = "N/A";


        if (isPersonal) {

            const reimbursed =
                Number(expense.reimbursed_amount || 0);

            const pending = Math.max(

                0,

                Number(expense.amount) - reimbursed

            );


            if (pending <= 0) {

                reimbursement =
                    '<span class="badge bg-success">Paid</span>';

            } else if (reimbursed > 0) {

                reimbursement = `
                    <span class="badge bg-warning text-dark">
                        Partial: ${formatExpenseCurrency(reimbursed)}
                    </span>
                    <br>
                    <small>
                        Pending: ${formatExpenseCurrency(pending)}
                    </small>
                `;

            } else {

                reimbursement =
                    '<span class="badge bg-danger">Pending</span>';

            }

        }


        return `

            <tr>

                <td>${index + 1}</td>

                <td>
                    ${formatExpenseDate(expense.expense_date)}
                </td>

                <td>
                    ${escapeExpenseHTML(expense.expense_category)}
                </td>

                <td>
                    ${escapeExpenseHTML(partner?.full_name || "Unknown")}
                </td>

                <td>${paymentSource}</td>

                <td>
                    ${formatExpenseCurrency(expense.amount)}
                </td>

                <td>${reimbursement}</td>

                <td>
                    ${escapeExpenseHTML(expense.notes || "-")}
                </td>

                <td>
                    <button
                        type="button"
                        class="btn btn-sm btn-danger"
                        onclick="deletePartnerExpense(${Number(expense.id)})">
                        Delete
                    </button>
                </td>

            </tr>

        `;

    }).join("");

}


// ==========================================
// DELETE EXPENSE
// ==========================================

async function deletePartnerExpense(id) {

    if (typeof window.showConfirm !== "function") {

        showExpenseToast(
            "Confirmation system is not available. Please reload the page.",
            "error"
        );

        return;

    }


    const confirmed = await window.showConfirm(
        "Are you sure you want to delete this expense?",
        "Delete Expense",
        "Delete"
    );

    if (!confirmed) return;


    try {

        const { error } = await supabaseClient
            .from("partner_expenses")
            .delete()
            .eq("id", id);


        if (error) throw error;


        showExpenseToast(
            "Expense Deleted Successfully!",
            "success"
        );

        await loadExpenseHistory();


    } catch (error) {

        console.error("Delete Expense Error:", error);

        showExpenseToast(
            "Unable to Delete Expense: " + error.message,
            "error"
        );

    }

}


// ==========================================
// RESET FILTERS
// ==========================================

function resetExpenseFilters() {

    document.getElementById("expenseSearch").value = "";

    document.getElementById("expensePartnerFilter").value = "";

    document.getElementById("expenseCategoryFilter").value = "";

    document.getElementById("expenseDateFilter").value = "";


    filterExpenseHistory();

}


// ==========================================
// HELPER FUNCTIONS
// ==========================================

function formatExpenseCurrency(amount) {

    return Number(amount || 0).toLocaleString("en-IN", {

        style: "currency",

        currency: "INR",

        minimumFractionDigits: 2

    });

}


function formatExpenseDate(date) {

    if (!date) return "-";

    const parts = date.split("-");

    return `${parts[2]}-${parts[1]}-${parts[0]}`;

}


function escapeExpenseHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, function (char) {

        return {

            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"

        }[char];

    });

}


// ==========================================
// END PARTNER EXPENSE MODULE
// ==========================================
