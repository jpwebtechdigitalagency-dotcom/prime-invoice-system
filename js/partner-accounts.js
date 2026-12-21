
// ==========================================
// PRIME INVOICE SYSTEM
// PARTNER ACCOUNT TRANSACTION HISTORY
// ==========================================


// ==========================================
// SECTION 1: GLOBAL DATA
// ==========================================

let accountPartners = [];
let partnerAccounts = [];
let accountTransactions = [];


// ==========================================
// SECTION 2: INITIALIZE PAGE
// ==========================================

document.addEventListener("DOMContentLoaded", async function () {

    try {

        const hasAccess = await window.pageAccessPromise;

        if (!hasAccess) return;

        await loadAccountPartners();
        await loadPartnerAccounts();
        await loadAccountTransactions();

        initializeAccountFilters();

        // Initially show selection message
        filterAccountTransactions();

        console.log("Partner Account Transaction History Loaded.");

    } catch (error) {

        console.error("Partner Accounts Initialization Error:", error);

        showAccountError("Unable to Load Account Transaction History.");

    }

});


// ==========================================
// SECTION 3: LOAD PARTNERS
// ==========================================

async function loadAccountPartners() {

    const { data, error } = await supabaseClient
        .from("partners")
        .select("id, full_name")
        .eq("is_active", true)
        .order("id", { ascending: true });

    if (error) throw error;

    accountPartners = data || [];

}


// ==========================================
// SECTION 4: LOAD PARTNER ACCOUNTS
// ==========================================

async function loadPartnerAccounts() {

    const { data, error } = await supabaseClient
        .from("partner_accounts")
        .select("*")
        .order("id", { ascending: true });

    if (error) throw error;

    // Keep all accounts so old transaction history remains visible
    partnerAccounts = data || [];

}


// ==========================================
// SECTION 5: LOAD TRANSACTIONS
// ==========================================

async function loadAccountTransactions() {

    const { data, error } = await supabaseClient
        .from("partner_account_transactions")
        .select("*")
        .order("transaction_date", { ascending: true })
        .order("created_at", { ascending: true })
        .order("id", { ascending: true });

    if (error) throw error;

    accountTransactions = data || [];

}


// ==========================================
// SECTION 6: INITIALIZE FILTERS
// ==========================================

function initializeAccountFilters() {

    const partnerFilter =
        document.getElementById("partnerAccountFilter");

    const accountFilter =
        document.getElementById("transactionAccountFilter");

    const searchInput =
        document.getElementById("accountTransactionSearch");

    const dateFilter =
        document.getElementById("transactionDateFilter");

    const resetBtn =
        document.getElementById("resetTransactionFilter");


    // Partner Selection

    if (partnerFilter) {

        partnerFilter.replaceChildren();

        addSelectOption(
            partnerFilter,
            "",
            "Select Partner"
        );

        accountPartners.forEach(function (partner) {

            addSelectOption(
                partnerFilter,
                partner.id,
                partner.full_name
            );

        });

        partnerFilter.addEventListener("change", function () {

            updateAccountFilter();

            filterAccountTransactions();

        });

    }


    // Account Filter

    if (accountFilter) {

        accountFilter.replaceChildren();

        addSelectOption(
            accountFilter,
            "",
            "All Accounts"
        );

        accountFilter.addEventListener(
            "change",
            filterAccountTransactions
        );

    }


    // Search

    if (searchInput) {

        searchInput.addEventListener(
            "input",
            filterAccountTransactions
        );

    }


    // Date

    if (dateFilter) {

        dateFilter.addEventListener(
            "change",
            filterAccountTransactions
        );

    }


    // Reset

    if (resetBtn) {

        resetBtn.addEventListener("click", function () {

            if (searchInput) searchInput.value = "";

            if (accountFilter) accountFilter.value = "";

            if (dateFilter) dateFilter.value = "";

            filterAccountTransactions();

        });

    }

}


// ==========================================
// SECTION 7: UPDATE ACCOUNT FILTER
// ==========================================

function updateAccountFilter() {

    const partnerId =
        document.getElementById("partnerAccountFilter")?.value || "";

    const accountFilter =
        document.getElementById("transactionAccountFilter");

    if (!accountFilter) return;

    accountFilter.replaceChildren();

    addSelectOption(
        accountFilter,
        "",
        "All Accounts"
    );

    if (!partnerId) return;

    const filteredAccounts = partnerAccounts.filter(function (account) {

        return Number(account.partner_id) === Number(partnerId);

    });

    filteredAccounts.forEach(function (account) {

        addSelectOption(
            accountFilter,
            account.id,
            account.account_name
        );

    });

}


// ==========================================
// SECTION 8: SELECT OPTION HELPER
// ==========================================

function addSelectOption(select, value, label) {

    const option = document.createElement("option");

    option.value = value;
    option.textContent = label;

    select.appendChild(option);

}


// ==========================================
// SECTION 9: GET PARTNER
// ==========================================

function getAccountPartner(partnerId) {

    return accountPartners.find(function (partner) {

        return Number(partner.id) === Number(partnerId);

    });

}


// ==========================================
// SECTION 10: GET ACCOUNT
// ==========================================

function getPartnerAccount(accountId) {

    return partnerAccounts.find(function (account) {

        return Number(account.id) === Number(accountId);

    });

}


// ==========================================
// SECTION 11: TRANSACTION DIRECTION
// ==========================================

function getTransactionDirection(transactionType) {

    const type = String(transactionType || "").toLowerCase();

    if (type.includes("debit")) return "debit";

    if (type.includes("credit")) return "credit";

    return "unknown";

}


// ==========================================
// SECTION 12: FILTER TRANSACTION HISTORY
// ==========================================

function filterAccountTransactions() {

    const tableBody =
        document.getElementById("partnerTransactionsBody");

    const partnerId =
        document.getElementById("partnerAccountFilter")?.value || "";

    // Do not show transactions until a partner is selected

    if (!partnerId) {

        displayAccountTransactions([], "Please Select a Partner to View Account Transaction History.");

        return;

    }

    const searchValue = (
        document.getElementById("accountTransactionSearch")?.value || ""
    ).trim().toLowerCase();

    const accountValue =
        document.getElementById("transactionAccountFilter")?.value || "";

    const dateValue =
        document.getElementById("transactionDateFilter")?.value || "";


    const filteredTransactions = accountTransactions.filter(
        function (transaction) {

            // Only selected partner's transactions
            if (Number(transaction.partner_id) !== Number(partnerId)) {
                return false;
            }

            const account = getPartnerAccount(transaction.account_id);

            const partner = getAccountPartner(transaction.partner_id);

            const accountName = account
                ? account.account_name
                : "Unknown Account";

            const partnerName = partner
                ? partner.full_name
                : "";

            const searchableText = (

                partnerName + " " +
                accountName + " " +
                transaction.transaction_type + " " +
                transaction.reference_type + " " +
                transaction.notes + " " +
                transaction.amount

            ).toLowerCase();

            const matchesSearch =
                searchableText.includes(searchValue);

            const matchesAccount =
                !accountValue ||
                Number(transaction.account_id) === Number(accountValue);

            const matchesDate =
                !dateValue ||
                transaction.transaction_date === dateValue;

            return matchesSearch &&
                matchesAccount &&
                matchesDate;

        }
    );

    displayAccountTransactions(filteredTransactions);

}


// ==========================================
// SECTION 13: DISPLAY TRANSACTION HISTORY
// ==========================================

function displayAccountTransactions(transactions, emptyMessage = "No Transactions Found.") {

    const tableBody =
        document.getElementById("partnerTransactionsBody");

    if (!tableBody) return;

    tableBody.replaceChildren();

    if (!transactions || transactions.length === 0) {

        const row = document.createElement("tr");

        const cell = document.createElement("td");

        cell.colSpan = 9;
        cell.className = "text-center py-4";
        cell.textContent = emptyMessage;

        row.appendChild(cell);

        tableBody.appendChild(row);

        return;

    }


    // Calculate Running Balance for each account

    const runningBalances = {};

    const chronologicalTransactions = [...accountTransactions].sort(
        function (a, b) {

            const dateCompare =
                String(a.transaction_date).localeCompare(
                    String(b.transaction_date)
                );

            if (dateCompare !== 0) return dateCompare;

            const createdCompare =
                String(a.created_at || "").localeCompare(
                    String(b.created_at || "")
                );

            if (createdCompare !== 0) return createdCompare;

            return Number(a.id) - Number(b.id);

        }
    );


    chronologicalTransactions.forEach(function (transaction) {

        const accountId = Number(transaction.account_id);

        if (runningBalances[accountId] === undefined) {
            runningBalances[accountId] = 0;
        }

        const amount = Number(transaction.amount || 0);

        const direction = getTransactionDirection(
            transaction.transaction_type
        );

        if (direction === "credit") {

            runningBalances[accountId] += amount;

        } else if (direction === "debit") {

            runningBalances[accountId] -= amount;

        }

        transaction.calculated_balance =
            runningBalances[accountId];

    });


    // Latest Transactions First

    const latestTransactions = [...transactions].sort(
        function (a, b) {

            const dateCompare =
                String(b.transaction_date).localeCompare(
                    String(a.transaction_date)
                );

            if (dateCompare !== 0) return dateCompare;

            const createdCompare =
                String(b.created_at || "").localeCompare(
                    String(a.created_at || "")
                );

            if (createdCompare !== 0) return createdCompare;

            return Number(b.id) - Number(a.id);

        }
    );


    latestTransactions.forEach(function (transaction, index) {

        const account = getPartnerAccount(transaction.account_id);

        const partner = getAccountPartner(transaction.partner_id);

        const direction = getTransactionDirection(
            transaction.transaction_type
        );

        const amount = Number(transaction.amount || 0);

        const credit = direction === "credit" ? amount : 0;

        const debit = direction === "debit" ? amount : 0;

        const partnerName = partner
            ? partner.full_name
            : "Unknown Partner";

        const accountName = account
            ? account.account_name
            : "Unknown Account";

        const description =
            transaction.notes ||
            transaction.reference_type ||
            "-";

        const balance = Number(
            transaction.calculated_balance || 0
        );

        const row = document.createElement("tr");

        const values = [

            index + 1,

            formatAccountDate(transaction.transaction_date),

            partnerName,

            accountName,

            transaction.transaction_type || "-",

            description,

            formatAccountAmount(credit),

            formatAccountAmount(debit),

            formatAccountAmount(balance)

        ];

        values.forEach(function (value, cellIndex) {

            const cell = document.createElement("td");

            cell.textContent = value;

            if (cellIndex === 6 && credit > 0) {
                cell.className = "text-success fw-bold";
            }

            if (cellIndex === 7 && debit > 0) {
                cell.className = "text-danger fw-bold";
            }

            if (cellIndex === 8) {

                cell.className = balance < 0
                    ? "text-danger fw-bold"
                    : "fw-bold";

            }

            row.appendChild(cell);

        });

        tableBody.appendChild(row);

    });

}


// ==========================================
// SECTION 14: FORMAT DATE
// ==========================================

function formatAccountDate(date) {

    if (!date) return "-";

    const parts = String(date).split("-");

    if (parts.length !== 3) return date;

    return parts[2] + "-" + parts[1] + "-" + parts[0];

}


// ==========================================
// SECTION 15: FORMAT CURRENCY
// ==========================================

function formatAccountAmount(amount) {

    return "₹" + Number(amount || 0).toLocaleString("en-IN", {

        minimumFractionDigits: 2,

        maximumFractionDigits: 2

    });

}


// ==========================================
// SECTION 16: ERROR DISPLAY
// ==========================================

function showAccountError(message) {

    const tableBody =
        document.getElementById("partnerTransactionsBody");

    if (tableBody) {

        tableBody.replaceChildren();

        const row = document.createElement("tr");

        const cell = document.createElement("td");

        cell.colSpan = 9;
        cell.className = "text-center text-danger";
        cell.textContent = message;

        row.appendChild(cell);

        tableBody.appendChild(row);

    }

}


// ==========================================
// END PARTNER ACCOUNT TRANSACTION HISTORY
// ==========================================
