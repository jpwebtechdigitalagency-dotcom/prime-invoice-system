
// ==========================================
// PRIME INVOICE SYSTEM
// PARTNER ACCOUNTS MANAGEMENT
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

        if (!hasAccess) {
            return;
        }

        await loadAccountPartners();
        await loadPartnerAccounts();
        await loadAccountTransactions();

        initializeAccountFilters();
        displayPartnerAccounts();
        filterAccountTransactions();

        console.log("Partner Accounts Module Loaded Successfully.");

    } catch (error) {

        console.error("Partner Accounts Initialization Error:", error);

        showAccountError("Unable to Load Partner Accounts.");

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

    if (error) {
        throw error;
    }

    accountPartners = data || [];

}


// ==========================================
// SECTION 4: LOAD PARTNER ACCOUNTS
// ==========================================

async function loadPartnerAccounts() {

    const { data, error } = await supabaseClient
        .from("partner_accounts")
        .select("*")
        .eq("is_active", true)
        .order("id", { ascending: true });

    if (error) {
        throw error;
    }

    partnerAccounts = data || [];

}


// ==========================================
// SECTION 5: LOAD ACCOUNT TRANSACTIONS
// ==========================================

async function loadAccountTransactions() {

    const { data, error } = await supabaseClient
        .from("partner_account_transactions")
        .select("*")
        .order("transaction_date", { ascending: true })
        .order("created_at", { ascending: true })
        .order("id", { ascending: true });

    if (error) {
        throw error;
    }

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


    // Partner Filter

    if (partnerFilter) {

        partnerFilter.replaceChildren();

        addSelectOption(
            partnerFilter,
            "",
            "All Partners"
        );

        accountPartners.forEach(function (partner) {

            addSelectOption(
                partnerFilter,
                partner.id,
                partner.full_name
            );

        });

        partnerFilter.addEventListener("change", function () {

            displayPartnerAccounts();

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

        partnerAccounts.forEach(function (account) {

            const partner = getAccountPartner(account.partner_id);

            const partnerName = partner
                ? partner.full_name
                : "Unknown Partner";

            addSelectOption(
                accountFilter,
                account.id,
                partnerName + " - " + account.account_name
            );

        });

        accountFilter.addEventListener(
            "change",
            filterAccountTransactions
        );

    }


    // Search Filter

    if (searchInput) {

        searchInput.addEventListener(
            "input",
            filterAccountTransactions
        );

    }


    // Date Filter

    if (dateFilter) {

        dateFilter.addEventListener(
            "change",
            filterAccountTransactions
        );

    }


    // Reset Filters

    if (resetBtn) {

        resetBtn.addEventListener("click", function () {

            if (searchInput) {
                searchInput.value = "";
            }

            if (accountFilter) {
                accountFilter.value = "";
            }

            if (dateFilter) {
                dateFilter.value = "";
            }

            filterAccountTransactions();

        });

    }

}


// ==========================================
// SECTION 7: SELECT OPTION HELPER
// ==========================================

function addSelectOption(select, value, label) {

    const option = document.createElement("option");

    option.value = value;
    option.textContent = label;

    select.appendChild(option);

}


// ==========================================
// SECTION 8: GET PARTNER
// ==========================================

function getAccountPartner(partnerId) {

    return accountPartners.find(function (partner) {

        return Number(partner.id) === Number(partnerId);

    });

}


// ==========================================
// SECTION 9: GET ACCOUNT
// ==========================================

function getPartnerAccount(accountId) {

    return partnerAccounts.find(function (account) {

        return Number(account.id) === Number(accountId);

    });

}


// ==========================================
// SECTION 10: TRANSACTION DIRECTION
// ==========================================

function getTransactionDirection(transactionType) {

    const type = String(transactionType || "").toLowerCase();

    if (type.includes("debit")) {
        return "debit";
    }

    if (type.includes("credit")) {
        return "credit";
    }

    return "unknown";

}


// ==========================================
// SECTION 11: CALCULATE ACCOUNT BALANCE
// ==========================================

function calculateAccountBalance(accountId) {

    let balance = 0;

    accountTransactions.forEach(function (transaction) {

        if (Number(transaction.account_id) !== Number(accountId)) {
            return;
        }

        const amount = Number(transaction.amount || 0);

        const direction = getTransactionDirection(
            transaction.transaction_type
        );

        if (direction === "credit") {

            balance += amount;

        } else if (direction === "debit") {

            balance -= amount;

        }

    });

    return balance;

}


// ==========================================
// SECTION 12: DISPLAY PARTNER ACCOUNT CARDS
// ==========================================

function displayPartnerAccounts() {

    const container =
        document.getElementById("partnerAccountsContainer");

    if (!container) {
        return;
    }

    container.replaceChildren();

    const partnerFilter =
        document.getElementById("partnerAccountFilter")?.value || "";

    const filteredAccounts = partnerAccounts.filter(function (account) {

        return !partnerFilter ||
            Number(account.partner_id) === Number(partnerFilter);

    });

    if (filteredAccounts.length === 0) {

        container.innerHTML = `
            <div class="col-12">
                <div class="alert alert-info text-center">
                    No Partner Accounts Found.
                </div>
            </div>
        `;

        return;
    }


    filteredAccounts.forEach(function (account) {

        const partner = getAccountPartner(account.partner_id);

        const partnerName = partner
            ? partner.full_name
            : "Unknown Partner";

        const balance = calculateAccountBalance(account.id);

        const accountName = escapeAccountHTML(
            account.account_name || "Account"
        );

        const accountType = escapeAccountHTML(
            account.account_type || "-"
        );

        const accountHolder = escapeAccountHTML(
            account.account_holder || "-"
        );

        const businessName = escapeAccountHTML(
            account.business_name || "-"
        );

        const credit = calculateAccountTotal(account.id, "credit");

        const debit = calculateAccountTotal(account.id, "debit");

        const balanceClass = balance < 0
            ? "text-danger"
            : "text-success";

        const card = document.createElement("div");

        card.className = "col-md-4 mb-4";

        card.innerHTML = `

            <div class="dash-card h-100">

                <div class="dash-card-head">

                    <h3>${accountName}</h3>

                    <small>${escapeAccountHTML(partnerName)}</small>

                </div>

                <div class="dash-card-body height-auto">

                    <p class="mb-1 text-muted">
                        Account Type
                    </p>

                    <h6>${accountType}</h6>

                    <p class="mb-1 text-muted">
                        Account Holder
                    </p>

                    <h6>${accountHolder}</h6>

                    <p class="mb-1 text-muted">
                        Business
                    </p>

                    <h6>${businessName}</h6>

                    <hr>

                    <p class="mb-1 text-muted">
                        Available Balance
                    </p>

                    <h3 class="${balanceClass}">
                        ${formatAccountAmount(balance)}
                    </h3>

                    <div class="row mt-3">

                        <div class="col-6">

                            <small class="text-muted">
                                Total Credit
                            </small>

                            <h6 class="text-success">
                                ${formatAccountAmount(credit)}
                            </h6>

                        </div>

                        <div class="col-6">

                            <small class="text-muted">
                                Total Debit
                            </small>

                            <h6 class="text-danger">
                                ${formatAccountAmount(debit)}
                            </h6>

                        </div>

                    </div>

                </div>

            </div>

        `;

        container.appendChild(card);

    });

}


// ==========================================
// SECTION 13: CALCULATE TOTAL CREDIT / DEBIT
// ==========================================

function calculateAccountTotal(accountId, directionType) {

    let total = 0;

    accountTransactions.forEach(function (transaction) {

        if (Number(transaction.account_id) !== Number(accountId)) {
            return;
        }

        const direction = getTransactionDirection(
            transaction.transaction_type
        );

        if (direction === directionType) {

            total += Number(transaction.amount || 0);

        }

    });

    return total;

}


// ==========================================
// SECTION 14: FILTER TRANSACTION HISTORY
// ==========================================

function filterAccountTransactions() {

    const searchValue = (
        document.getElementById("accountTransactionSearch")?.value || ""
    ).trim().toLowerCase();

    const accountValue =
        document.getElementById("transactionAccountFilter")?.value || "";

    const dateValue =
        document.getElementById("transactionDateFilter")?.value || "";


    const filteredTransactions = accountTransactions.filter(
        function (transaction) {

            const account = getPartnerAccount(transaction.account_id);

            const partner = getAccountPartner(transaction.partner_id);

            const accountName = account
                ? account.account_name
                : "";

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
// SECTION 15: DISPLAY TRANSACTION HISTORY
// ==========================================

function displayAccountTransactions(transactions) {

    const tableBody =
        document.getElementById("partnerTransactionsBody");

    if (!tableBody) {
        return;
    }

    tableBody.replaceChildren();

    if (!transactions || transactions.length === 0) {

        const row = document.createElement("tr");

        const cell = document.createElement("td");

        cell.colSpan = 9;
        cell.className = "text-center";
        cell.textContent = "No Transactions Found.";

        row.appendChild(cell);

        tableBody.appendChild(row);

        return;

    }


    // Calculate Running Balance in chronological order

    const runningBalances = {};

    const chronologicalTransactions = [...accountTransactions].sort(
        function (a, b) {

            const dateCompare =
                String(a.transaction_date).localeCompare(
                    String(b.transaction_date)
                );

            if (dateCompare !== 0) {
                return dateCompare;
            }

            const createdCompare =
                String(a.created_at || "").localeCompare(
                    String(b.created_at || "")
                );

            if (createdCompare !== 0) {
                return createdCompare;
            }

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


    // Display Latest Transactions First

    const latestTransactions = [...transactions].sort(
        function (a, b) {

            const dateCompare =
                String(b.transaction_date).localeCompare(
                    String(a.transaction_date)
                );

            if (dateCompare !== 0) {
                return dateCompare;
            }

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
// SECTION 16: FORMAT DATE
// ==========================================

function formatAccountDate(date) {

    if (!date) {
        return "-";
    }

    const parts = String(date).split("-");

    if (parts.length !== 3) {
        return date;
    }

    return parts[2] + "-" + parts[1] + "-" + parts[0];

}


// ==========================================
// SECTION 17: FORMAT CURRENCY
// ==========================================

function formatAccountAmount(amount) {

    return "₹" + Number(amount || 0).toLocaleString("en-IN", {

        minimumFractionDigits: 2,

        maximumFractionDigits: 2

    });

}


// ==========================================
// SECTION 18: ESCAPE HTML
// ==========================================

function escapeAccountHTML(value) {

    return String(value ?? "").replace(/[&<>"']/g, function (char) {

        const entities = {

            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"

        };

        return entities[char];

    });

}


// ==========================================
// SECTION 19: ERROR DISPLAY
// ==========================================

function showAccountError(message) {

    const container =
        document.getElementById("partnerAccountsContainer");

    const tableBody =
        document.getElementById("partnerTransactionsBody");

    if (container) {

        container.innerHTML = `
            <div class="col-12">
                <div class="alert alert-danger text-center">
                    ${escapeAccountHTML(message)}
                </div>
            </div>
        `;

    }

    if (tableBody) {

        tableBody.innerHTML = `
            <tr>
                <td colspan="9" class="text-center text-danger">
                    ${escapeAccountHTML(message)}
                </td>
            </tr>
        `;

    }

}


// ==========================================
// END PARTNER ACCOUNTS MODULE
// ==========================================
