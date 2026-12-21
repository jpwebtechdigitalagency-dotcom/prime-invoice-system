
// ==========================================
// PRIME INVOICE SYSTEM
// CUSTOMER MANAGEMENT
// ==========================================


// ==========================================
// SECTION 1: PAGINATION SETTINGS
// ==========================================

let rowsPerPage = 10;

let currentPage = 1;


// ==========================================
// SECTION 2: STORE CUSTOMER DATA
// ==========================================

let editingCustomerId = null;

let allCustomers = [];

let filteredCustomers = [];


// ==========================================
// SECTION 3: GET CUSTOMER ID FROM URL
// ==========================================

const urlParams = new URLSearchParams(window.location.search);

const customerId = urlParams.get("id");


// ==========================================
// GLOBAL TOAST HELPER
// ==========================================

function showCustomerToast(message, type = "info") {

    if (typeof window.showToast === "function") {

        window.showToast(message, type);

    } else {

        console.log("Toast Function Not Available:", message);

    }

}


// ==========================================
// SECTION 4: CUSTOMER FORM
// ==========================================

const customerForm = document.getElementById("customerForm");


// Add / Update Customer

async function handleCustomerFormSubmit(event) {

    event.preventDefault();

    const customerName = document.getElementById("customerName").value.trim();

    const customerEmail = document.getElementById("customerEmail").value.trim();

    const customerPhone = document.getElementById("customerPhone").value.trim();

    const customerAddress = document.getElementById("customerAddress").value.trim();

    const customerMessage = document.getElementById("customerMessage");

    const saveButton = document.getElementById("saveCustomerBtn");


    saveButton.disabled = true;

    saveButton.textContent = "Saving...";


    try {

        let result;


        if (editingCustomerId === null) {

            // Add New Customer

            result = await supabaseClient
                .from("customers")
                .insert({
                    customer_name: customerName,
                    email: customerEmail || null,
                    phone: customerPhone || null,
                    address: customerAddress || null
                });

        } else {

            // Update Existing Customer

            result = await supabaseClient
                .from("customers")
                .update({
                    customer_name: customerName,
                    email: customerEmail || null,
                    phone: customerPhone || null,
                    address: customerAddress || null
                })
                .eq("id", editingCustomerId);

        }


        const { error } = result;


        if (error) {
            throw error;
        }


        // Store Success Message For Customers Page

        if (editingCustomerId === null) {

            sessionStorage.setItem(
                "customerToastMessage",
                "Customer Added Successfully!"
            );

        } else {

            sessionStorage.setItem(
                "customerToastMessage",
                "Customer Updated Successfully!"
            );

        }


        // Redirect To Customers Page

        window.location.href = "customers.html";


    } catch (error) {

        console.error("Customer Save Error:", error.message);


        // Show Error Toast

        showCustomerToast(error.message, "error");


        if (customerMessage) {

            customerMessage.textContent = "";

            customerMessage.className = "";

        }


        saveButton.disabled = false;

        saveButton.textContent = editingCustomerId === null
            ? "Save Customer"
            : "Update Customer";

    }

}



// ==========================================
// SECTION 5: GET ALL CUSTOMERS
// ==========================================

async function getCustomers() {

    const customerList = document.getElementById("customerList");

    if (!customerList) {
        return;
    }


    customerList.innerHTML = `
        <tr>
            <td colspan="6" class="text-center">
                Loading Customers...
            </td>
        </tr>
    `;


    const { data, error } = await supabaseClient
        .from("customers")
        .select("*")
        .order("id", { ascending: false });


    if (error) {

        console.error("Load Customers Error:", error.message);

        customerList.innerHTML = `
            <tr>
                <td colspan="6" class="text-center text-danger">
                    Unable to load customers.
                </td>
            </tr>
        `;


        showCustomerToast("Unable to load customers.", "error");

        return;

    }


    allCustomers = data || [];

    searchCustomers();

}



// ==========================================
// SECTION 6: DISPLAY CUSTOMERS
// ==========================================

function displayCustomers(customers) {

    const customerList = document.getElementById("customerList");

    if (!customerList) {
        return;
    }


    filteredCustomers = customers;

    currentPage = 1;

    renderCustomerPage();

}



// ==========================================
// SECTION 7: RENDER CURRENT PAGE
// ==========================================

function renderCustomerPage() {

    const customerList = document.getElementById("customerList");

    if (!customerList) {
        return;
    }


    customerList.innerHTML = "";


    if (filteredCustomers.length === 0) {

        customerList.innerHTML = `
            <tr>
                <td colspan="6" class="text-center">
                    No Customers Found
                </td>
            </tr>
        `;

        displayPagination();

        return;

    }


    // Calculate Pagination

    const startIndex = (currentPage - 1) * rowsPerPage;

    const endIndex = startIndex + rowsPerPage;

    const currentCustomers = filteredCustomers.slice(startIndex, endIndex);


    // Display Customers

    currentCustomers.forEach(function(customer, index) {

        const row = document.createElement("tr");


        // Customer Details

        const values = [

            startIndex + index + 1,
            customer.customer_name,
            customer.email || "N/A",
            customer.phone || "N/A",
            customer.address || "N/A"

        ];


        values.forEach(function(value) {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);

        });


        // Action Column

        const actionCell = document.createElement("td");


        // Edit Button

        const editButton = document.createElement("a");

        editButton.href = "add-customer.html?id=" + customer.id;

        editButton.className = "btn btn-primary btn-sm";

        editButton.textContent = "Edit";

        actionCell.appendChild(editButton);


        // Delete Button

        const deleteButton = document.createElement("button");

        deleteButton.type = "button";

        deleteButton.className = "btn btn-danger btn-sm ms-2";

        deleteButton.textContent = "Delete";


        deleteButton.addEventListener("click", function() {

            deleteCustomer(customer.id);

        });


        actionCell.appendChild(deleteButton);

        row.appendChild(actionCell);

        customerList.appendChild(row);

    });


    displayPagination();

}



// ==========================================
// SECTION 8: DISPLAY PAGINATION
// ==========================================

function displayPagination() {

    const pagination = document.getElementById("pagination");

    if (!pagination) {
        return;
    }


    pagination.innerHTML = "";


    const totalRecords = filteredCustomers.length;

    const totalPages = Math.ceil(totalRecords / rowsPerPage);


    if (totalPages <= 1) {

        if (totalRecords > 0) {

            pagination.textContent = `Showing ${totalRecords} Customers`;

        }

        return;

    }


    // Pagination Information

    const startRecord = (currentPage - 1) * rowsPerPage + 1;

    const endRecord = Math.min(currentPage * rowsPerPage, totalRecords);


    const info = document.createElement("p");

    info.className = "mb-2 text-center";

    info.textContent = `Showing ${startRecord} to ${endRecord} of ${totalRecords} Customers`;

    pagination.appendChild(info);


    // Pagination Buttons Container

    const buttonContainer = document.createElement("div");

    buttonContainer.className = "d-flex flex-wrap justify-content-center gap-2";


    // Previous Button

    const previousButton = document.createElement("button");

    previousButton.type = "button";

    previousButton.className = "btn btn-outline-primary btn-sm";

    previousButton.textContent = "Previous";

    previousButton.disabled = currentPage === 1;


    previousButton.addEventListener("click", function() {

        if (currentPage > 1) {

            currentPage--;

            renderCustomerPage();

        }

    });


    buttonContainer.appendChild(previousButton);


    // Page Number Buttons

    for (let i = 1; i <= totalPages; i++) {

        const pageButton = document.createElement("button");

        pageButton.type = "button";

        pageButton.className = currentPage === i
            ? "btn btn-primary btn-sm"
            : "btn btn-outline-primary btn-sm";

        pageButton.textContent = i;


        pageButton.addEventListener("click", function() {

            currentPage = i;

            renderCustomerPage();

        });


        buttonContainer.appendChild(pageButton);

    }


    // Next Button

    const nextButton = document.createElement("button");

    nextButton.type = "button";

    nextButton.className = "btn btn-outline-primary btn-sm";

    nextButton.textContent = "Next";

    nextButton.disabled = currentPage === totalPages;


    nextButton.addEventListener("click", function() {

        if (currentPage < totalPages) {

            currentPage++;

            renderCustomerPage();

        }

    });


    buttonContainer.appendChild(nextButton);

    pagination.appendChild(buttonContainer);

}



// ==========================================
// SECTION 9: SEARCH CUSTOMER BY NAME
// ==========================================

function searchCustomers() {

    const searchCustomer = document.getElementById("searchCustomer");

    const searchValue = searchCustomer
        ? searchCustomer.value.toLowerCase().trim()
        : "";


    const filteredData = allCustomers.filter(function(customer) {

        return (customer.customer_name || "")
            .toLowerCase()
            .includes(searchValue);

    });


    displayCustomers(filteredData);

}



// ==========================================
// SECTION 10: EDIT CUSTOMER
// ==========================================

async function editCustomer(id) {

    const { data, error } = await supabaseClient
        .from("customers")
        .select("*")
        .eq("id", id)
        .single();


    if (error) {

        console.error("Edit Customer Error:", error.message);

        showCustomerToast("Unable to load customer details.", "error");

        window.location.href = "customers.html";

        return;

    }


    editingCustomerId = id;


    document.getElementById("customerName").value = data.customer_name;

    document.getElementById("customerEmail").value = data.email || "";

    document.getElementById("customerPhone").value = data.phone || "";

    document.getElementById("customerAddress").value = data.address || "";


    // Update Page Title

    document.getElementById("customerPageTitle").textContent = "Edit Customer";


    // Update Button Text

    document.getElementById("saveCustomerBtn").textContent = "Update Customer";

}



// ==========================================
// SECTION 11: DELETE CUSTOMER
// ==========================================

async function deleteCustomer(id) {

    // Custom Confirmation Modal

    if (typeof window.showConfirm !== "function") {

        showCustomerToast(
            "Confirmation system is not available. Please reload the page.",
            "error"
        );

        return;

    }


    const confirmed = await window.showConfirm(
        "Are you sure you want to delete this customer?",
        "Delete Customer",
        "Delete"
    );


    if (!confirmed) {
        return;
    }


    // Check Customer Invoices

    const { count, error: checkError } = await supabaseClient
        .from("invoices")
        .select("*", { count: "exact", head: true })
        .eq("customer_id", id);


    if (checkError) {

        console.error("Customer Invoice Check Error:", checkError.message);

        showCustomerToast("Could not check customer invoices.", "error");

        return;

    }


    if (count > 0) {

        showCustomerToast(
            "This customer has invoices and cannot be deleted.",
            "warning"
        );

        return;

    }


    // Delete Customer

    const { error } = await supabaseClient
        .from("customers")
        .delete()
        .eq("id", id);


    if (error) {

        console.error("Delete Customer Error:", error.message);

        showCustomerToast(error.message, "error");

        return;

    }


    // Success Toast

    showCustomerToast("Customer Deleted Successfully!", "success");


    await getCustomers();

}



// ==========================================
// SECTION 12: CUSTOMER PAGE INITIALIZATION
// ==========================================

async function initializeCustomerPage() {

    // Wait Until Admin Access Check Completes

    const allowed = await window.pageAccessPromise;

    if (!allowed) {
        return;
    }


    // Show Saved Toast Message After Redirect

    const savedToastMessage = sessionStorage.getItem(
        "customerToastMessage"
    );

    if (savedToastMessage) {

        sessionStorage.removeItem("customerToastMessage");

        showCustomerToast(savedToastMessage, "success");

    }


    // Add / Edit Customer Page

    if (customerForm) {

        customerForm.addEventListener("submit", handleCustomerFormSubmit);


        if (customerId) {

            await editCustomer(customerId);

        } else {

            editingCustomerId = null;

        }

    }


    // Search Event

    const searchCustomer = document.getElementById("searchCustomer");

    if (searchCustomer) {

        searchCustomer.addEventListener("input", function() {

            searchCustomers();

        });

    }


    // Customer List Page

    if (document.getElementById("customerList")) {

        await getCustomers();

    }

}



// ==========================================
// SECTION 13: RUN CUSTOMER MANAGEMENT
// ==========================================

initializeCustomerPage();


// ==========================================
// END OF CUSTOMER MANAGEMENT
// ==========================================
