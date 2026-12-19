
// Create Invoice Management


// Get All Customers

async function getCustomers() {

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

document.getElementById("customerSelect").addEventListener("change", async function() {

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

});


// Generate Invoice Number

async function generateInvoiceNumber() {

    const { data, error } = await supabaseClient
        .rpc("generate_invoice_number");

    if (error) {
        console.log(error.message);
        return;
    }

    document.getElementById("invoiceNumber").value = data;

}


// Set Today's Date

function setInvoiceDate() {

    const today = new Date();

    const formattedDate = today.toISOString().split("T")[0];

    document.getElementById("invoiceDate").value = formattedDate;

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

    const today = new Date().toISOString().split("T")[0];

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


// Add Item Button

document.getElementById("addItemBtn").addEventListener("click", function() {

    addInvoiceItem();

});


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


// Tax Calculation

document.getElementById("taxPercentage").addEventListener("input", calculateInvoiceTotal);


// Advance Payment Calculation

document.getElementById("advancePaid").addEventListener("input", calculateInvoiceTotal);


// Save Invoice

async function saveInvoice() {

    const invoiceMessage = document.getElementById("invoiceMessage");
    const saveInvoiceBtn = document.getElementById("saveInvoiceBtn");

    invoiceMessage.textContent = "";
    invoiceMessage.className = "";

    const customerId = document.getElementById("customerSelect").value;
    const invoiceNumber = document.getElementById("invoiceNumber").value;
    const invoiceDate = document.getElementById("invoiceDate").value;

    const taxPercentage = Number(
        document.getElementById("taxPercentage").value
    ) || 0;

    const advancePaid = Number(
        document.getElementById("advancePaid").value
    ) || 0;

    const grandTotal = Number(
        document.getElementById("grandTotal").value
    ) || 0;


    // Customer Validation

    if (!customerId) {

        invoiceMessage.textContent = "Please Select Customer.";
        invoiceMessage.className = "text-danger";

        return;

    }


    // Invoice Date Validation

    if (!invoiceDate) {

        invoiceMessage.textContent = "Please Select Invoice Date.";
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

        const quantity = Number(row.querySelector(".itemQuantity").value);

        const rate = Number(row.querySelector(".itemRate").value);

        if (
            !description ||
            !itemDate ||
            !Number.isFinite(quantity) ||
            !Number.isFinite(rate) ||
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


    // Payment Validation

    if (advancePaid < 0 || advancePaid > grandTotal) {

        invoiceMessage.textContent = "Invalid Advance Payment Amount.";
        invoiceMessage.className = "text-danger";

        return;

    }


    // Prevent Double Submission

    saveInvoiceBtn.disabled = true;
    saveInvoiceBtn.textContent = "Saving...";


    // Invoice Data

    const invoiceData = {

        invoice_number: invoiceNumber,
        customer_id: Number(customerId),
        invoice_date: invoiceDate,
        tax_percentage: taxPercentage,
        advance_paid: advancePaid,
        items: items

    };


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

}


// Save Invoice Button

document.getElementById("saveInvoiceBtn").addEventListener("click", function() {

    saveInvoice();

});


// Run Invoice Information

getCustomers();

generateInvoiceNumber();

setInvoiceDate();

calculateInvoiceTotal();
