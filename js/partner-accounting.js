
// ==========================================
// PRIME INVOICE SYSTEM
// PARTNER ACCOUNTING MODULE
// ==========================================


// ==========================================
// SECTION 1: INITIALIZE PAGE
// ==========================================

document.addEventListener("DOMContentLoaded", async function () {

    try {

        const hasAccess = await window.pageAccessPromise;

        if (!hasAccess) return;

        await loadPartnerDashboard();

    } catch (error) {

        console.error("Partner Accounting Error:", error);

    }

});


// ==========================================
// SECTION 2: LOAD DASHBOARD DATA
// ==========================================

async function loadPartnerDashboard() {

    try {

        const [
            partnersResult,
            incomeResult,
            expensesResult,
            distributionItemsResult,
            distributionPaymentsResult
        ] = await Promise.all([

            supabaseClient
                .from("partners")
                .select("id, full_name")
                .eq("is_active", true)
                .order("id", { ascending: true }),

            supabaseClient
                .from("partner_income_entries")
                .select("amount, received_by"),

            supabaseClient
                .from("partner_expenses")
                .select(`
                    amount,
                    paid_by_partner_id,
                    payment_source,
                    reimbursed_amount,
                    expense_category,
                    expense_date
                `),

            supabaseClient
                .from("partner_distribution_items")
                .select(`
                    id,
                    partner_id,
                    profit_share_amount
                `),

            supabaseClient
                .from("partner_distribution_payments")
                .select(`
                    distribution_item_id,
                    amount,
                    payment_type
                `)

        ]);


        if (partnersResult.error) throw partnersResult.error;
        if (incomeResult.error) throw incomeResult.error;
        if (expensesResult.error) throw expensesResult.error;
        if (distributionItemsResult.error) throw distributionItemsResult.error;
        if (distributionPaymentsResult.error) throw distributionPaymentsResult.error;


        const partners = partnersResult.data || [];
        const incomes = incomeResult.data || [];
        const expenses = expensesResult.data || [];
        const distributionItems = distributionItemsResult.data || [];
        const distributionPayments = distributionPaymentsResult.data || [];


        calculateDashboardSummary(
            incomes,
            expenses,
            distributionPayments
        );


        calculatePartnerProfitSummary(
            partners,
            incomes,
            expenses,
            distributionItems,
            distributionPayments
        );


        console.log("Partner Dashboard Loaded Successfully");


    } catch (error) {

        console.error("Load Partner Dashboard Error:", error);

        showDashboardError();

    }

}


// ==========================================
// SECTION 3: BUSINESS DASHBOARD SUMMARY
// ==========================================

function calculateDashboardSummary(
    incomes,
    expenses,
    distributionPayments
) {

    const totalIncome = incomes.reduce(function (total, item) {

        return total + getAmount(item.amount);

    }, 0);


    const totalExpenses = expenses.reduce(function (total, item) {

        return total + getAmount(item.amount);

    }, 0);


    const netProfit = totalIncome - totalExpenses;


    const businessExpenses = expenses.reduce(function (total, item) {

        if (item.payment_source === "Business") {

            return total + getAmount(item.amount);

        }

        return total;

    }, 0);


    const totalPersonalExpenses = expenses.reduce(function (total, item) {

        if (item.payment_source === "Personal") {

            return total + getAmount(item.amount);

        }

        return total;

    }, 0);


    const totalReimbursementPaid = expenses.reduce(function (total, item) {

        if (item.payment_source === "Personal") {

            return total + getAmount(item.reimbursed_amount);

        }

        return total;

    }, 0);


    const pendingReimbursement = Math.max(
        0,
        totalPersonalExpenses - totalReimbursementPaid
    );


    const totalDistributionPaid = distributionPayments.reduce(
        function (total, item) {

            return total + getAmount(item.amount);

        },
        0
    );


    const businessBalance =
        totalIncome -
        businessExpenses -
        totalDistributionPaid;


    setElementText("totalIncome", formatCurrency(totalIncome));

    setElementText("totalExpenses", formatCurrency(totalExpenses));

    setElementText("netProfit", formatCurrency(netProfit));

    setElementText("businessBalance", formatCurrency(businessBalance));

    setElementText("pendingReimbursement", formatCurrency(pendingReimbursement));

    setElementText("totalPersonalExpenses", formatCurrency(totalPersonalExpenses));

    setElementText("totalReimbursementPaid", formatCurrency(totalReimbursementPaid));

}


// ==========================================
// SECTION 4: PARTNER PROFIT SUMMARY
// ==========================================

function calculatePartnerProfitSummary(
    partners,
    incomes,
    expenses,
    distributionItems,
    distributionPayments
) {

    const summaryList = document.getElementById(
        "partnerProfitSummaryList"
    );

    if (!summaryList) return;


    summaryList.replaceChildren();


    if (!partners.length) {

        summaryList.textContent = "No Partners Found.";

        return;

    }


    const distributionPartnerMap = new Map();


    distributionItems.forEach(function (item) {

        distributionPartnerMap.set(
            String(item.id),
            Number(item.partner_id)
        );

    });


    partners.forEach(function (partner) {

        const partnerId = Number(partner.id);


        // TOTAL EARNED PROFIT

        const totalEarnedProfit = distributionItems.reduce(
            function (total, item) {

                if (Number(item.partner_id) === partnerId) {

                    return total + getAmount(item.profit_share_amount);

                }

                return total;

            },
            0
        );


        // PARTNER INCOME RECEIVED

        const partnerIncome = incomes.reduce(function (total, item) {

            if (Number(item.received_by) === partnerId) {

                return total + getAmount(item.amount);

            }

            return total;

        }, 0);


        // BUSINESS EXPENSES

        const businessExpenses = expenses.reduce(
            function (total, item) {

                if (
                    Number(item.paid_by_partner_id) === partnerId &&
                    item.payment_source === "Business"
                ) {

                    return total + getAmount(item.amount);

                }

                return total;

            },
            0
        );


        // PERSONAL EXPENSES

        const personalExpenses = expenses.reduce(
            function (total, item) {

                if (
                    Number(item.paid_by_partner_id) === partnerId &&
                    item.payment_source === "Personal"
                ) {

                    return total + getAmount(item.amount);

                }

                return total;

            },
            0
        );


        // TOTAL EXPENSES PAID

        const totalExpensesPaid =
            businessExpenses + personalExpenses;


        // REIMBURSEMENT RECEIVED

        const reimbursementReceived = expenses.reduce(
            function (total, item) {

                if (
                    Number(item.paid_by_partner_id) === partnerId &&
                    item.payment_source === "Personal"
                ) {

                    return total + getAmount(item.reimbursed_amount);

                }

                return total;

            },
            0
        );


        // PENDING REIMBURSEMENT

        const pendingReimbursement = Math.max(
            0,
            personalExpenses - reimbursementReceived
        );


        // PROFIT SHARE RECEIVED

        const profitShareReceived = distributionPayments.reduce(
            function (total, payment) {

                const paymentPartnerId = distributionPartnerMap.get(
                    String(payment.distribution_item_id)
                );

                if (
                    paymentPartnerId === partnerId &&
                    payment.payment_type === "Profit Share"
                ) {

                    return total + getAmount(payment.amount);

                }

                return total;

            },
            0
        );


        // PENDING PROFIT SHARE

        const pendingProfitShare = Math.max(
            0,
            totalEarnedProfit - profitShareReceived
        );


        // TOTAL MONEY RECEIVED

        const totalMoneyReceived =
            profitShareReceived + reimbursementReceived;


        // CREATE PARTNER SUMMARY CARD

        createPartnerProfitCard(
            summaryList,
            partner,
            {
                totalEarnedProfit,
                partnerIncome,
                totalExpensesPaid,
                businessExpenses,
                personalExpenses,
                profitShareReceived,
                pendingProfitShare,
                reimbursementReceived,
                pendingReimbursement,
                totalMoneyReceived
            }
        );

    });

}


// ==========================================
// SECTION 5: CREATE PARTNER PROFIT CARD
// ==========================================

function createPartnerProfitCard(
    summaryList,
    partner,
    data
) {

    const column = document.createElement("div");

    column.className = "col-md-6 col-xl-4 mb-4";


    const card = document.createElement("div");

    card.className = "partner-card";


    const name = document.createElement("h5");

    name.className = "partner-card-name";

    name.textContent = partner.full_name;


    const role = document.createElement("span");

    role.className = "partner-label";

    role.textContent = "Partner Profit Summary";


    // PROFIT + TOTAL MONEY RECEIVED SIDE BY SIDE

    const balanceRow = document.createElement("div");

    balanceRow.className = "row row-cols-2 g-2";


    // TOTAL EARNED PROFIT

    const profitColumn = document.createElement("div");

    profitColumn.className = "col";


    const balanceSection = document.createElement("div");

    balanceSection.className = "partner-balance-section h-100";


    const balanceTitle = document.createElement("p");

    balanceTitle.textContent = "Total Earned Profit";


    const balanceAmount = document.createElement("h3");

    balanceAmount.textContent = formatCurrency(
        data.totalEarnedProfit
    );

    balanceAmount.classList.add(
        data.totalEarnedProfit < 0
            ? "text-danger"
            : "text-success"
    );


    balanceSection.appendChild(balanceTitle);

    balanceSection.appendChild(balanceAmount);

    profitColumn.appendChild(balanceSection);


    // TOTAL MONEY RECEIVED

    const receivedColumn = document.createElement("div");

    receivedColumn.className = "col";


    const receivedSection = document.createElement("div");

    receivedSection.className = "partner-balance-section h-100";


    const receivedTitle = document.createElement("p");

    receivedTitle.textContent = "Total Money Received";


    const receivedAmount = document.createElement("h3");

    receivedAmount.textContent = formatCurrency(
        data.totalMoneyReceived
    );

    receivedAmount.classList.add("text-primary");


    receivedSection.appendChild(receivedTitle);

    receivedSection.appendChild(receivedAmount);

    receivedColumn.appendChild(receivedSection);


    balanceRow.appendChild(profitColumn);

    balanceRow.appendChild(receivedColumn);


    const divider = document.createElement("hr");


    // PARTNER DETAILS

    const details = document.createElement("div");

    details.className = "partner-details-grid";


    details.appendChild(
        createPartnerDetail("Income Received", data.partnerIncome)
    );


    details.appendChild(
        createPartnerDetail("Total Expenses Paid", data.totalExpensesPaid)
    );


    details.appendChild(
        createPartnerDetail("Business Expenses", data.businessExpenses)
    );


    details.appendChild(
        createPartnerDetail("Personal Expenses", data.personalExpenses)
    );


    details.appendChild(
        createPartnerDetail("Profit Share Received", data.profitShareReceived)
    );


    details.appendChild(
        createPartnerDetail("Reimbursement Received", data.reimbursementReceived)
    );


    details.appendChild(
        createPartnerDetail("Pending Profit Share", data.pendingProfitShare)
    );


    details.appendChild(
        createPartnerDetail("Pending Reimbursement", data.pendingReimbursement)
    );


    card.appendChild(name);

    card.appendChild(role);

    card.appendChild(balanceRow);

    card.appendChild(divider);

    card.appendChild(details);


    column.appendChild(card);

    summaryList.appendChild(column);

}


// ==========================================
// SECTION 6: PARTNER DETAIL
// ==========================================

function createPartnerDetail(label, amount) {

    const item = document.createElement("div");

    item.className = "partner-detail-item";


    const title = document.createElement("p");

    title.textContent = label;


    const value = document.createElement("h6");

    value.textContent = formatCurrency(amount);


    item.appendChild(title);

    item.appendChild(value);


    return item;

}


// ==========================================
// SECTION 7: HELPER FUNCTIONS
// ==========================================

function getAmount(value) {

    const amount = Number(value);

    return Number.isFinite(amount) ? amount : 0;

}


// ==========================================
// SECTION 8: CURRENCY FORMAT
// ==========================================

function formatCurrency(amount) {

    return new Intl.NumberFormat("en-IN", {

        style: "currency",

        currency: "INR",

        minimumFractionDigits: 2,

        maximumFractionDigits: 2

    }).format(getAmount(amount));

}


// ==========================================
// SECTION 9: UPDATE HTML ELEMENT
// ==========================================

function setElementText(id, value) {

    const element = document.getElementById(id);

    if (element) {

        element.textContent = value;

    }

}


// ==========================================
// SECTION 10: ERROR HANDLING
// ==========================================

function showDashboardError() {

    if (typeof window.showToast === "function") {

        window.showToast(
            "Unable to load partner profit summary.",
            "error"
        );

    } else {

        console.error(
            "Unable to load partner profit summary."
        );

    }

}


// ==========================================
// END PARTNER ACCOUNTING MODULE
// ==========================================
