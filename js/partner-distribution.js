
// ==========================================
// PRIME INVOICE SYSTEM
// PARTNER DISTRIBUTION MODULE
// FIFO REIMBURSEMENT + PROFIT SHARE
// UPI ONLY
// ==========================================

let distributionPartners = [];
let distributionPartnerAccounts = [];
let distributionPreview = null;

let allDistributions = [];
let allDistributionItems = [];
let allDistributionPartners = [];


// ==========================================
// GLOBAL TOAST HELPER
// ==========================================

function showDistributionToast(message, type = "info") {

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

        if (document.getElementById("distributionForm")) {
            await loadDistributionPartners();
            setupDistributionForm();
        }

        if (document.getElementById("distributionTableBody")) {
            await loadDistributionHistory();
            setupDistributionFilters();
        }

    } catch (error) {

        console.error("Distribution Module Error:", error);

        showDistributionToast(
            error.message || "Unable to load Distribution Module.",
            "error"
        );

    }

});


// ==========================================
// SECTION 1: LOAD PARTNERS AND UPI ACCOUNTS
// ==========================================

async function loadDistributionPartners() {

    const { data: partners, error: partnerError } = await supabaseClient
        .from("partners")
        .select("id, full_name")
        .eq("is_active", true)
        .order("id");

    if (partnerError) throw partnerError;

    distributionPartners = partners || [];

    const rows = document.getElementById("distributionPartnerRows");

    if (distributionPartners.length !== 3) {

        if (rows) {
            rows.innerHTML = `
                <tr>
                    <td colspan="6" class="text-danger text-center">
                        Exactly 3 active partners are required.
                    </td>
                </tr>
            `;
        }

        throw new Error("Exactly 3 active partners are required.");

    }

    // Load only active UPI accounts

    const { data: accounts, error: accountError } = await supabaseClient
        .from("partner_accounts")
        .select("id, partner_id, account_name, account_type, account_holder, is_active")
        .eq("is_active", true)
        .ilike("account_type", "%upi%")
        .order("id");

    if (accountError) throw accountError;

    distributionPartnerAccounts = accounts || [];

    renderDistributionPartnerRows();

}


// ==========================================
// RENDER PARTNER ROWS
// ==========================================

function renderDistributionPartnerRows() {

    const rows = document.getElementById("distributionPartnerRows");

    if (!rows) return;

    rows.innerHTML = distributionPartners.map(partner => {

        const accounts = distributionPartnerAccounts.filter(account => {

            return Number(account.partner_id) === Number(partner.id) &&
                   account.is_active === true &&
                   String(account.account_type || "")
                       .toLowerCase()
                       .includes("upi");

        });

        let options = "";

        if (accounts.length > 0) {

            options = accounts.map(account => {

                const accountLabel =
                    partner.full_name + " Personal UPI Account";

                return `
                    <option value="${account.id}">
                        ${escapeDistributionHTML(accountLabel)}
                    </option>
                `;

            }).join("");

        }

        return `
            <tr data-partner-id="${partner.id}">

                <td>
                    <strong>${escapeDistributionHTML(partner.full_name)}</strong>
                    <div class="small text-muted">33.33%</div>
                </td>

                <td>
                    <select
                        class="form-select partner-account-select"
                        data-partner-id="${partner.id}"
                        required
                    >
                        <option value="">Select Personal UPI Account</option>
                        ${options}
                    </select>

                    ${
                        accounts.length === 0
                        ? `<div class="small text-danger mt-1">No Active UPI Account Available</div>`
                        : ""
                    }
                </td>

                <td class="partner-pending-reimbursement">
                    ₹0.00
                </td>

                <td class="partner-reimbursement">
                    ₹0.00
                </td>

                <td class="partner-profit-share">
                    ₹0.00
                </td>

                <td class="partner-total-allocation fw-bold">
                    ₹0.00
                </td>

            </tr>
        `;

    }).join("");

}


// ==========================================
// SECTION 2: DISTRIBUTION FORM
// ==========================================

function setupDistributionForm() {

    const form = document.getElementById("distributionForm");
    const amountInput = document.getElementById("distributionAmount");

    if (!form || !amountInput) return;

    amountInput.addEventListener("input", calculateDistributionPreview);

    form.addEventListener("submit", async function (event) {

        event.preventDefault();
        await saveNewDistribution();

    });

    calculateDistributionPreview();

}


// ==========================================
// SECTION 3: PREVIEW DISTRIBUTION
// ==========================================

async function calculateDistributionPreview() {

    const amountInput = document.getElementById("distributionAmount");

    if (!amountInput) return;

    const amount = Number(amountInput.value);

    if (!Number.isFinite(amount) || amount <= 0) {

        distributionPreview = null;
        resetDistributionPreview();
        return;

    }

    try {

        const { data, error } = await supabaseClient.rpc(
            "preview_partner_distribution",
            {
                p_distribution_amount: amount
            }
        );

        if (error) throw error;

        distributionPreview = data;

        displayDistributionPreview(data);

    } catch (error) {

        console.error("Distribution Preview Error:", error);

        distributionPreview = null;
        resetDistributionPreview();

        showDistributionSummaryError(error.message);

    }

}


// ==========================================
// DISPLAY PREVIEW
// ==========================================

function displayDistributionPreview(preview) {

    if (!preview) return;

    const partners = preview.partners || [];

    partners.forEach(partner => {

        const row = document.querySelector(
            `#distributionPartnerRows tr[data-partner-id="${partner.partner_id}"]`
        );

        if (!row) return;

        const reimbursement = Number(partner.reimbursement_amount || 0);
        const profit = Number(partner.profit_share_amount || 0);
        const total = Number(partner.total_allocated || 0);

        row.querySelector(".partner-pending-reimbursement").textContent =
            formatDistributionCurrency(reimbursement);

        row.querySelector(".partner-reimbursement").textContent =
            formatDistributionCurrency(reimbursement);

        row.querySelector(".partner-profit-share").textContent =
            formatDistributionCurrency(profit);

        row.querySelector(".partner-total-allocation").textContent =
            formatDistributionCurrency(total);

    });

    setSummaryValue("summaryTotalAmount", preview.total_allocated);
    setSummaryValue("summaryReimbursement", preview.total_reimbursement);
    setSummaryValue("summaryProfitShare", preview.total_profit_share);

    setSummaryValue("totalReimbursementCell", preview.total_reimbursement);
    setSummaryValue("totalProfitShareCell", preview.total_profit_share);
    setSummaryValue("totalAllocationCell", preview.total_allocated);

    const unallocated = Number(preview.unallocated_amount || 0);

    if (unallocated > 0) {

        showDistributionSummaryError(
            `₹${formatDistributionNumber(unallocated)} cannot be allocated because available reimbursement and profit are insufficient.`
        );

    } else {

        clearDistributionSummaryError();

    }

}


// ==========================================
// SUMMARY HELPERS
// ==========================================

function setSummaryValue(id, amount) {

    const element = document.getElementById(id);

    if (element) {
        element.textContent = formatDistributionCurrency(amount);
    }

}


function resetDistributionPreview() {

    document.querySelectorAll(
        ".partner-pending-reimbursement, .partner-reimbursement, .partner-profit-share, .partner-total-allocation"
    ).forEach(element => {

        element.textContent = "₹0.00";

    });

    [
        "summaryTotalAmount",
        "summaryReimbursement",
        "summaryProfitShare",
        "totalReimbursementCell",
        "totalProfitShareCell",
        "totalAllocationCell"
    ].forEach(id => setSummaryValue(id, 0));

    clearDistributionSummaryError();

}


function showDistributionSummaryError(message) {

    let element = document.getElementById("distributionPreviewError");

    if (!element) {

        const form = document.getElementById("distributionForm");

        if (!form) return;

        element = document.createElement("div");
        element.id = "distributionPreviewError";
        element.className = "alert alert-danger mt-3";

        form.prepend(element);

    }

    element.textContent = message;
    element.classList.remove("d-none");

}


function clearDistributionSummaryError() {

    const element = document.getElementById("distributionPreviewError");

    if (element) {
        element.textContent = "";
        element.classList.add("d-none");
    }

}


// ==========================================
// SECTION 4: SAVE DISTRIBUTION
// ==========================================

async function saveNewDistribution() {

    const saveButton = document.getElementById("saveDistributionBtn");

    const dateInput = document.getElementById("distributionDate");
    const amountInput = document.getElementById("distributionAmount");
    const notesInput = document.getElementById("distributionNotes");

    if (!saveButton || !dateInput || !amountInput) return;

    const distributionDate = dateInput.value;
    const totalAmount = Number(amountInput.value);
    const notes = notesInput?.value.trim() || "";

    if (distributionPartners.length !== 3) {

        showDistributionToast(
            "Exactly 3 active partners are required.",
            "warning"
        );

        return;

    }

    if (!distributionDate) {

        showDistributionToast(
            "Please select distribution date.",
            "warning"
        );

        return;

    }

    if (!Number.isFinite(totalAmount) || totalAmount <= 0) {

        showDistributionToast(
            "Please enter a valid distribution amount.",
            "warning"
        );

        return;

    }

    const accountSelections = [];

    for (const partner of distributionPartners) {

        const select = document.querySelector(
            `.partner-account-select[data-partner-id="${partner.id}"]`
        );

        const accountId = Number(select?.value);

        if (!accountId) {

            showDistributionToast(
                `Please select Personal UPI Account for ${partner.full_name}.`,
                "warning"
            );

            select?.focus();
            return;

        }

        // Verify account belongs to this partner and is active UPI

        const selectedAccount = distributionPartnerAccounts.find(account => {

            return Number(account.id) === accountId &&
                   Number(account.partner_id) === Number(partner.id) &&
                   account.is_active === true &&
                   String(account.account_type || "")
                       .toLowerCase()
                       .includes("upi");

        });

        if (!selectedAccount) {

            showDistributionToast(
                `Invalid Personal UPI Account selected for ${partner.full_name}.`,
                "warning"
            );

            select?.focus();
            return;

        }

        accountSelections.push({
            partner_id: partner.id,
            account_id: accountId
        });

    }

    if (!distributionPreview) {

        showDistributionToast(
            "Please wait for Distribution Preview.",
            "warning"
        );

        return;

    }

    if (Number(distributionPreview.unallocated_amount || 0) > 0) {

        showDistributionToast(
            "Insufficient available reimbursement and profit for this distribution amount.",
            "warning"
        );

        return;

    }

    saveButton.disabled = true;
    saveButton.textContent = "Saving...";

    try {

        const { data, error } = await supabaseClient.rpc(
            "save_partner_distribution",
            {
                p_distribution_date: distributionDate,
                p_total_amount: totalAmount,
                p_notes: notes || null,
                p_partner_accounts: accountSelections
            }
        );

        if (error) throw error;

        const successMessage =
            `Distribution saved successfully! ` +
            `Total: ${formatDistributionCurrency(data.total_amount)} | ` +
            `Reimbursement: ${formatDistributionCurrency(data.total_reimbursement)} | ` +
            `Profit Share: ${formatDistributionCurrency(data.total_profit_share)}`;

        sessionStorage.setItem("appToastMessage", successMessage);
        sessionStorage.setItem("appToastType", "success");

        window.location.href = "partner-distribution.html";

    } catch (error) {

        console.error("Save Distribution Error:", error);

        showDistributionToast(
            error.message || "Unable to save distribution.",
            "error"
        );

    } finally {

        saveButton.disabled = false;
        saveButton.textContent = "Save Distribution";

    }

}


// ==========================================
// SECTION 5: LOAD DISTRIBUTION HISTORY
// ==========================================

async function loadDistributionHistory() {

    const tableBody = document.getElementById("distributionTableBody");

    if (!tableBody) return;

    tableBody.innerHTML = `
        <tr>
            <td colspan="7" class="text-center">Loading...</td>
        </tr>
    `;

    const [
        { data: distributions, error: distributionError },
        { data: items, error: itemsError },
        { data: partners, error: partnersError }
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
            .select("id, full_name")

    ]);

    if (distributionError) throw distributionError;
    if (itemsError) throw itemsError;
    if (partnersError) throw partnersError;

    allDistributions = distributions || [];
    allDistributionItems = items || [];
    allDistributionPartners = partners || [];

    displayDistributionHistory(allDistributions);

}


// ==========================================
// SECTION 6: DISTRIBUTION STATISTICS
// ==========================================

function getDistributionStats(distributionId) {

    const items = allDistributionItems.filter(
        item => String(item.distribution_id) === String(distributionId)
    );

    const totalAllocated = items.reduce(
        (sum, item) => sum + Number(item.allocated_amount || 0),
        0
    );

    const totalPaid = items.reduce(
        (sum, item) => sum + Number(item.paid_amount || 0),
        0
    );

    const totalPending = Math.max(
        0,
        Math.round((totalAllocated - totalPaid) * 100) / 100
    );

    const isCompleted =
        items.length === 3 &&
        items.every(item =>
            Number(item.paid_amount || 0) >= Number(item.allocated_amount || 0)
        );

    return {
        items,
        totalAllocated,
        totalPaid,
        totalPending,
        isCompleted,
        status: isCompleted ? "Completed" : "Pending"
    };

}


// ==========================================
// SECTION 7: DISPLAY DISTRIBUTION HISTORY
// ==========================================

function displayDistributionHistory(distributions) {

    const tableBody = document.getElementById("distributionTableBody");

    if (!tableBody) return;

    if (!distributions.length) {

        tableBody.innerHTML = `
            <tr>
                <td colspan="7" class="text-center">
                    No distribution records found.
                </td>
            </tr>
        `;

        return;

    }

    tableBody.innerHTML = distributions.map(distribution => {

        const stats = getDistributionStats(distribution.id);

        const partnerDetails = stats.items.map(item => {

            const partner = allDistributionPartners.find(
                p => String(p.id) === String(item.partner_id)
            );

            const name = partner?.full_name || "Unknown Partner";

            const allocated = Number(item.allocated_amount || 0);
            const paid = Number(item.paid_amount || 0);

            const pending = Math.max(
                0,
                Math.round((allocated - paid) * 100) / 100
            );

            const reimbursement = Number(item.reimbursement_amount || 0);
            const profit = Number(item.profit_share_amount || 0);

            const isLegacy = reimbursement === 0 && profit === 0 && allocated > 0;

            return `
                <div class="mb-3 border-bottom pb-2">

                    <strong>${escapeDistributionHTML(name)}</strong>

                    ${
                        isLegacy
                        ? `
                            <div class="small text-muted">
                                Legacy Allocation: ${formatDistributionCurrency(allocated)}
                            </div>
                        `
                        : `
                            <div class="small text-muted">
                                Reimbursement: ${formatDistributionCurrency(reimbursement)}
                            </div>
                            <div class="small text-muted">
                                Profit Share: ${formatDistributionCurrency(profit)}
                            </div>
                            <div class="small">
                                Total Allocation: ${formatDistributionCurrency(allocated)}
                            </div>
                        `
                    }

                    <div class="small text-success">
                        Paid: ${formatDistributionCurrency(paid)}
                    </div>

                    <div class="small text-danger">
                        Pending: ${formatDistributionCurrency(pending)}
                    </div>

                </div>
            `;

        }).join("");

        const distributionSummary = `
            <div class="mt-2 p-2 bg-light rounded">

                <div class="small">
                    <strong>Total Allocation:</strong>
                    ${formatDistributionCurrency(stats.totalAllocated)}
                </div>

                <div class="small text-success">
                    <strong>Total Paid:</strong>
                    ${formatDistributionCurrency(stats.totalPaid)}
                </div>

                <div class="small text-danger">
                    <strong>Total Pending:</strong>
                    ${formatDistributionCurrency(stats.totalPending)}
                </div>

            </div>
        `;

        return `
            <tr>

                <td>${distribution.id}</td>

                <td>${formatDistributionDate(distribution.distribution_date)}</td>

                <td>${formatDistributionCurrency(distribution.total_amount)}</td>

                <td>
                    ${partnerDetails || "-"}
                    ${distributionSummary}
                </td>

                <td>
                    <span class="badge ${
                        stats.isCompleted
                            ? "bg-success"
                            : "bg-warning text-dark"
                    }">
                        ${stats.status}
                    </span>
                </td>

                <td>${escapeDistributionHTML(distribution.notes || "-")}</td>

                <td>
                    <button
                        type="button"
                        class="btn btn-sm btn-danger"
                        onclick="deleteDistribution(${Number(distribution.id)})">
                        Delete
                    </button>
                </td>

            </tr>
        `;

    }).join("");

}


// ==========================================
// SECTION 8: FILTERS
// ==========================================

function setupDistributionFilters() {

    const searchInput = document.getElementById("distributionSearch");
    const dateFilter = document.getElementById("distributionDateFilter");
    const statusFilter = document.getElementById("distributionStatusFilter");
    const resetButton = document.getElementById("resetDistributionFilter");

    if (searchInput) {
        searchInput.addEventListener("input", applyDistributionFilters);
    }

    if (dateFilter) {
        dateFilter.addEventListener("change", applyDistributionFilters);
    }

    if (statusFilter) {
        statusFilter.addEventListener("change", applyDistributionFilters);
    }

    if (resetButton) {

        resetButton.addEventListener("click", function () {

            if (searchInput) searchInput.value = "";
            if (dateFilter) dateFilter.value = "";
            if (statusFilter) statusFilter.value = "";

            applyDistributionFilters();

        });

    }

}


// ==========================================
// SECTION 9: APPLY FILTERS
// ==========================================

function applyDistributionFilters() {

    const search = (
        document.getElementById("distributionSearch")?.value || ""
    ).toLowerCase();

    const date =
        document.getElementById("distributionDateFilter")?.value || "";

    const status =
        document.getElementById("distributionStatusFilter")?.value || "";

    const filtered = allDistributions.filter(distribution => {

        const stats = getDistributionStats(distribution.id);

        const partnerNames = stats.items.map(item => {

            const partner = allDistributionPartners.find(
                p => String(p.id) === String(item.partner_id)
            );

            return partner?.full_name || "";

        }).join(" ");

        const matchesSearch =
            String(distribution.id).includes(search) ||
            partnerNames.toLowerCase().includes(search) ||
            String(distribution.notes || "").toLowerCase().includes(search);

        const matchesDate =
            !date || distribution.distribution_date === date;

        const matchesStatus =
            !status || stats.status === status;

        return matchesSearch && matchesDate && matchesStatus;

    });

    displayDistributionHistory(filtered);

}


// ==========================================
// SECTION 10: DELETE DISTRIBUTION
// ==========================================

async function deleteDistribution(id) {

    if (typeof window.showConfirm !== "function") {

        showDistributionToast(
            "Confirmation system is not available. Please reload the page.",
            "error"
        );

        return;

    }

    const confirmed = await window.showConfirm(
        "Are you sure you want to delete this distribution and its payment records?",
        "Delete Distribution",
        "Delete"
    );

    if (!confirmed) return;

    try {

        const { error } = await supabaseClient
            .from("partner_distributions")
            .delete()
            .eq("id", id);

        if (error) throw error;

        showDistributionToast(
            "Distribution deleted successfully.",
            "success"
        );

        await loadDistributionHistory();

    } catch (error) {

        console.error("Delete Distribution Error:", error);

        showDistributionToast(
            error.message || "Unable to delete distribution.",
            "error"
        );

    }

}


// ==========================================
// SECTION 11: HELPER FUNCTIONS
// ==========================================

function formatDistributionCurrency(amount) {

    return "₹" + Number(amount || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

}


function formatDistributionNumber(amount) {

    return Number(amount || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

}


function formatDistributionDate(date) {

    if (!date) return "-";

    const parts = date.split("-");

    return `${parts[2]}-${parts[1]}-${parts[0]}`;

}


function escapeDistributionHTML(value) {

    return String(value).replace(/[&<>"']/g, function (character) {

        const entities = {
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        };

        return entities[character];

    });

}


// ==========================================
// END PARTNER DISTRIBUTION MODULE
// ==========================================
