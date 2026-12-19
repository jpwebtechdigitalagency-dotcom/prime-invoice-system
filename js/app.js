
// ==========================================
// PRIME INVOICE SYSTEM
// ==========================================


// ==========================================
// SECTION 1: ADMIN AUTHENTICATION
// ==========================================

// Check Admin Access

async function checkAdminAccess() {

    const { data: { session }, error } =
        await supabaseClient.auth.getSession();

    if (error || !session) {

        window.location.replace("login.html");

        return false;

    }


    // Check Admin Permission

    const { data: isAdmin, error: adminError } =
        await supabaseClient.rpc("is_app_admin");

    if (adminError || !isAdmin) {

        await supabaseClient.auth.signOut({
            scope: "global"
        });

        alert("Access Denied! Admin Only.");

        window.location.replace("login.html");

        return false;

    }


    console.log("Admin Access Granted");

    return true;

}



// ==========================================
// SECTION 2: LOGOUT MANAGEMENT
// ==========================================

// Logout Function

async function logoutUser() {

    const logoutBtn = document.getElementById("logoutBtn");

    if (logoutBtn) {

        logoutBtn.disabled = true;

        logoutBtn.textContent = "Logging Out...";

    }


    try {

        // Destroy Global Session

        const { error } = await supabaseClient.auth.signOut({
            scope: "global"
        });


        if (error) {

            throw error;

        }


        // Redirect To Login Page

        window.location.replace("login.html");

    } catch (error) {

        console.error("Logout Error:", error);

        alert("Logout Failed: " + error.message);

        if (logoutBtn) {

            logoutBtn.disabled = false;

            logoutBtn.textContent = "Logout";

        }

    }

}



// Logout Button Event

(function initializeDashboardLogout() {

    const button = document.getElementById("logoutBtn");

    if (!button) {
        return;
    }

    // Prevent Duplicate Event Listener

    if (button.dataset.logoutBound === "true") {
        return;
    }

    button.dataset.logoutBound = "true";

    button.addEventListener("click", logoutUser);

})();



// ==========================================
// SECTION 3: COMMON HELPER FUNCTIONS
// ==========================================


// Format Amount

function formatAmount(amount) {

    return "₹" + Number(amount || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

}



// Format Date For Database

function formatDateForDatabase(date) {

    const year = date.getFullYear();

    const month = String(date.getMonth() + 1).padStart(2, "0");

    const day = String(date.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;

}



// ==========================================
// SECTION 4: USER WELCOME MESSAGE
// ==========================================

// Load Logged In User Full Name

async function loadWelcomeUser() {

    const welcomeUserName = document.getElementById("welcomeUserName");

    if (!welcomeUserName) return;


    const {
        data: { user },
        error
    } = await supabaseClient.auth.getUser();


    if (error || !user) {

        console.error("User Details Error:", error);

        return;

    }


    // Get Full Name From Supabase User Metadata

    const fullName = user.user_metadata?.full_name;


    // Display Full Name

    welcomeUserName.textContent = fullName || "Admin";

}



// ==========================================
// SECTION 5: DASHBOARD COUNT CARDS
// ==========================================


// Get Total Invoices

async function getTotalInvoices() {

    const { count, error } = await supabaseClient
        .from("invoices")
        .select("*", {
            count: "exact",
            head: true
        });


    if (error) {

        console.log(error.message);

        return;

    }


    const totalInvoices = document.getElementById("totalInvoices");

    if (totalInvoices) {

        totalInvoices.textContent = count || 0;

    }

}



// Get Total Customers

async function getTotalCustomers() {

    const { count, error } = await supabaseClient
        .from("customers")
        .select("*", {
            count: "exact",
            head: true
        });


    if (error) {

        console.log(error.message);

        return;

    }


    const totalCustomers = document.getElementById("totalCustomers");

    if (totalCustomers) {

        totalCustomers.textContent = count || 0;

    }

}



// Get Total Amount Received

async function getAmountReceived() {

    const { data, error } = await supabaseClient
        .from("payments")
        .select("amount");


    if (error) {

        console.log(error.message);

        return;

    }


    let totalAmount = 0;

    data.forEach(function(payment) {

        totalAmount += Number(payment.amount) || 0;

    });


    const amountReceived = document.getElementById("amountReceived");

    if (amountReceived) {

        amountReceived.textContent = formatAmount(totalAmount);

    }

}



// Get Total Pending Amount

async function getPendingAmount() {

    const { data, error } = await supabaseClient
        .from("invoices")
        .select("balance_due");


    if (error) {

        console.log(error.message);

        return;

    }


    let totalPending = 0;

    data.forEach(function(invoice) {

        totalPending += Number(invoice.balance_due) || 0;

    });


    const pendingAmount = document.getElementById("pendingAmount");

    if (pendingAmount) {

        pendingAmount.textContent = formatAmount(totalPending);

    }

}



// ==========================================
// SECTION 6: MONTHLY SUMMARY
// ==========================================


// Get Current Month Date Range

function getCurrentMonthDateRange() {

    const today = new Date();

    const year = today.getFullYear();

    const month = today.getMonth();


    const startDate = formatDateForDatabase(
        new Date(year, month, 1)
    );


    const endDate = formatDateForDatabase(
        new Date(year, month + 1, 1)
    );


    return {
        startDate,
        endDate
    };

}



// Get This Month Summary

async function getThisMonthSummary() {

    const thisMonthInvoices = document.getElementById("thisMonthInvoices");

    const thisMonthReceived = document.getElementById("thisMonthReceived");

    const thisMonthPending = document.getElementById("thisMonthPending");


    if (
        !thisMonthInvoices &&
        !thisMonthReceived &&
        !thisMonthPending
    ) {

        return;

    }


    const { startDate, endDate } = getCurrentMonthDateRange();



    // This Month Invoices

    const { count, error: invoiceError } = await supabaseClient
        .from("invoices")
        .select("*", {
            count: "exact",
            head: true
        })
        .gte("invoice_date", startDate)
        .lt("invoice_date", endDate);


    if (invoiceError) {

        console.log(invoiceError.message);

    } else if (thisMonthInvoices) {

        thisMonthInvoices.textContent = count || 0;

    }



    // This Month Received

    const { data: payments, error: paymentError } = await supabaseClient
        .from("payments")
        .select("amount")
        .gte("payment_date", startDate)
        .lt("payment_date", endDate);


    if (paymentError) {

        console.log(paymentError.message);

    } else if (thisMonthReceived) {

        let receivedAmount = 0;

        payments.forEach(function(payment) {

            receivedAmount += Number(payment.amount) || 0;

        });

        thisMonthReceived.textContent = formatAmount(receivedAmount);

    }



    // This Month Pending

    const { data: invoices, error: pendingError } = await supabaseClient
        .from("invoices")
        .select("balance_due")
        .gte("invoice_date", startDate)
        .lt("invoice_date", endDate);


    if (pendingError) {

        console.log(pendingError.message);

    } else if (thisMonthPending) {

        let pendingAmount = 0;

        invoices.forEach(function(invoice) {

            pendingAmount += Number(invoice.balance_due) || 0;

        });

        thisMonthPending.textContent = formatAmount(pendingAmount);

    }

}



// ==========================================
// SECTION 7: DASHBOARD HELPER FUNCTIONS
// ==========================================


// Create Dashboard Card Field

function createDashboardField(
    labelText,
    valueText,
    className = "overdue-details-box"
) {

    const field = document.createElement("div");

    field.className = className;


    const label = document.createElement("label");

    label.textContent = labelText;


    const value = document.createElement("h4");

    value.textContent = valueText;


    field.appendChild(label);

    field.appendChild(value);


    return field;

}



// Create Dashboard Card

function createDashboardCard() {

    const card = document.createElement("div");

    card.className = "overdue-card";


    const body = document.createElement("div");

    body.className = "overdue-body";


    card.appendChild(body);


    return {
        card,
        body
    };

}



// Display Dashboard Empty Message

function showDashboardEmptyMessage(container, message) {

    container.innerHTML = "";


    const emptyMessage = document.createElement("div");

    emptyMessage.className = "overdue-not-found";


    const heading = document.createElement("h4");

    heading.textContent = message;


    emptyMessage.appendChild(heading);

    container.appendChild(emptyMessage);

}



// ==========================================
// SECTION 8: OVERDUE INVOICES
// ==========================================


// Get Overdue Invoices

async function getOverdueInvoices() {

    const overdueInvoices = document.getElementById("overdueInvoices");

    if (!overdueInvoices) {

        return;

    }


    overdueInvoices.innerHTML = "";


    // Calculate 7 Days Before Today

    const today = new Date();

    const cutoffDate = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate() - 7
    );


    const cutoffDateString = formatDateForDatabase(cutoffDate);



    // Get Unpaid Invoices Older Than 7 Days

    const { data, error } = await supabaseClient
        .from("invoices")
        .select(`
            invoice_number,
            invoice_date,
            total_amount,
            balance_due,
            customers (
                customer_name
            )
        `)
        .gt("balance_due", 0)
        .not("invoice_date", "is", null)
        .lte("invoice_date", cutoffDateString)
        .order("invoice_date", {
            ascending: true
        });


    if (error) {

        console.log(error.message);

        showDashboardEmptyMessage(
            overdueInvoices,
            "Unable To Load Overdue Invoices"
        );

        return;

    }


    if (!data || data.length === 0) {

        showDashboardEmptyMessage(
            overdueInvoices,
            "No Overdue Invoices Found"
        );

        return;

    }



    // Display Overdue Invoices

    data.forEach(function(invoice) {


        // Calculate Days Overdue

        const invoiceDateParts = invoice.invoice_date.split("-");

        const invoiceDate = Date.UTC(
            Number(invoiceDateParts[0]),
            Number(invoiceDateParts[1]) - 1,
            Number(invoiceDateParts[2])
        );


        const todayDate = Date.UTC(
            today.getFullYear(),
            today.getMonth(),
            today.getDate()
        );


        const totalDays = Math.floor(
            (todayDate - invoiceDate) / (1000 * 60 * 60 * 24)
        );


        const daysOverdue = totalDays - 7;



        // Create Invoice Card

        const { card, body } = createDashboardCard();


        const customerField = createDashboardField(
            "Customer Name",
            invoice.customers?.customer_name || "N/A",
            "overdue-box"
        );


        const firstDetails = document.createElement("div");

        firstDetails.className = "overdue-details";


        firstDetails.appendChild(
            createDashboardField(
                "Invoice Number",
                invoice.invoice_number || "N/A"
            )
        );


        firstDetails.appendChild(
            createDashboardField(
                "Invoice Date",
                invoice.invoice_date || "N/A"
            )
        );


        const secondDetails = document.createElement("div");

        secondDetails.className = "overdue-details";


        secondDetails.appendChild(
            createDashboardField(
                "Days Overdue",
                daysOverdue + " Days"
            )
        );


        secondDetails.appendChild(
            createDashboardField(
                "Balance Due",
                formatAmount(invoice.balance_due)
            )
        );


        body.appendChild(customerField);

        body.appendChild(firstDetails);

        body.appendChild(secondDetails);


        overdueInvoices.appendChild(card);

    });

}



// ==========================================
// SECTION 9: TOP CUSTOMERS
// ==========================================


// Get Top 5 Customers

async function getTopCustomers() {

    const topCustomers = document.getElementById("topCustomers");

    if (!topCustomers) {

        return;

    }


    topCustomers.innerHTML = "";



    // Get All Invoice Records

    const { data, error } = await supabaseClient
        .from("invoices")
        .select(`
            customer_id,
            total_amount,
            customers (
                customer_name
            )
        `);


    if (error) {

        console.log(error.message);

        showDashboardEmptyMessage(
            topCustomers,
            "Unable To Load Top Customers"
        );

        return;

    }


    if (!data || data.length === 0) {

        showDashboardEmptyMessage(
            topCustomers,
            "No Top 5 Customers"
        );

        return;

    }



    // Group Invoices By Customer

    const customerSummary = {};


    data.forEach(function(invoice) {

        const customerId = invoice.customer_id;

        const customerName = invoice.customers?.customer_name;


        if (!customerId || !customerName) {

            return;

        }


        if (!customerSummary[customerId]) {

            customerSummary[customerId] = {

                customerName: customerName,

                totalInvoices: 0,

                totalAmount: 0

            };

        }


        customerSummary[customerId].totalInvoices++;

        customerSummary[customerId].totalAmount +=
            Number(invoice.total_amount) || 0;

    });



    // Sort Customers By Total Invoice Amount

    const customerList = Object.values(customerSummary);

    customerList.sort(function(a, b) {

        return b.totalAmount - a.totalAmount;

    });



    // Get Top 5 Customers

    const topFiveCustomers = customerList.slice(0, 5);


    if (topFiveCustomers.length === 0) {

        showDashboardEmptyMessage(
            topCustomers,
            "No Top 5 Customers"
        );

        return;

    }



    // Display Top 5 Customer Cards

    topFiveCustomers.forEach(function(customer) {

        const { card, body } = createDashboardCard();


        const customerField = createDashboardField(
            "Customer Name",
            customer.customerName,
            "overdue-box"
        );


        const details = document.createElement("div");

        details.className = "overdue-details";


        details.appendChild(
            createDashboardField(
                "Total Invoices",
                String(customer.totalInvoices)
            )
        );


        details.appendChild(
            createDashboardField(
                "Total Amount",
                formatAmount(customer.totalAmount)
            )
        );


        body.appendChild(customerField);

        body.appendChild(details);


        topCustomers.appendChild(card);

    });

}



// ==========================================
// SECTION 10: RECENT INVOICES
// ==========================================


// Get Recent Invoices

async function getRecentInvoices() {

    const recentInvoices = document.getElementById("recentInvoices");

    if (!recentInvoices) {

        return;

    }


    recentInvoices.innerHTML = "";



    // Fetch Recent Invoices

    const { data, error } = await supabaseClient
        .from("invoices")
        .select(`
            invoice_number,
            invoice_date,
            total_amount,
            balance_due,
            customers (
                customer_name
            )
        `)
        .order("created_at", {
            ascending: false
        })
        .limit(5);


    if (error) {

        console.log(error.message);

        showDashboardEmptyMessage(
            recentInvoices,
            "Unable To Load Recent Invoices"
        );

        return;

    }


    if (!data || data.length === 0) {

        showDashboardEmptyMessage(
            recentInvoices,
            "No Recent Invoices"
        );

        return;

    }



    // Display Recent Invoice Cards

    data.forEach(function(invoice) {

        let status = "Unpaid";

        let statusClass = "unpaid-red";


        if (Number(invoice.balance_due) <= 0) {

            status = "Paid";

            statusClass = "paid-green";

        } else if (
            Number(invoice.balance_due) < Number(invoice.total_amount)
        ) {

            status = "Partial";

            statusClass = "unpaid-orange";

        }



        const { card, body } = createDashboardCard();


        const customerField = createDashboardField(
            "Customer Name",
            invoice.customers?.customer_name || "N/A",
            "overdue-box"
        );


        const firstDetails = document.createElement("div");

        firstDetails.className = "overdue-details";


        firstDetails.appendChild(
            createDashboardField(
                "Invoice Number",
                invoice.invoice_number || "N/A"
            )
        );


        firstDetails.appendChild(
            createDashboardField(
                "Invoice Date",
                invoice.invoice_date || "N/A"
            )
        );


        const secondDetails = document.createElement("div");

        secondDetails.className = "overdue-details";


        secondDetails.appendChild(
            createDashboardField(
                "Total Amount",
                formatAmount(invoice.total_amount)
            )
        );


        const statusField = document.createElement("div");

        statusField.className = "overdue-details-box";


        const statusLabel = document.createElement("label");

        statusLabel.textContent = "Status";


        const statusValue = document.createElement("small");

        statusValue.className = statusClass;

        statusValue.textContent = status;


        statusField.appendChild(statusLabel);

        statusField.appendChild(statusValue);


        secondDetails.appendChild(statusField);


        body.appendChild(customerField);

        body.appendChild(firstDetails);

        body.appendChild(secondDetails);


        recentInvoices.appendChild(card);

    });

}



// ==========================================
// SECTION 11: DASHBOARD INITIALIZATION
// ==========================================


// Load Dashboard

async function loadDashboard() {

    const hasDashboard = document.getElementById("totalInvoices");

    if (!hasDashboard) {

        return;

    }


    // Load Dashboard Data

    await getTotalInvoices();

    await getTotalCustomers();

    await getAmountReceived();

    await getPendingAmount();

    await getThisMonthSummary();

    await getOverdueInvoices();

    await getTopCustomers();

    await getRecentInvoices();

}



// ==========================================
// SECTION 12: APPLICATION INITIALIZATION
// ==========================================


// Run Security Check First

async function initializeApp() {

    // Check Admin Access

    const isAdmin = await checkAdminAccess();

    if (!isAdmin) {

        return;

    }


    // Load Logged In Admin Full Name

    await loadWelcomeUser();


    // Load Dashboard

    await loadDashboard();

}



// Start Application

initializeApp();


// ==========================================
// END OF PRIME INVOICE SYSTEM
// ==========================================
