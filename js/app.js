
// ==========================================
// PRIME INVOICE SYSTEM
// ==========================================


// ==========================================
// SECTION 1: ADMIN AUTHENTICATION
// ==========================================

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

        sessionStorage.setItem(
            "appToastMessage",
            "Access Denied! Admin Only."
        );

        sessionStorage.setItem("appToastType", "error");

        window.location.replace("login.html");

        return false;

    }


    console.log("Admin Access Granted");

    return true;

}



// ==========================================
// SECTION 2: GLOBAL TOAST NOTIFICATION
// ==========================================

window.showToast = function(message, type = "info") {

    let toastContainer = document.querySelector(".toast-container");

    if (!toastContainer) {

        toastContainer = document.createElement("div");

        toastContainer.className = "toast-container";

        document.body.appendChild(toastContainer);

    }


    const allowedTypes = [
        "success",
        "error",
        "warning",
        "info"
    ];

    if (!allowedTypes.includes(type)) {

        type = "info";

    }


    const toast = document.createElement("div");

    toast.className = `app-toast ${type}`;


    const toastMessage = document.createElement("div");

    toastMessage.className = "app-toast-message";

    toastMessage.textContent = message;


    const closeButton = document.createElement("button");

    closeButton.className = "app-toast-close";

    closeButton.type = "button";

    closeButton.textContent = "×";

    closeButton.setAttribute(
        "aria-label",
        "Close notification"
    );


    toast.appendChild(toastMessage);

    toast.appendChild(closeButton);

    toastContainer.appendChild(toast);


    let toastRemoved = false;

    function removeToast() {

        if (toastRemoved || !toast.parentElement) return;

        toastRemoved = true;

        toast.classList.add("hide");

        setTimeout(function() {

            toast.remove();

            if (
                toastContainer &&
                toastContainer.children.length === 0
            ) {

                toastContainer.remove();

            }

        }, 300);

    }


    closeButton.addEventListener("click", removeToast);

    setTimeout(removeToast, 4000);

};



// ==========================================
// SECTION 3: GLOBAL CUSTOM CONFIRMATION MODAL
// ==========================================

window.showConfirm = function(
    message,
    title = "Confirmation",
    confirmText = "Confirm"
) {

    return new Promise(function(resolve) {

        // Prevent Multiple Modals

        const existingModal = document.querySelector(
            ".app-confirm-overlay"
        );

        if (existingModal) {

            resolve(false);

            return;

        }


        // Create Overlay

        const overlay = document.createElement("div");

        overlay.className = "app-confirm-overlay";


        // Create Modal

        const modal = document.createElement("div");

        modal.className = "app-confirm-modal";


        // Modal Title

        const heading = document.createElement("h3");

        heading.textContent = title;


        // Modal Message

        const description = document.createElement("p");

        description.textContent = message;


        // Buttons Container

        const buttons = document.createElement("div");

        buttons.className = "app-confirm-buttons";


        // Cancel Button

        const cancelButton = document.createElement("button");

        cancelButton.type = "button";

        cancelButton.className = "app-confirm-cancel";

        cancelButton.textContent = "Cancel";


        // Confirm Button

        const confirmButton = document.createElement("button");

        confirmButton.type = "button";

        confirmButton.className = "app-confirm-submit";

        confirmButton.textContent = confirmText;


        // Append Elements

        buttons.appendChild(cancelButton);

        buttons.appendChild(confirmButton);

        modal.appendChild(heading);

        modal.appendChild(description);

        modal.appendChild(buttons);

        overlay.appendChild(modal);

        document.body.appendChild(overlay);


        let completed = false;


        // Close Modal

        function closeModal(result) {

            if (completed) return;

            completed = true;

            document.removeEventListener(
                "keydown",
                handleEscape
            );

            overlay.remove();

            resolve(result);

        }


        // Cancel Event

        cancelButton.addEventListener("click", function() {

            closeModal(false);

        });


        // Confirm Event

        confirmButton.addEventListener("click", function() {

            closeModal(true);

        });


        // Outside Click

        overlay.addEventListener("click", function(event) {

            if (event.target === overlay) {

                closeModal(false);

            }

        });


        // Escape Key

        function handleEscape(event) {

            if (event.key === "Escape") {

                closeModal(false);

            }

        }

        document.addEventListener("keydown", handleEscape);


        // Focus Confirm Button

        confirmButton.focus();

    });

};



// ==========================================
// SECTION 4: LOGOUT MANAGEMENT
// ==========================================

async function logoutUser() {

    const confirmed = await window.showConfirm(
        "Are you sure you want to logout?",
        "Logout Confirmation",
        "Logout"
    );

    if (!confirmed) return;


    const logoutBtn = document.getElementById("logoutBtn");

    if (logoutBtn) {

        logoutBtn.disabled = true;

        logoutBtn.textContent = "Logging Out...";

    }


    try {

        const { error } = await supabaseClient.auth.signOut({
            scope: "global"
        });


        if (error) {

            throw error;

        }


        window.location.replace("login.html");

    } catch (error) {

        console.error("Logout Error:", error);

        window.showToast(
            "Logout Failed: " + error.message,
            "error"
        );


        if (logoutBtn) {

            logoutBtn.disabled = false;

            logoutBtn.textContent = "Logout";

        }

    }

}



// Logout Button Event

(function initializeDashboardLogout() {

    const button = document.getElementById("logoutBtn");

    if (!button) return;


    if (button.dataset.logoutBound === "true") return;

    button.dataset.logoutBound = "true";

    button.addEventListener("click", logoutUser);

})();



// ==========================================
// SECTION 5: COMMON HELPER FUNCTIONS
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
// SECTION 6: USER WELCOME MESSAGE
// ==========================================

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


    const fullName = user.user_metadata?.full_name;

    welcomeUserName.textContent = fullName || "Admin";

}



// ==========================================
// SECTION 7: DASHBOARD COUNT CARDS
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
// SECTION 8: MONTHLY SUMMARY
// ==========================================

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
// SECTION 9: DASHBOARD HELPER FUNCTIONS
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
// SECTION 10: OVERDUE INVOICES
// ==========================================

async function getOverdueInvoices() {

    const overdueInvoices = document.getElementById("overdueInvoices");

    if (!overdueInvoices) return;


    overdueInvoices.innerHTML = "";


    const today = new Date();

    const cutoffDate = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate() - 7
    );


    const cutoffDateString = formatDateForDatabase(cutoffDate);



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



    data.forEach(function(invoice) {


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
// SECTION 11: TOP CUSTOMERS
// ==========================================

async function getTopCustomers() {

    const topCustomers = document.getElementById("topCustomers");

    if (!topCustomers) return;


    topCustomers.innerHTML = "";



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



    const customerSummary = {};


    data.forEach(function(invoice) {

        const customerId = invoice.customer_id;

        const customerName = invoice.customers?.customer_name;


        if (!customerId || !customerName) return;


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



    const customerList = Object.values(customerSummary);

    customerList.sort(function(a, b) {

        return b.totalAmount - a.totalAmount;

    });



    const topFiveCustomers = customerList.slice(0, 5);


    if (topFiveCustomers.length === 0) {

        showDashboardEmptyMessage(
            topCustomers,
            "No Top 5 Customers"
        );

        return;

    }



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
// SECTION 12: RECENT INVOICES
// ==========================================

async function getRecentInvoices() {

    const recentInvoices = document.getElementById("recentInvoices");

    if (!recentInvoices) return;


    recentInvoices.innerHTML = "";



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
// SECTION 13: DASHBOARD INITIALIZATION
// ==========================================

async function loadDashboard() {

    const hasDashboard = document.getElementById("totalInvoices");

    if (!hasDashboard) return;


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
// SECTION 14: APPLICATION INITIALIZATION
// ==========================================

async function initializeApp() {

    // Login Page Should Not Run Admin Authentication

    const isLoginPage =
        window.location.pathname.endsWith("/login.html") ||
        window.location.pathname.endsWith("login.html");

    if (isLoginPage) return;


    // Pages Without Dashboard Or Admin Protection
    // Still Have Access To Global Toast And Modal

    const hasDashboard =
        document.getElementById("totalInvoices");

    const hasAdminPage =
        document.getElementById("companySettingsForm") ||
        document.getElementById("customerTableBody") ||
        document.getElementById("invoiceTableBody") ||
        document.getElementById("createInvoiceForm") ||
        document.getElementById("viewInvoiceDetails");

    if (!hasDashboard && !hasAdminPage) return;


    const isAdmin = await checkAdminAccess();

    if (!isAdmin) return;


    await loadWelcomeUser();

    await loadDashboard();

}



// ==========================================
// GLOBAL TOAST MESSAGE FROM REDIRECT
// ==========================================

(function showRedirectToast() {

    const message = sessionStorage.getItem("appToastMessage");

    const type = sessionStorage.getItem("appToastType") || "info";

    if (!message) return;


    sessionStorage.removeItem("appToastMessage");

    sessionStorage.removeItem("appToastType");


    window.showToast(message, type);

})();



// ==========================================
// START APPLICATION
// ==========================================

initializeApp();


// ==========================================
// END OF PRIME INVOICE SYSTEM
// ==========================================
