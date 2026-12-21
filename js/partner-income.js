
// ==========================================
// PRIME INVOICE SYSTEM
// PARTNER INCOME MANAGEMENT
// ==========================================


// ==========================================
// SECTION 1: GLOBAL DATA
// ==========================================

let incomePartners = [];
let incomeAccounts = [];
let incomeRecords = [];


// ==========================================
// SECTION 2: TOAST HELPER
// ==========================================

function showIncomeToast(message, type = "info") {

    if (typeof window.showToast === "function") {

        window.showToast(message, type);

    } else {

        console.log("Income Message:", message);

    }

}


// ==========================================
// SECTION 3: INITIALIZE PAGE
// ==========================================

document.addEventListener("DOMContentLoaded", async function () {

    try {

        const hasAccess = await window.pageAccessPromise;

        if (!hasAccess) {
            return;
        }

        await loadIncomePartners();
        await loadIncomeAccounts();

        // Add Income Page

        if (document.getElementById("incomeForm")) {

            initializeIncomeForm();

        }

        // Income History Page

        if (document.getElementById("incomeTableBody")) {

            initializeIncomeHistory();

            await loadIncomeHistory();

        }

    } catch (error) {

        console.error("Partner Income Initialization Error:", error);

        showIncomeToast(
            "Unable to initialize Income Management.",
            "error"
        );

    }

});


// ==========================================
// SECTION 4: LOAD PARTNERS
// ==========================================

async function loadIncomePartners() {

    const { data, error } = await supabaseClient
        .from("partners")
        .select("id, full_name")
        .eq("is_active", true)
        .order("id", { ascending: true });

    if (error) {
        throw error;
    }

    incomePartners = data || [];

    // Received By Dropdown

    const receivedBy = document.getElementById("incomeReceivedBy");

    if (receivedBy) {

        receivedBy.replaceChildren();

        const defaultOption = document.createElement("option");

        defaultOption.value = "";
        defaultOption.textContent = "Select Partner";

        receivedBy.appendChild(defaultOption);

        incomePartners.forEach(function (partner) {

            const option = document.createElement("option");

            option.value = partner.id;
            option.textContent = partner.full_name;

            receivedBy.appendChild(option);

        });

    }

    // History Filter Dropdown

    const partnerFilter = document.getElementById("incomePartnerFilter");

    if (partnerFilter) {

        partnerFilter.replaceChildren();

        const defaultOption = document.createElement("option");

        defaultOption.value = "";
        defaultOption.textContent = "All Partners";

        partnerFilter.appendChild(defaultOption);

        incomePartners.forEach(function (partner) {

            const option = document.createElement("option");

            option.value = partner.id;
            option.textContent = partner.full_name;

            partnerFilter.appendChild(option);

        });

    }

    console.log("Income Partners Loaded:", incomePartners.length);

}


// ==========================================
// SECTION 5: LOAD ALL PARTNER ACCOUNTS
// ==========================================

async function loadIncomeAccounts() {

    const { data, error } = await supabaseClient
        .from("partner_accounts")
        .select("id, partner_id, account_name, account_type, is_active")
        .order("id", { ascending: true });

    if (error) {
        throw error;
    }

    // Keep all accounts for displaying old Income History.
    // New Income form will use only active UPI accounts.

    incomeAccounts = data || [];

    console.log("Partner Accounts Loaded:", incomeAccounts.length);

    console.log(
        "Active UPI Accounts:",
        incomeAccounts.filter(function (account) {

            return account.is_active === true &&
                   String(account.account_type || "")
                       .toLowerCase()
                       .includes("upi");

        }).length
    );

}


// ==========================================
// SECTION 6: INITIALIZE INCOME FORM
// ==========================================

function initializeIncomeForm() {

    const form = document.getElementById("incomeForm");

    const receivedBy = document.getElementById("incomeReceivedBy");

    const accountSelect = document.getElementById("incomeAccount");

    const cancelBtn = document.getElementById("cancelIncomeBtn");

    const dateInput = document.getElementById("incomeDate");

    // Set Today's Date

    if (dateInput && !dateInput.value) {

        const today = new Date();

        const localDate =
            today.getFullYear() + "-" +
            String(today.getMonth() + 1).padStart(2, "0") + "-" +
            String(today.getDate()).padStart(2, "0");

        dateInput.value = localDate;

    }

    // Initial Account Dropdown

    if (accountSelect) {

        accountSelect.replaceChildren();

        const defaultOption = document.createElement("option");

        defaultOption.value = "";
        defaultOption.textContent = "Select Partner First";

        accountSelect.appendChild(defaultOption);

    }

    // Load UPI Accounts According to Selected Partner

    if (receivedBy && accountSelect) {

        receivedBy.addEventListener("change", function () {

            loadAccountsByPartner(receivedBy.value);

        });

    }

    // Save Income

    if (form) {

        form.addEventListener("submit", savePartnerIncome);

    }

    // Cancel Button

    if (cancelBtn) {

        cancelBtn.addEventListener("click", function () {

            window.location.href = "partner-income.html";

        });

    }

}


// ==========================================
// SECTION 7: LOAD UPI ACCOUNTS BY PARTNER
// ==========================================

function loadAccountsByPartner(partnerId) {

    const accountSelect = document.getElementById("incomeAccount");

    if (!accountSelect) {
        return;
    }

    accountSelect.replaceChildren();

    const defaultOption = document.createElement("option");

    defaultOption.value = "";
    defaultOption.textContent = "Select Personal UPI Account";

    accountSelect.appendChild(defaultOption);

    if (!partnerId) {

        defaultOption.textContent = "Select Partner First";

        return;

    }

    const selectedPartner = incomePartners.find(function (partner) {

        return Number(partner.id) === Number(partnerId);

    });

    if (!selectedPartner) {
        return;
    }

    // Only selected partner's active UPI accounts

    const filteredAccounts = incomeAccounts.filter(function (account) {

        return Number(account.partner_id) === Number(partnerId) &&
               account.is_active === true &&
               String(account.account_type || "")
                   .toLowerCase()
                   .includes("upi");

    });

    if (filteredAccounts.length === 0) {

        const option = document.createElement("option");

        option.value = "";
        option.textContent = "No Personal UPI Account Available";

        option.disabled = true;

        accountSelect.appendChild(option);

        return;

    }

    filteredAccounts.forEach(function (account) {

        const option = document.createElement("option");

        option.value = account.id;

        option.textContent =
            selectedPartner.full_name + " Personal UPI Account";

        accountSelect.appendChild(option);

    });

    console.log(
        "UPI Accounts Loaded For:",
        selectedPartner.full_name,
        filteredAccounts
    );

}


// ==========================================
// SECTION 8: SAVE PARTNER INCOME
// ==========================================

async function savePartnerIncome(event) {

    event.preventDefault();

    const form = document.getElementById("incomeForm");

    const saveBtn = document.getElementById("saveIncomeBtn");

    const incomeDate = document.getElementById("incomeDate").value;

    const amount = Number(
        document.getElementById("incomeAmount").value
    );

    const receivedBy = document.getElementById("incomeReceivedBy").value;

    const accountId = document.getElementById("incomeAccount").value;

    const notes = document.getElementById("incomeNotes").value.trim();

    // Validation

    if (
        !incomeDate ||
        !receivedBy ||
        !accountId ||
        !Number.isFinite(amount) ||
        amount <= 0
    ) {

        showIncomeToast(
            "Please enter all required Income Details.",
            "warning"
        );

        return;

    }

    // Verify Selected Account Belongs To Selected Partner

    const selectedAccount = incomeAccounts.find(function (account) {

        return Number(account.id) === Number(accountId) &&
               Number(account.partner_id) === Number(receivedBy) &&
               account.is_active === true &&
               String(account.account_type || "")
                   .toLowerCase()
                   .includes("upi");

    });

    if (!selectedAccount) {

        showIncomeToast(
            "Please select a valid active Personal UPI Account belonging to this partner.",
            "warning"
        );

        return;

    }

    try {

        saveBtn.disabled = true;
        saveBtn.textContent = "Saving...";

        const { error } = await supabaseClient
            .from("partner_income_entries")
            .insert({

                income_date: incomeDate,

                amount: amount,

                received_by: Number(receivedBy),

                account_id: Number(accountId),

                notes: notes || null

            });

        if (error) {
            throw error;
        }

        // Store Success Toast Before Redirect

        sessionStorage.setItem(
            "appToastMessage",
            "Income Saved Successfully!"
        );

        sessionStorage.setItem(
            "appToastType",
            "success"
        );

        form.reset();

        window.location.href = "partner-income.html";

    } catch (error) {

        console.error("Save Income Error:", error);

        showIncomeToast(
            "Unable to Save Income: " + error.message,
            "error"
        );

    } finally {

        saveBtn.disabled = false;
        saveBtn.textContent = "Save Income";

    }

}


// ==========================================
// SECTION 9: INITIALIZE INCOME HISTORY
// ==========================================

function initializeIncomeHistory() {

    const searchInput = document.getElementById("incomeSearch");

    const partnerFilter = document.getElementById("incomePartnerFilter");

    const dateFilter = document.getElementById("incomeDateFilter");

    const resetBtn = document.getElementById("resetIncomeFilter");

    if (searchInput) {

        searchInput.addEventListener("input", filterIncomeHistory);

    }

    if (partnerFilter) {

        partnerFilter.addEventListener("change", filterIncomeHistory);

    }

    if (dateFilter) {

        dateFilter.addEventListener("change", filterIncomeHistory);

    }

    if (resetBtn) {

        resetBtn.addEventListener("click", function () {

            if (searchInput) searchInput.value = "";

            if (partnerFilter) partnerFilter.value = "";

            if (dateFilter) dateFilter.value = "";

            filterIncomeHistory();

        });

    }

}


// ==========================================
// SECTION 10: LOAD INCOME HISTORY
// ==========================================

async function loadIncomeHistory() {

    const tableBody = document.getElementById("incomeTableBody");

    if (!tableBody) {
        return;
    }

    tableBody.innerHTML = `
        <tr>
            <td colspan="7" class="text-center">
                Loading Income Records...
            </td>
        </tr>
    `;

    try {

        const { data, error } = await supabaseClient
            .from("partner_income_entries")
            .select("*")
            .order("income_date", { ascending: false })
            .order("id", { ascending: false });

        if (error) {
            throw error;
        }

        incomeRecords = data || [];

        filterIncomeHistory();

        console.log("Income History Loaded:", incomeRecords.length);

    } catch (error) {

        console.error("Load Income History Error:", error);

        tableBody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center text-danger">
                    Unable to Load Income Records.
                </td>
            </tr>
        `;

        showIncomeToast(
            "Unable to Load Income Records.",
            "error"
        );

    }

}


// ==========================================
// SECTION 11: FILTER INCOME HISTORY
// ==========================================

function filterIncomeHistory() {

    const searchValue =
        (document.getElementById("incomeSearch")?.value || "")
        .trim()
        .toLowerCase();

    const partnerValue =
        document.getElementById("incomePartnerFilter")?.value || "";

    const dateValue =
        document.getElementById("incomeDateFilter")?.value || "";

    const filteredRecords = incomeRecords.filter(function (record) {

        const partner = incomePartners.find(function (item) {

            return Number(item.id) === Number(record.received_by);

        });

        const account = incomeAccounts.find(function (item) {

            return Number(item.id) === Number(record.account_id);

        });

        const partnerName = partner ? partner.full_name : "";

        const accountName = account ? account.account_name : "";

        const accountType = account ? account.account_type : "";

        const notes = record.notes || "";

        const searchableText = (

            partnerName + " " +
            accountName + " " +
            accountType + " " +
            notes + " " +
            record.amount

        ).toLowerCase();

        const matchesSearch = searchableText.includes(searchValue);

        const matchesPartner =
            !partnerValue ||
            Number(record.received_by) === Number(partnerValue);

        const matchesDate =
            !dateValue ||
            record.income_date === dateValue;

        return matchesSearch && matchesPartner && matchesDate;

    });

    displayIncomeHistory(filteredRecords);

}


// ==========================================
// SECTION 12: DISPLAY INCOME HISTORY
// ==========================================

function displayIncomeHistory(records) {

    const tableBody = document.getElementById("incomeTableBody");

    if (!tableBody) {
        return;
    }

    tableBody.replaceChildren();

    if (!records || records.length === 0) {

        const row = document.createElement("tr");

        const cell = document.createElement("td");

        cell.colSpan = 7;

        cell.className = "text-center";

        cell.textContent = "No Income Records Found.";

        row.appendChild(cell);

        tableBody.appendChild(row);

        return;

    }

    records.forEach(function (record, index) {

        const partner = incomePartners.find(function (item) {

            return Number(item.id) === Number(record.received_by);

        });

        const account = incomeAccounts.find(function (item) {

            return Number(item.id) === Number(record.account_id);

        });

        const row = document.createElement("tr");

        const partnerName = partner
            ? partner.full_name
            : "Unknown Partner";

        const accountName = account
            ? account.account_name + " (" + account.account_type + ")"
            : "Unknown Account";

        const values = [

            index + 1,

            formatIncomeDate(record.income_date),

            partnerName,

            accountName,

            formatIncomeAmount(record.amount),

            record.notes || "-"

        ];

        values.forEach(function (value, cellIndex) {

            const cell = document.createElement("td");

            cell.textContent = value;

            if (cellIndex === 4) {

                cell.className = "text-success fw-bold";

            }

            row.appendChild(cell);

        });

        // Delete Action

        const actionCell = document.createElement("td");

        const deleteBtn = document.createElement("button");

        deleteBtn.type = "button";

        deleteBtn.className = "btn btn-sm btn-danger";

        deleteBtn.textContent = "Delete";

        deleteBtn.addEventListener("click", function () {

            deletePartnerIncome(record.id);

        });

        actionCell.appendChild(deleteBtn);

        row.appendChild(actionCell);

        tableBody.appendChild(row);

    });

}


// ==========================================
// SECTION 13: DELETE INCOME
// ==========================================

async function deletePartnerIncome(incomeId) {

    if (typeof window.showConfirm !== "function") {

        showIncomeToast(
            "Confirmation system is not available. Please reload the page.",
            "error"
        );

        return;

    }

    const confirmed = await window.showConfirm(
        "Are you sure you want to delete this Income Record?",
        "Delete Income",
        "Delete"
    );

    if (!confirmed) {
        return;
    }

    try {

        const { error } = await supabaseClient
            .from("partner_income_entries")
            .delete()
            .eq("id", incomeId);

        if (error) {
            throw error;
        }

        showIncomeToast(
            "Income Record Deleted Successfully!",
            "success"
        );

        await loadIncomeHistory();

    } catch (error) {

        console.error("Delete Income Error:", error);

        showIncomeToast(
            "Unable to Delete Income: " + error.message,
            "error"
        );

    }

}


// ==========================================
// SECTION 14: FORMAT DATE
// ==========================================

function formatIncomeDate(date) {

    if (!date) {
        return "-";
    }

    const parts = date.split("-");

    if (parts.length !== 3) {
        return date;
    }

    return parts[2] + "-" + parts[1] + "-" + parts[0];

}


// ==========================================
// SECTION 15: FORMAT AMOUNT
// ==========================================

function formatIncomeAmount(amount) {

    return "₹" + Number(amount || 0).toLocaleString("en-IN", {

        minimumFractionDigits: 2,

        maximumFractionDigits: 2

    });

}


// ==========================================
// END PARTNER INCOME MODULE
// ==========================================
