
// ==========================================
// PRIME INVOICE SYSTEM
// INVOICE MANAGEMENT
// ==========================================


// Pagination Settings

const rowsPerPage = 10;

let currentPage = 1;

let allInvoices = [];

let filteredInvoices = [];


// Format Amount

function formatAmount(amount) {

    return "₹" + Number(amount || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

}


// Get Original Advance Payment

function getOriginalAdvancePaid(payments) {

    let advancePaid = 0;

    payments.forEach(function(payment) {

        const paymentMethod = (payment.payment_method || "").toLowerCase();

        if (paymentMethod === "advance") {
            advancePaid += Number(payment.amount) || 0;
        }

    });

    return advancePaid;

}


// Get Invoice Status

function getInvoiceStatus(invoice) {

    const advancePaid = getOriginalAdvancePaid(invoice.payments || []);

    const balanceDue = Number(invoice.balance_due) || 0;

    if (balanceDue <= 0) {

        return "Paid";

    } else if (advancePaid > 0) {

        return "Partial";

    } else {

        return "Unpaid";

    }

}


// Get All Invoices

async function getInvoices() {

    const { data, error } = await supabaseClient
        .from("invoices")
        .select(`
            *,
            customers (
                customer_name
            ),
            payments (
                amount,
                payment_method
            )
        `)
        .order("id", { ascending: false });


    if (error) {

        console.log(error.message);

        window.showToast(
            "Unable to load invoices: " + error.message,
            "error"
        );

        return;

    }


    allInvoices = data || [];

    searchInvoices();

}


// Search and Filter Invoices

function searchInvoices() {

    const searchInput = document.getElementById("searchInvoice");

    const statusInput = document.getElementById("statusFilter");

    const fromDateInput = document.getElementById("fromDate");

    const toDateInput = document.getElementById("toDate");


    const searchValue = searchInput
        ? searchInput.value.trim().toLowerCase()
        : "";

    const selectedStatus = statusInput
        ? statusInput.value
        : "";

    const fromDate = fromDateInput
        ? fromDateInput.value
        : "";

    const toDate = toDateInput
        ? toDateInput.value
        : "";


    filteredInvoices = allInvoices.filter(function(invoice) {


        // Customer Name Filter

        const customerName = (
            invoice.customers?.customer_name || ""
        ).toLowerCase();

        const matchesCustomer = customerName.includes(searchValue);


        // Status Filter

        const status = getInvoiceStatus(invoice);

        const matchesStatus = (
            selectedStatus === "" || status === selectedStatus
        );


        // Invoice Date Filter

        const invoiceDate = invoice.invoice_date || "";

        const matchesFromDate = (
            fromDate === "" || invoiceDate >= fromDate
        );

        const matchesToDate = (
            toDate === "" || invoiceDate <= toDate
        );


        return (
            matchesCustomer &&
            matchesStatus &&
            matchesFromDate &&
            matchesToDate
        );

    });


    currentPage = 1;

    displayInvoices();

}


// Display Invoices

function displayInvoices() {

    const invoiceList = document.getElementById("invoiceList");

    if (!invoiceList) {
        return;
    }


    invoiceList.innerHTML = "";


    if (filteredInvoices.length === 0) {

        invoiceList.innerHTML = `
            <tr>
                <td colspan="9" class="text-center">
                    No Matching Invoices Found
                </td>
            </tr>
        `;

        displayPagination();

        return;

    }


    // Calculate Pagination

    const startIndex = (currentPage - 1) * rowsPerPage;

    const endIndex = startIndex + rowsPerPage;

    const currentInvoices = filteredInvoices.slice(startIndex, endIndex);


    currentInvoices.forEach(function(invoice, index) {

        const row = document.createElement("tr");


        // Original Advance Payment

        const advancePaid = getOriginalAdvancePaid(invoice.payments || []);

        const balanceDue = Number(invoice.balance_due) || 0;


        // Invoice Details

        const values = [

            startIndex + index + 1,
            invoice.invoice_number,
            invoice.customers?.customer_name || "N/A",
            invoice.invoice_date || "N/A",
            formatAmount(invoice.total_amount),
            formatAmount(advancePaid),
            formatAmount(balanceDue)

        ];


        values.forEach(function(value) {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);

        });


        // Invoice Status

        const statusCell = document.createElement("td");

        const status = getInvoiceStatus(invoice);

        statusCell.textContent = status;

        row.appendChild(statusCell);


        // Action Column

        const actionCell = document.createElement("td");


        // View Button

        const viewButton = document.createElement("button");

        viewButton.type = "button";

        viewButton.textContent = "View";

        viewButton.className = "btn btn-primary btn-sm me-1";


        viewButton.addEventListener("click", function() {

            window.location.href = "view-invoice.html?id=" + invoice.id;

        });


        actionCell.appendChild(viewButton);


        // Mark As Paid Button

        if (balanceDue > 0) {

            const paidButton = document.createElement("button");

            paidButton.type = "button";

            paidButton.textContent = "Mark as Paid";

            paidButton.className = "btn btn-success btn-sm me-1";


            paidButton.addEventListener("click", async function() {

                const confirmation = await window.showConfirm(

                    "Are you sure you want to mark this invoice as Paid?\n\n" +
                    "Invoice: " + invoice.invoice_number + "\n" +
                    "Remaining Amount: " + formatAmount(balanceDue),

                    "Mark Invoice as Paid",

                    "Mark as Paid"

                );


                if (!confirmation) {
                    return;
                }


                paidButton.disabled = true;

                paidButton.textContent = "Updating...";


                const { error } = await supabaseClient.rpc(
                    "mark_invoice_paid",
                    {
                        p_invoice_id: invoice.id
                    }
                );


                if (error) {

                    console.log("Payment Update Error:", error.message);

                    window.showToast(
                        "Unable to update payment: " + error.message,
                        "error"
                    );

                    paidButton.disabled = false;

                    paidButton.textContent = "Mark as Paid";

                    return;

                }


                window.showToast(
                    "Invoice Marked as Paid Successfully!",
                    "success"
                );

                await getInvoices();

            });


            actionCell.appendChild(paidButton);

        }


        // Delete Button

        const deleteButton = document.createElement("button");

        deleteButton.type = "button";

        deleteButton.textContent = "Delete";

        deleteButton.className = "btn btn-danger btn-sm";


        deleteButton.addEventListener("click", async function() {

            const confirmation = await window.showConfirm(

                "Are you sure you want to delete this invoice?\n\n" +

                "Invoice: " + invoice.invoice_number + "\n" +

                "Customer: " + (invoice.customers?.customer_name || "N/A") + "\n\n" +

                "This will permanently delete:\n" +
                "1. Invoice Details\n" +
                "2. Invoice Items\n" +
                "3. Payment History\n\n" +

                "This action cannot be undone.",

                "Delete Invoice Confirmation",

                "Delete"

            );


            if (!confirmation) {
                return;
            }


            deleteButton.disabled = true;

            deleteButton.textContent = "Deleting...";


            const { error } = await supabaseClient.rpc(
                "delete_invoice",
                {
                    p_invoice_id: invoice.id
                }
            );


            if (error) {

                console.log("Delete Invoice Error:", error.message);

                window.showToast(
                    "Unable to delete invoice: " + error.message,
                    "error"
                );

                deleteButton.disabled = false;

                deleteButton.textContent = "Delete";

                return;

            }


            window.showToast(
                "Invoice Deleted Successfully!",
                "success"
            );

            await getInvoices();

        });


        actionCell.appendChild(deleteButton);


        // Add Action Column

        row.appendChild(actionCell);


        // Add Row

        invoiceList.appendChild(row);

    });


    displayPagination();

}


// Display Pagination

function displayPagination() {

    const pagination = document.getElementById("pagination");

    if (!pagination) {
        return;
    }


    pagination.innerHTML = "";


    const totalPages = Math.ceil(filteredInvoices.length / rowsPerPage);


    if (filteredInvoices.length === 0) {
        return;
    }


    if (totalPages <= 1) {

        const recordInfo = document.createElement("p");

        recordInfo.className = "text-center mt-2 mb-0";

        recordInfo.textContent =
            "Showing 1 to " + filteredInvoices.length +
            " of " + filteredInvoices.length + " invoices";

        pagination.appendChild(recordInfo);

        return;

    }


    const paginationWrapper = document.createElement("div");

    paginationWrapper.className = "d-flex justify-content-center align-items-center flex-wrap gap-2";


    // Previous Button

    const previousButton = document.createElement("button");

    previousButton.type = "button";

    previousButton.textContent = "Previous";

    previousButton.className = "btn btn-outline-primary btn-sm";

    previousButton.disabled = currentPage === 1;


    previousButton.addEventListener("click", function() {

        if (currentPage > 1) {

            currentPage--;

            displayInvoices();

        }

    });


    paginationWrapper.appendChild(previousButton);


    // Page Number Buttons

    for (let page = 1; page <= totalPages; page++) {

        const pageButton = document.createElement("button");

        pageButton.type = "button";

        pageButton.textContent = page;

        pageButton.className = page === currentPage
            ? "btn btn-primary btn-sm"
            : "btn btn-outline-primary btn-sm";


        pageButton.addEventListener("click", function() {

            currentPage = page;

            displayInvoices();

        });


        paginationWrapper.appendChild(pageButton);

    }


    // Next Button

    const nextButton = document.createElement("button");

    nextButton.type = "button";

    nextButton.textContent = "Next";

    nextButton.className = "btn btn-outline-primary btn-sm";

    nextButton.disabled = currentPage === totalPages;


    nextButton.addEventListener("click", function() {

        if (currentPage < totalPages) {

            currentPage++;

            displayInvoices();

        }

    });


    paginationWrapper.appendChild(nextButton);


    pagination.appendChild(paginationWrapper);


    // Showing Records Information

    const startRecord = (currentPage - 1) * rowsPerPage + 1;

    const endRecord = Math.min(
        currentPage * rowsPerPage,
        filteredInvoices.length
    );


    const recordInfo = document.createElement("p");

    recordInfo.className = "text-center mt-2 mb-0";

    recordInfo.textContent =
        "Showing " + startRecord + " to " + endRecord +
        " of " + filteredInvoices.length + " invoices";


    pagination.appendChild(recordInfo);

}


// Initialize Invoice Page

async function initializeInvoicePage() {

    // Wait Until Admin Access Check Completes

    const allowed = await window.pageAccessPromise;

    if (!allowed) {
        return;
    }


    // Search Customer Event

    const searchInvoice = document.getElementById("searchInvoice");

    if (searchInvoice) {

        searchInvoice.addEventListener("input", function() {

            searchInvoices();

        });

    }


    // Filter Status Event

    const statusFilter = document.getElementById("statusFilter");

    if (statusFilter) {

        statusFilter.addEventListener("change", function() {

            searchInvoices();

        });

    }


    // From Date Event

    const fromDate = document.getElementById("fromDate");

    if (fromDate) {

        fromDate.addEventListener("change", function() {

            searchInvoices();

        });

    }


    // To Date Event

    const toDate = document.getElementById("toDate");

    if (toDate) {

        toDate.addEventListener("change", function() {

            searchInvoices();

        });

    }


    // Create Invoice Button

    const addInvoiceBtn = document.getElementById("addInvoiceBtn");

    if (addInvoiceBtn) {

        addInvoiceBtn.addEventListener("click", function() {

            window.location.href = "create-invoice.html";

        });

    }


    // Load Invoices

    await getInvoices();

}


// Run Invoice Management

initializeInvoicePage();


// ==========================================
// END INVOICE MANAGEMENT
// ==========================================
