
// ==========================================
// PRIME INVOICE SYSTEM
// PAY PARTNER DISTRIBUTION MODULE
// REIMBURSEMENT + PROFIT SHARE PAYMENT
// UPI ONLY
// ==========================================

let paymentDistributions = [];
let paymentDistributionItems = [];
let paymentPartners = [];
let paymentAccounts = [];
let paymentHistory = [];
let selectedPaymentItem = null;


// ==========================================
// GLOBAL TOAST HELPER
// ==========================================

function showPaymentToast(message, type = "info") {

    if (typeof window.showToast === "function") {

        window.showToast(message, type);

    } else {

        console.log("Toast Function Not Available:", message);

    }

}


// ==========================================
// INITIALIZE PAGE
// ==========================================

document.addEventListener("DOMContentLoaded", async function () {

    try {

        const hasAccess = await window.pageAccessPromise;
        if (!hasAccess) return;

        setDefaultPaymentDate();
        addPaymentFields();

        await loadPaymentDistributions();

        document.getElementById("paymentDistribution")
            .addEventListener("change", loadDistributionPartners);

        document.getElementById("paymentPartner")
            .addEventListener("change", loadPartnerPaymentDetails);

        document.getElementById("paymentType")
            .addEventListener("change", loadPartnerPaymentDetails);

        document.getElementById("distributionPaymentForm")
            .addEventListener("submit", saveDistributionPayment);

    } catch (error) {

        console.error("Distribution Payment Error:", error);

        showPaymentToast(
            error.message || "Unable to load payment page.",
            "error"
        );

    }

});


// ==========================================
// ADD PAYMENT TYPE AND ACCOUNT FIELDS
// ==========================================

function addPaymentFields() {

    const partnerSelect = document.getElementById("paymentPartner");

    if (!partnerSelect) return;

    const row = partnerSelect.closest(".row");

    if (!row) return;

    const paymentTypeHTML = `
        <div class="col-md-6 mb-3">
            <label for="paymentType" class="form-label">
                Payment Type
            </label>

            <select id="paymentType" class="form-select" required>
                <option value="">Select Payment Type</option>
                <option value="Reimbursement">Reimbursement</option>
                <option value="Profit Share">Profit Share</option>
            </select>
        </div>

        <div class="col-md-6 mb-3">
            <label for="paymentAccount" class="form-label">
                Partner Personal UPI Account
            </label>

            <select id="paymentAccount" class="form-select" required disabled>
                <option value="">Select Partner First</option>
            </select>
        </div>

        <div class="col-md-12 mb-3">
            <div class="alert alert-info py-2" id="paymentTypeInfo">
                Select a partner and payment type.
            </div>
        </div>
    `;

    const wrapper = document.createElement("div");
    wrapper.innerHTML = paymentTypeHTML;

    const paymentDate = document.getElementById(
        "distributionPaymentDate"
    );

    const dateColumn = paymentDate?.closest(".col-md-6");

    if (dateColumn) {
        row.insertBefore(wrapper, dateColumn);
    } else {
        row.appendChild(wrapper);
    }

}


// ==========================================
// DEFAULT PAYMENT DATE
// ==========================================

function setDefaultPaymentDate() {

    const dateInput = document.getElementById(
        "distributionPaymentDate"
    );

    if (!dateInput) return;

    const today = new Date();

    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, "0");
    const day = String(today.getDate()).padStart(2, "0");

    dateInput.value = `${year}-${month}-${day}`;

}


// ==========================================
// UPI ACCOUNT VALIDATION HELPER
// ==========================================

function isActiveUPIAccount(account) {

    return (
        account &&
        account.is_active === true &&
        String(account.account_type || "")
            .toLowerCase()
            .includes("upi")
    );

}


// ==========================================
// LOAD DISTRIBUTIONS, ITEMS, PARTNERS,
// UPI ACCOUNTS AND PAYMENT HISTORY
// ==========================================

async function loadPaymentDistributions() {

    const distributionSelect = document.getElementById(
        "paymentDistribution"
    );

    distributionSelect.innerHTML = `<option value="">Loading...</option>`;

    const [
        { data: distributions, error: distributionError },
        { data: items, error: itemsError },
        { data: partners, error: partnersError },
        { data: accounts, error: accountsError },
        { data: payments, error: paymentsError }
    ] = await Promise.all([

        supabaseClient
            .from("partner_distributions")
            .select("*")
            .order("distribution_date", { ascending: false }),

        supabaseClient
            .from("partner_distribution_items")
            .select("*"),

        supabaseClient
            .from("partners")
            .select("id, full_name"),

        // Only active UPI accounts for new payments
        supabaseClient
            .from("partner_accounts")
            .select("id, partner_id, account_name, account_type, account_holder, is_active")
            .eq("is_active", true)
            .ilike("account_type", "%upi%")
            .order("id"),

        // Keep complete payment history
        supabaseClient
            .from("partner_distribution_payments")
            .select("id, distribution_item_id, amount, payment_type, account_id, payment_date")

    ]);

    if (distributionError) throw distributionError;
    if (itemsError) throw itemsError;
    if (partnersError) throw partnersError;
    if (accountsError) throw accountsError;
    if (paymentsError) throw paymentsError;

    paymentDistributions = distributions || [];
    paymentDistributionItems = items || [];
    paymentPartners = partners || [];
    paymentAccounts = accounts || [];
    paymentHistory = payments || [];

    // Calculate actual payments from payment history.

    paymentDistributionItems.forEach(item => {

        item.paid_amount = getItemTotalPaid(item.id);

    });

    const pendingDistributionIds = new Set();

    paymentDistributionItems.forEach(item => {

        const reimbursementPending = getItemPending(item, "Reimbursement");
        const profitPending = getItemPending(item, "Profit Share");

        if (reimbursementPending > 0 || profitPending > 0) {
            pendingDistributionIds.add(String(item.distribution_id));
        }

    });

    const pendingDistributions = paymentDistributions.filter(
        distribution => pendingDistributionIds.has(String(distribution.id))
    );

    if (!pendingDistributions.length) {

        distributionSelect.innerHTML = `
            <option value="">No Pending Distributions</option>
        `;

        return;

    }

    distributionSelect.innerHTML = `
        <option value="">Select Distribution</option>
    `;

    pendingDistributions.forEach(distribution => {

        const option = document.createElement("option");

        option.value = distribution.id;

        option.textContent =
            `Distribution #${distribution.id} - ` +
            formatPaymentDate(distribution.distribution_date) +
            ` - ${formatPaymentCurrency(distribution.total_amount)}`;

        distributionSelect.appendChild(option);

    });

}


// ==========================================
// PAYMENT CALCULATIONS
// ==========================================

function getItemTotalPaid(itemId) {

    return roundPaymentAmount(
        paymentHistory
            .filter(payment =>
                String(payment.distribution_item_id) === String(itemId)
            )
            .reduce((sum, payment) => sum + Number(payment.amount || 0), 0)
    );

}


function getItemPending(item, paymentType) {

    const isLegacy =
        Number(item.reimbursement_amount || 0) === 0 &&
        Number(item.profit_share_amount || 0) === 0 &&
        Number(item.allocated_amount || 0) > 0;

    let allocated = 0;

    if (paymentType === "Reimbursement") {

        allocated = Number(item.reimbursement_amount || 0);

    } else if (paymentType === "Profit Share") {

        allocated = isLegacy
            ? Number(item.allocated_amount || 0)
            : Number(item.profit_share_amount || 0);

    }

    const paid = paymentHistory
        .filter(payment =>
            String(payment.distribution_item_id) === String(item.id) &&
            payment.payment_type === paymentType
        )
        .reduce((sum, payment) => sum + Number(payment.amount || 0), 0);

    return roundPaymentAmount(Math.max(0, allocated - paid));

}


function roundPaymentAmount(amount) {

    return Math.round((Number(amount) + Number.EPSILON) * 100) / 100;

}


// ==========================================
// LOAD PARTNERS
// ==========================================

function loadDistributionPartners() {

    const distributionId = document.getElementById(
        "paymentDistribution"
    ).value;

    const partnerSelect = document.getElementById(
        "paymentPartner"
    );

    partnerSelect.innerHTML = `
        <option value="">Select Partner</option>
    `;

    partnerSelect.disabled = true;

    selectedPaymentItem = null;

    resetPaymentDetails();

    if (!distributionId) return;

    const items = paymentDistributionItems.filter(
        item => String(item.distribution_id) === String(distributionId)
    );

    const pendingItems = items.filter(item => {

        return (
            getItemPending(item, "Reimbursement") > 0 ||
            getItemPending(item, "Profit Share") > 0
        );

    });

    pendingItems.forEach(item => {

        const partner = paymentPartners.find(
            p => String(p.id) === String(item.partner_id)
        );

        if (!partner) return;

        const reimbursement = getItemPending(item, "Reimbursement");
        const profit = getItemPending(item, "Profit Share");

        const totalPending = reimbursement + profit;

        const option = document.createElement("option");

        option.value = item.id;

        option.textContent =
            `${partner.full_name} - Pending: ${formatPaymentCurrency(totalPending)}`;

        partnerSelect.appendChild(option);

    });

    if (pendingItems.length) {

        partnerSelect.disabled = false;

    } else {

        partnerSelect.innerHTML = `
            <option value="">No Pending Partners</option>
        `;

    }

}


// ==========================================
// LOAD PARTNER PAYMENT DETAILS
// ==========================================

function loadPartnerPaymentDetails() {

    const itemId = document.getElementById(
        "paymentPartner"
    ).value;

    selectedPaymentItem = paymentDistributionItems.find(
        item => String(item.id) === String(itemId)
    );

    resetPaymentDetails();

    if (!selectedPaymentItem) return;

    loadPartnerAccounts(selectedPaymentItem.partner_id);

    const paymentType = document.getElementById("paymentType").value;

    if (!paymentType) {

        updatePaymentTypeInfo("Please select Reimbursement or Profit Share.");

        return;

    }

    updateSelectedPaymentDetails(paymentType);

}


// ==========================================
// LOAD PARTNER PERSONAL UPI ACCOUNTS ONLY
// ==========================================

function loadPartnerAccounts(partnerId) {

    const accountSelect = document.getElementById("paymentAccount");

    accountSelect.innerHTML = `
        <option value="">Select Personal UPI Account</option>
    `;

    const partner = paymentPartners.find(
        p => String(p.id) === String(partnerId)
    );

    const accounts = paymentAccounts.filter(account => {

        return (
            String(account.partner_id) === String(partnerId) &&
            isActiveUPIAccount(account)
        );

    });

    accounts.forEach(account => {

        const option = document.createElement("option");

        option.value = account.id;

        option.textContent =
            `${partner?.full_name || "Partner"} Personal UPI Account`;

        accountSelect.appendChild(option);

    });

    accountSelect.disabled = accounts.length === 0;

    if (accounts.length === 0) {

        accountSelect.innerHTML = `
            <option value="">No Active UPI Account Available</option>
        `;

        updatePaymentTypeInfo(
            `No active Personal UPI Account available for ${partner?.full_name || "this partner"}.`
        );

        return;

    }

    // Default to the account selected during distribution,
    // only when it is an active UPI account belonging to this partner.

    const preferredAccount = selectedPaymentItem?.account_id;

    const validPreferredAccount = accounts.find(
        account => String(account.id) === String(preferredAccount)
    );

    if (validPreferredAccount) {

        accountSelect.value = String(validPreferredAccount.id);

    }

}


// ==========================================
// UPDATE SELECTED PAYMENT DETAILS
// ==========================================

function updateSelectedPaymentDetails(paymentType) {

    if (!selectedPaymentItem) return;

    const item = selectedPaymentItem;

    const reimbursementPending = getItemPending(item, "Reimbursement");
    const profitPending = getItemPending(item, "Profit Share");

    const allocated = paymentType === "Reimbursement"
        ? Number(item.reimbursement_amount || 0)
        : (
            Number(item.reimbursement_amount || 0) === 0 &&
            Number(item.profit_share_amount || 0) === 0
                ? Number(item.allocated_amount || 0)
                : Number(item.profit_share_amount || 0)
        );

    const paid = roundPaymentAmount(
        allocated - (
            paymentType === "Reimbursement"
                ? reimbursementPending
                : profitPending
        )
    );

    const pending = paymentType === "Reimbursement"
        ? reimbursementPending
        : profitPending;

    document.getElementById("allocatedAmount").value =
        allocated.toFixed(2);

    document.getElementById("alreadyPaidAmount").value =
        paid.toFixed(2);

    document.getElementById("pendingAmount").value =
        pending.toFixed(2);

    const amountInput = document.getElementById(
        "distributionPaymentAmount"
    );

    amountInput.max = pending.toFixed(2);
    amountInput.value = "";

    updatePaymentTypeInfo(
        paymentType === "Reimbursement"
            ? `Reimbursement Payment. Pending reimbursement: ${formatPaymentCurrency(pending)}`
            : `Profit Share Payment. Pending profit share: ${formatPaymentCurrency(pending)}`
    );

}


// ==========================================
// PAYMENT TYPE INFORMATION
// ==========================================

function updatePaymentTypeInfo(message) {

    const element = document.getElementById("paymentTypeInfo");

    if (element) {
        element.textContent = message;
    }

}


// ==========================================
// RESET PAYMENT DETAILS
// ==========================================

function resetPaymentDetails() {

    [
        "allocatedAmount",
        "alreadyPaidAmount",
        "pendingAmount",
        "distributionPaymentAmount"
    ].forEach(id => {

        const element = document.getElementById(id);

        if (element) {
            element.value = "";
            element.removeAttribute("max");
        }

    });

    const accountSelect = document.getElementById("paymentAccount");

    if (accountSelect) {

        accountSelect.innerHTML = `
            <option value="">Select Partner First</option>
        `;

        accountSelect.disabled = true;

    }

    updatePaymentTypeInfo("Select a partner and payment type.");

}


// ==========================================
// SAVE PAYMENT USING RPC
// ==========================================

async function saveDistributionPayment(event) {

    event.preventDefault();

    const saveButton = document.getElementById(
        "saveDistributionPaymentBtn"
    );

    if (!selectedPaymentItem) {

        showPaymentToast(
            "Please select a partner.",
            "warning"
        );

        return;

    }

    const paymentType = document.getElementById("paymentType").value;

    const accountId = Number(
        document.getElementById("paymentAccount").value
    );

    const paymentDate = document.getElementById(
        "distributionPaymentDate"
    ).value;

    const amount = Number(
        document.getElementById("distributionPaymentAmount").value
    );

    const notes = document.getElementById(
        "distributionPaymentNotes"
    ).value.trim();

    if (!paymentType) {

        showPaymentToast(
            "Please select Payment Type.",
            "warning"
        );

        return;

    }

    if (!accountId) {

        showPaymentToast(
            "Please select Partner Personal UPI Account.",
            "warning"
        );

        return;

    }

    if (!paymentDate) {

        showPaymentToast(
            "Please select payment date.",
            "warning"
        );

        return;

    }

    if (!Number.isFinite(amount) || amount <= 0) {

        showPaymentToast(
            "Please enter a valid payment amount.",
            "warning"
        );

        return;

    }

    const pending = getItemPending(selectedPaymentItem, paymentType);

    if (amount > pending + 0.001) {

        showPaymentToast(
            `Payment cannot exceed pending amount of ${formatPaymentCurrency(pending)}.`,
            "warning"
        );

        return;

    }

    // Strictly validate selected account:
    // 1. Account must exist.
    // 2. Account must belong to selected partner.
    // 3. Account must be active.
    // 4. Account type must be UPI.

    const partnerAccount = paymentAccounts.find(account => {

        return (
            String(account.id) === String(accountId) &&
            String(account.partner_id) === String(selectedPaymentItem.partner_id) &&
            isActiveUPIAccount(account)
        );

    });

    if (!partnerAccount) {

        showPaymentToast(
            "Invalid Personal UPI Account selected for this partner.",
            "warning"
        );

        return;

    }

    if (!saveButton) return;

    saveButton.disabled = true;
    saveButton.textContent = "Saving...";

    try {

        const { data, error } = await supabaseClient.rpc(
            "save_partner_distribution_payment",
            {
                p_distribution_item_id: selectedPaymentItem.id,
                p_payment_type: paymentType,
                p_payment_date: paymentDate,
                p_amount: amount,
                p_account_id: accountId,
                p_notes: notes || null
            }
        );

        if (error) throw error;

        const successMessage =
            `${paymentType} payment saved successfully! ` +
            `Amount: ${formatPaymentCurrency(data.amount)}`;

        sessionStorage.setItem("appToastMessage", successMessage);
        sessionStorage.setItem("appToastType", "success");

        window.location.reload();

    } catch (error) {

        console.error("Save Distribution Payment Error:", error);

        showPaymentToast(
            error.message || "Unable to save payment.",
            "error"
        );

    } finally {

        saveButton.disabled = false;
        saveButton.textContent = "Save Payment";

    }

}


// ==========================================
// HELPERS
// ==========================================

function formatPaymentCurrency(amount) {

    return "₹" + Number(amount || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

}


function formatPaymentDate(date) {

    if (!date) return "-";

    const parts = date.split("-");

    return `${parts[2]}-${parts[1]}-${parts[0]}`;

}


// ==========================================
// END PAY PARTNER DISTRIBUTION MODULE
// ==========================================
