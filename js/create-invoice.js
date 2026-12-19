
// ==========================================
// PRIME INVOICE SYSTEM
// CREATE INVOICE MANAGEMENT
// ==========================================


// Minimum Allowed Invoice Date

const MIN_INVOICE_DATE = "2026-01-01";


// Validate Invoice Date

function isValidInvoiceDate(dateValue) {

    if (!dateValue || typeof dateValue !== "string") {
        return false;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateValue)) {
        return false;
    }

    if (dateValue < MIN_INVOICE_DATE) {
        return false;
    }

    const dateParts = dateValue.split("-").map(Number);

    const year = dateParts[0];
    const month = dateParts[1];
    const day = dateParts[2];

    const date = new Date(Date.UTC(year, month - 1, day));

    return (
        date.getUTCFullYear() === year &&
        date.getUTCMonth() === month - 1 &&
        date.getUTCDate() === day
    );

}


// Get All Customers

async function getCustomers() {

    const allowed = await window.pageAccessPromise;

    if (!allowed) return;


    const { data, error } = await supabaseClient
        .from("customers")
        .select("id, customer_name")
        .order("customer_name", { ascending: true });


    if (error) {

        console.log(error.message);

        return;

    }


    const customerSelect = document.getElementById("customerSelect");

    customerSelect.innerHTML = '<option value="">Select Customer</option>';


    data.forEach(function(customer) {

        const option = document.createElement("option");

        option.value = customer.id;

        option.textContent = customer.customer_name;

        customerSelect.appendChild(option);

    });

}


// Show Customer Details

async function showCustomerDetails() {

    const customerId = this.value;

    const customerDetails = document.getElementById("customerDetails");


    if (!customerId) {

        customerDetails.style.display = "none";

        return;

    }


    const { data, error } = await supabaseClient
        .from("customers")
        .select("*")
        .eq("id", customerId)
        .single();


    if (error) {

        console.log(error.message);

        return;

    }


    document.getElementById("selectedCustomerName").textContent = data.customer_name;

    document.getElementById("selectedCustomerEmail").textContent = data.email || "N/A";

    document.getElementById("selectedCustomerPhone").textContent = data.phone || "N/A";

    document.getElementById("selectedCustomerAddress").textContent = data.address || "N/A";


    customerDetails.style.display = "block";

}


// Generate Invoice Number

async function generateInvoiceNumber() {

    const allowed = await window.pageAccessPromise;

    if (!allowed) return;


    const { data, error } = await supabaseClient
        .rpc("generate_invoice_number");


    if (error) {

        console.log(error.message);

        return;

    }


    document.getElementById("invoiceNumber").value = data;

}


// Get Today's Local Date

function getTodayDate() {

    const today = new Date();

    const year = today.getFullYear();

    const month = String(today.getMonth() + 1).padStart(2, "0");

    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;

}


// Set Today's Date

function setInvoiceDate() {

    const invoiceDateInput = document.getElementById("invoiceDate");

    invoiceDateInput.min = MIN_INVOICE_DATE;

    invoiceDateInput.value = getTodayDate();

}


// Update Serial Numbers

function updateSerialNumbers() {

    const rows = document.querySelectorAll("#invoiceItems tr");


    rows.forEach(function(row, index) {

        row.querySelector(".itemSerial").textContent = index + 1;

    });

}


// Add Invoice Item

function addInvoiceItem() {

    const invoiceItems = document.getElementById("invoiceItems");

    const row = document.createElement("tr");

    const today = getTodayDate();


    row.innerHTML = `
        <td>
            <span class="itemSerial"></span>
        </td>

        <td>
            <input type="date" class="form-control itemDate" value="${today}">
        </td>

        <td>
            <input type="text" class="form-control itemDescription" placeholder="Description">
        </td>

        <td>
            <input type="number" class="form-control itemQuantity" value="1" min="1">
        </td>

        <td>
            <input type="number" class="form-control itemRate" value="0" min="0" step="any">
        </td>

        <td>
            <input type="number" class="form-control itemAmount" value="0" readonly>
        </td>

        <td>
            <button type="button" class="btn btn-danger btn-sm removeItemBtn">
                Remove
            </button>
        </td>
    `;


    invoiceItems.appendChild(row);

    updateSerialNumbers();


    // Remove Item

    row.querySelector(".removeItemBtn").addEventListener("click", function() {

        row.remove();

        updateSerialNumbers();

        calculateInvoiceTotal();

    });


    // Calculate Item Amount

    const quantityInput = row.querySelector(".itemQuantity");

    const rateInput = row.querySelector(".itemRate");

    const amountInput = row.querySelector(".itemAmount");


    function calculateItemAmount() {

        const quantity = Number(quantityInput.value) || 0;

        const rate = Number(rateInput.value) || 0;

        amountInput.value = (quantity * rate).toFixed(2);

        calculateInvoiceTotal();

    }


    quantityInput.addEventListener("input", calculateItemAmount);

    rateInput.addEventListener("input", calculateItemAmount);

}


// Calculate Invoice Total

function calculateInvoiceTotal() {

    let subtotal = 0;


    document.querySelectorAll(".itemAmount").forEach(function(item) {

        subtotal += Number(item.value) || 0;

    });


    const taxPercentage = Number(
        document.getElementById("taxPercentage").value
    ) || 0;


    const taxAmount = subtotal * taxPercentage / 100;

    const grandTotal = subtotal + taxAmount;


    const advancePaid = Number(
        document.getElementById("advancePaid").value
    ) || 0;


    const balanceDue = grandTotal - advancePaid;


    document.getElementById("subtotal").value = subtotal.toFixed(2);

    document.getElementById("taxAmount").value = taxAmount.toFixed(2);

    document.getElementById("grandTotal").value = grandTotal.toFixed(2);

    document.getElementById("balanceDue").value = balanceDue.toFixed(2);

}


// Save Invoice

async function saveInvoice() {

    // Security Check

    const allowed = await window.pageAccessPromise;

    if (!allowed) return;


    const invoiceMessage = document.getElementById("invoiceMessage");

    const saveInvoiceBtn = document.getElementById("saveInvoiceBtn");


    invoiceMessage.textContent = "";

    invoiceMessage.className = "";


    const customerId = document.getElementById("customerSelect").value;

    const invoiceNumber = document.getElementById("invoiceNumber").value.trim();

    const invoiceDate = document.getElementById("invoiceDate").value;


    const taxInput = document.getElementById("taxPercentage").value;

    const advanceInput = document.getElementById("advancePaid").value;


    const taxPercentage = Number(taxInput);

    const advancePaid = Number(advanceInput);


    const grandTotal = Number(
        document.getElementById("grandTotal").value
    );


    // Customer Validation

    if (!customerId || !/^[0-9]+$/.test(customerId)) {

        invoiceMessage.textContent = "Please Select Valid Customer.";

        invoiceMessage.className = "text-danger";

        return;

    }


    // Invoice Number Validation

    if (!invoiceNumber) {

        invoiceMessage.textContent = "Invoice Number Is Required.";

        invoiceMessage.className = "text-danger";

        return;

    }


    // Invoice Date Validation

    if (!isValidInvoiceDate(invoiceDate)) {

        invoiceMessage.textContent =
            "Invoice Date must be 01-01-2026 or later.";

        invoiceMessage.className = "text-danger";

        return;

    }


    // Invoice Items

    const rows = document.querySelectorAll("#invoiceItems tr");


    if (rows.length === 0) {

        invoiceMessage.textContent = "Please Add At Least One Invoice Item.";

        invoiceMessage.className = "text-danger";

        return;

    }


    const items = [];

    let invalidItem = false;


    rows.forEach(function(row) {

        const itemDate = row.querySelector(".itemDate").value;

        const description = row.querySelector(".itemDescription").value.trim();

        const quantityInput = row.querySelector(".itemQuantity").value;

        const rateInput = row.querySelector(".itemRate").value;


        const quantity = Number(quantityInput);

        const rate = Number(rateInput);


        if (
            !description ||
            !itemDate ||
            !/^\d{4}-\d{2}-\d{2}$/.test(itemDate) ||
            !Number.isFinite(quantity) ||
            !Number.isFinite(rate) ||
            quantityInput === "" ||
            rateInput === "" ||
            quantity <= 0 ||
            rate < 0
        ) {

            invalidItem = true;

            return;

        }


        items.push({

            item_date: itemDate,

            item_description: description,

            quantity: quantity,

            rate: rate

        });

    });


    if (invalidItem) {

        invoiceMessage.textContent = "Please Enter Valid Item Details.";

        invoiceMessage.className = "text-danger";

        return;

    }


    // Tax Validation

    if (
        taxInput === "" ||
        !Number.isFinite(taxPercentage) ||
        taxPercentage < 0 ||
        taxPercentage > 100
    ) {

        invoiceMessage.textContent = "Invalid Tax Percentage.";

        invoiceMessage.className = "text-danger";

        return;

    }


    // Payment Validation

    if (
        advanceInput === "" ||
        !Number.isFinite(advancePaid) ||
        !Number.isFinite(grandTotal) ||
        advancePaid < 0 ||
        advancePaid > grandTotal
    ) {

        invoiceMessage.textContent = "Invalid Advance Payment Amount.";

        invoiceMessage.className = "text-danger";

        return;

    }


    // Invoice Data

    const invoiceData = {

        invoice_number: invoiceNumber,

        customer_id: Number(customerId),

        invoice_date: invoiceDate,

        tax_percentage: taxPercentage,

        advance_paid: advancePaid,

        items: items

    };


    // Validate Invoice JSON Data

    if (
        !invoiceData ||
        typeof invoiceData !== "object" ||
        Array.isArray(invoiceData) ||
        !invoiceData.invoice_number ||
        !Number.isInteger(invoiceData.customer_id) ||
        invoiceData.customer_id <= 0 ||
        !isValidInvoiceDate(invoiceData.invoice_date) ||
        !Array.isArray(invoiceData.items) ||
        invoiceData.items.length === 0
    ) {

        invoiceMessage.textContent = "Invalid Invoice Data.";

        invoiceMessage.className = "text-danger";

        return;

    }


    // Prevent Double Submission

    saveInvoiceBtn.disabled = true;

    saveInvoiceBtn.textContent = "Saving...";


    try {

        // Save Invoice Using Supabase RPC

        const { data, error } = await supabaseClient
            .rpc("save_invoice", {
                p_invoice: invoiceData
            });


        if (error) {

            console.log(error.message);

            invoiceMessage.textContent = error.message;

            invoiceMessage.className = "text-danger";


            saveInvoiceBtn.disabled = false;

            saveInvoiceBtn.textContent = "Save Invoice";

            return;

        }


        // Success Message

        invoiceMessage.textContent = "Invoice Saved Successfully!";

        invoiceMessage.className = "text-success";

        saveInvoiceBtn.textContent = "Invoice Saved";


    } catch (error) {

        console.log(error);

        invoiceMessage.textContent = "Something Went Wrong. Please Try Again.";

        invoiceMessage.className = "text-danger";

        saveInvoiceBtn.disabled = false;

        saveInvoiceBtn.textContent = "Save Invoice";

    }

}


// Initialize Create Invoice Page

async function initializeCreateInvoicePage() {

    // Wait Until Admin Access Check Completes

    const allowed = await window.pageAccessPromise;

    if (!allowed) {
        return;
    }


    // Customer Selection Event

    const customerSelect = document.getElementById("customerSelect");

    if (customerSelect) {

        customerSelect.addEventListener("change", showCustomerDetails);

    }


    // Add Item Button

    const addItemBtn = document.getElementById("addItemBtn");

    if (addItemBtn) {

        addItemBtn.addEventListener("click", function() {

            addInvoiceItem();

        });

    }


    // Tax Calculation Event

    const taxPercentage = document.getElementById("taxPercentage");

    if (taxPercentage) {

        taxPercentage.addEventListener("input", calculateInvoiceTotal);

    }


    // Advance Payment Calculation Event

    const advancePaid = document.getElementById("advancePaid");

    if (advancePaid) {

        advancePaid.addEventListener("input", calculateInvoiceTotal);

    }


    // Save Invoice Button

    const saveInvoiceBtn = document.getElementById("saveInvoiceBtn");

    if (saveInvoiceBtn) {

        saveInvoiceBtn.addEventListener("click", function() {

            saveInvoice();

        });

    }


    // Load Invoice Information

    await getCustomers();

    await generateInvoiceNumber();

    setInvoiceDate();

    calculateInvoiceTotal();

}


// Run Create Invoice Management

initializeCreateInvoicePage();


// ==========================================
// END CREATE INVOICE MANAGEMENT
// ==========================================
