
// ==========================================
// PRIME INVOICE SYSTEM
// VIEW INVOICE MANAGEMENT
// ==========================================


// Store Invoice Data

let currentInvoice = null;
let currentItems = [];
let currentPayments = [];
let currentCompany = {};


// ==========================================
// FORMAT AMOUNT
// ==========================================

function formatAmount(amount) {

    return "Rs. " + Number(amount || 0).toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
    });

}


// ==========================================
// GET ORIGINAL ADVANCE PAYMENT
// ==========================================

function getOriginalAdvancePaid() {

    const advancePayments = currentPayments.filter(function(payment) {

        return String(payment.payment_method || "")
            .trim()
            .toLowerCase() === "advance";

    });

    if (advancePayments.length > 0) {

        return advancePayments.reduce(function(total, payment) {
            return total + Number(payment.amount || 0);
        }, 0);

    }

    return Number(currentInvoice?.advance_paid) || 0;

}


// ==========================================
// CONVERT NUMBER INTO WORDS
// ==========================================

function numberToWords(number) {

    const ones = [
        "", "One", "Two", "Three", "Four",
        "Five", "Six", "Seven", "Eight", "Nine",
        "Ten", "Eleven", "Twelve", "Thirteen",
        "Fourteen", "Fifteen", "Sixteen",
        "Seventeen", "Eighteen", "Nineteen"
    ];

    const tens = [
        "", "", "Twenty", "Thirty", "Forty",
        "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"
    ];

    if (number === 0) return "Zero";

    if (number < 20) return ones[number];

    if (number < 100) {
        return tens[Math.floor(number / 10)] +
            (number % 10 ? " " + ones[number % 10] : "");
    }

    if (number < 1000) {
        return ones[Math.floor(number / 100)] +
            " Hundred" +
            (number % 100 ? " " + numberToWords(number % 100) : "");
    }

    if (number < 100000) {
        return numberToWords(Math.floor(number / 1000)) +
            " Thousand" +
            (number % 1000 ? " " + numberToWords(number % 1000) : "");
    }

    if (number < 10000000) {
        return numberToWords(Math.floor(number / 100000)) +
            " Lakh" +
            (number % 100000 ? " " + numberToWords(number % 100000) : "");
    }

    return numberToWords(Math.floor(number / 10000000)) +
        " Crore" +
        (number % 10000000 ? " " + numberToWords(number % 10000000) : "");

}


// ==========================================
// CONVERT AMOUNT INTO WORDS
// ==========================================

function amountToWords(amount) {

    const totalPaise = Math.round(Number(amount || 0) * 100);

    const rupees = Math.floor(totalPaise / 100);

    const paise = totalPaise % 100;

    let words = numberToWords(rupees) + " Rupees";

    if (paise > 0) {
        words += " and " + numberToWords(paise) + " Paise";
    }

    return words + " Only.";

}


// ==========================================
// GET TODAY DATE
// ==========================================

function getTodayDate() {

    const today = new Date();

    const year = today.getFullYear();

    const month = String(today.getMonth() + 1).padStart(2, "0");

    const day = String(today.getDate()).padStart(2, "0");

    return `${year}-${month}-${day}`;

}


// ==========================================
// GET INVOICE ID FROM URL
// ==========================================

const urlParams = new URLSearchParams(window.location.search);

const invoiceId = urlParams.get("id");


// ==========================================
// DISPLAY MESSAGE
// ==========================================

function showMessage(message, type = "success") {

    const invoiceMessage = document.getElementById("invoiceMessage");

    if (!invoiceMessage) return;

    invoiceMessage.textContent = message;

    invoiceMessage.className = "mt-3 " +
        (type === "error" ? "text-danger" : "text-success");

}


// ==========================================
// GET COMPANY DETAILS
// ==========================================

async function getCompanyDetails() {

    const { data, error } = await supabaseClient
        .from("company_settings")
        .select("*")
        .order("updated_at", { ascending: false })
        .limit(1)
        .maybeSingle();

    if (error) {

        console.log("Company Details Error:", error.message);

        return {};

    }

    return data || {};

}


// ==========================================
// UPDATE PAYMENT FORM VISIBILITY
// ==========================================

function updatePaymentFormVisibility() {

    const paymentCard = document.getElementById("addPaymentCard");

    const paymentAmount = document.getElementById("paymentAmount");

    const balanceDue = Number(currentInvoice?.balance_due) || 0;

    if (!paymentCard) return;

    if (balanceDue <= 0) {

        paymentCard.style.display = "none";

    } else {

        paymentCard.style.display = "block";

        if (paymentAmount) {

            paymentAmount.max = balanceDue.toFixed(2);

        }

    }

}


// ==========================================
// GET INVOICE DETAILS
// ==========================================

async function getInvoiceDetails() {

    const hasAccess = await window.pageAccessPromise;

    if (!hasAccess) return;

    if (!invoiceId || !/^\d+$/.test(invoiceId)) {

        showMessage("Invalid Invoice ID", "error");

        return;

    }

    try {

        const { data: invoice, error } = await supabaseClient
            .from("invoices")
            .select(`
                *,
                customers (
                    customer_name,
                    email,
                    phone,
                    address
                )
            `)
            .eq("id", invoiceId)
            .single();

        if (error) {

            console.log("Invoice Details Error:", error.message);

            showMessage("Unable to load invoice details", "error");

            return;

        }

        currentInvoice = invoice;


        // Invoice Information

        document.getElementById("invoiceNumber").textContent =
            invoice.invoice_number || "N/A";

        document.getElementById("invoiceDate").textContent =
            invoice.invoice_date || "N/A";


        // Customer Information

        const customer = invoice.customers || {};

        document.getElementById("customerName").textContent =
            customer.customer_name || "N/A";

        document.getElementById("customerEmail").textContent =
            customer.email || "N/A";

        document.getElementById("customerPhone").textContent =
            customer.phone || "N/A";

        document.getElementById("customerAddress").textContent =
            customer.address || "N/A";


        // Get Other Details

        await getInvoiceItems(invoice.id);

        await getPaymentHistory(invoice.id);

        currentCompany = await getCompanyDetails();


        // Invoice Summary

        const totalAmount = Number(invoice.total_amount) || 0;

        const advancePaid = getOriginalAdvancePaid();

        const balanceDue = Number(invoice.balance_due) || 0;


        document.getElementById("subtotal").textContent =
            formatAmount(invoice.subtotal);

        document.getElementById("taxAmount").textContent =
            formatAmount(invoice.tax_amount);

        document.getElementById("grandTotal").textContent =
            formatAmount(totalAmount);

        document.getElementById("advancePaid").textContent =
            formatAmount(advancePaid);

        document.getElementById("balanceDue").textContent =
            formatAmount(balanceDue);


        // Invoice Status

        let status = "";

        if (balanceDue <= 0) {

            status = "Paid";

        } else if (totalAmount > balanceDue) {

            status = "Partial";

        } else {

            status = "Unpaid";

        }

        document.getElementById("invoiceStatus").textContent = status;


        // Payment Form Visibility

        updatePaymentFormVisibility();

    }

    catch (error) {

        console.error("Invoice Loading Error:", error);

        showMessage(
            "Something went wrong while loading invoice details.",
            "error"
        );

    }

}


// ==========================================
// GET INVOICE ITEMS
// ==========================================

async function getInvoiceItems(invoiceId) {

    const invoiceItems = document.getElementById("invoiceItems");

    if (!invoiceItems) return;

    const { data, error } = await supabaseClient
        .from("invoice_items")
        .select("*")
        .eq("invoice_id", invoiceId)
        .order("id", { ascending: true });

    invoiceItems.innerHTML = "";

    if (error) {

        console.log("Invoice Items Error:", error.message);

        invoiceItems.innerHTML = `
            <tr>
                <td colspan="6" class="text-center">
                    Unable to load invoice items
                </td>
            </tr>
        `;

        return;

    }

    currentItems = data || [];

    if (currentItems.length === 0) {

        invoiceItems.innerHTML = `
            <tr>
                <td colspan="6" class="text-center">
                    No Invoice Items Found
                </td>
            </tr>
        `;

        return;

    }

    currentItems.forEach(function(item, index) {

        const row = document.createElement("tr");

        const values = [
            index + 1,
            item.item_date || "N/A",
            item.item_description || "N/A",
            item.quantity || 1,
            formatAmount(item.rate),
            formatAmount(item.amount)
        ];

        values.forEach(function(value) {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);

        });

        invoiceItems.appendChild(row);

    });

}


// ==========================================
// GET PAYMENT HISTORY
// ==========================================

async function getPaymentHistory(invoiceId) {

    const paymentHistory = document.getElementById("paymentHistory");

    if (!paymentHistory) return;

    const { data, error } = await supabaseClient
        .from("payments")
        .select("*")
        .eq("invoice_id", invoiceId)
        .order("payment_date", { ascending: true })
        .order("id", { ascending: true });

    paymentHistory.innerHTML = "";

    if (error) {

        console.log("Payment History Error:", error.message);

        paymentHistory.innerHTML = `
            <tr>
                <td colspan="5" class="text-center">
                    Unable to load payment history
                </td>
            </tr>
        `;

        return;

    }

    currentPayments = data || [];

    if (currentPayments.length === 0) {

        paymentHistory.innerHTML = `
            <tr>
                <td colspan="5" class="text-center">
                    No Payment History Found
                </td>
            </tr>
        `;

        return;

    }

    currentPayments.forEach(function(payment, index) {

        const row = document.createElement("tr");

        const values = [
            index + 1,
            payment.payment_date || "N/A",
            payment.payment_method || "Advance",
            formatAmount(payment.amount),
            payment.notes || "N/A"
        ];

        values.forEach(function(value) {

            const cell = document.createElement("td");

            cell.textContent = value;

            row.appendChild(cell);

        });

        paymentHistory.appendChild(row);

    });

}


// ==========================================
// ADD PAYMENT
// ==========================================

async function addInvoicePayment(event) {

    event.preventDefault();

    const hasAccess = await window.pageAccessPromise;

    if (!hasAccess) return;

    if (!currentInvoice) {

        showMessage("Invoice Details Not Loaded", "error");

        return;

    }


    // Get Form Elements

    const paymentForm = document.getElementById("paymentForm");

    const amountInput = document.getElementById("paymentAmount");

    const dateInput = document.getElementById("paymentDate");

    const methodInput = document.getElementById("paymentMethod");

    const notesInput = document.getElementById("paymentNotes");

    const submitButton = document.getElementById("addPaymentBtn");


    if (!paymentForm || !amountInput || !dateInput ||
        !methodInput || !notesInput || !submitButton) {

        return;

    }


    // Get Values

    const amountValue = amountInput.value.trim();

    const paymentDate = dateInput.value;

    const paymentMethod = methodInput.value;

    const paymentNotes = notesInput.value.trim();


    // Validate Amount

    if (
        amountValue === "" ||
        !Number.isFinite(Number(amountValue)) ||
        Number(amountValue) <= 0
    ) {

        showMessage("Please Enter a Valid Payment Amount.", "error");

        return;

    }


    const paymentAmount = Number(amountValue);

    const balanceDue = Number(currentInvoice.balance_due) || 0;


    // Validate Balance

    if (balanceDue <= 0) {

        showMessage("This Invoice Is Already Fully Paid.", "error");

        updatePaymentFormVisibility();

        return;

    }


    if (paymentAmount > balanceDue) {

        showMessage(
            "Payment Cannot Exceed Balance Due: " + formatAmount(balanceDue),
            "error"
        );

        return;

    }


    // Validate Payment Date

    if (
        !paymentDate ||
        !/^\d{4}-\d{2}-\d{2}$/.test(paymentDate) ||
        Number.isNaN(Date.parse(paymentDate + "T00:00:00"))
    ) {

        showMessage("Please Select a Valid Payment Date.", "error");

        return;

    }


    // Validate Payment Method

    const allowedMethods = [
        "Cash",
        "UPI",
        "Bank Transfer",
        "Cheque"
    ];

    if (!allowedMethods.includes(paymentMethod)) {

        showMessage("Please Select a Valid Payment Method.", "error");

        return;

    }


    // Prevent Double Submission

    submitButton.disabled = true;

    submitButton.textContent = "Saving Payment...";


    try {

        // Call Supabase RPC

        const { error } = await supabaseClient.rpc(
            "add_invoice_payment",
            {
                p_invoice_id: Number(invoiceId),
                p_amount: paymentAmount,
                p_payment_date: paymentDate,
                p_payment_method: paymentMethod,
                p_notes: paymentNotes || null
            }
        );


        if (error) {

            console.error("Add Payment Error:", error);

            throw error;

        }


        // Reset Form

        paymentForm.reset();

        dateInput.value = getTodayDate();


        // Reload Invoice Details And Payment History

        await getInvoiceDetails();


        showMessage("Payment Added Successfully!");


    }

    catch (error) {

        console.error("Payment Save Error:", error);

        showMessage(
            error.message || "Unable to Add Payment.",
            "error"
        );

    }

    finally {

        submitButton.disabled = false;

        submitButton.textContent = "Add Payment";

    }

}


// ==========================================
// GENERATE INVOICE PDF
// ==========================================

function generateInvoicePDF() {

    if (!currentInvoice) {
        throw new Error("Invoice Details Not Loaded");
    }

    if (!window.jspdf || !window.jspdf.jsPDF) {
        throw new Error("PDF Library Not Loaded. Please Reload Page.");
    }

    if (typeof window.jspdf.jsPDF.API.autoTable !== "function") {
        throw new Error("PDF AutoTable Plugin Not Loaded. Please Reload Page.");
    }

    const { jsPDF } = window.jspdf;

    const doc = new jsPDF("p", "mm", "a4");

    const pageWidth = doc.internal.pageSize.getWidth();

    const pageHeight = doc.internal.pageSize.getHeight();

    const margin = 15;

    const company = currentCompany || {};

    const invoice = currentInvoice;

    const customer = invoice.customers || {};


    // Company Name

    doc.setFont("helvetica", "bold");

    doc.setFontSize(16);

    const companyName = company.company_name ||
        "Prime Survey & Mapping Solution";

    const companyNameLines = doc.splitTextToSize(companyName, 80);

    doc.text(companyNameLines, margin, 18);


    // Company Address

    doc.setFont("helvetica", "normal");

    doc.setFontSize(9);

    let companyY = 18 + companyNameLines.length * 6;

    if (company.address) {

        const addressLines = doc.splitTextToSize(company.address, 80);

        doc.text(addressLines, margin, companyY);

        companyY += addressLines.length * 4;

    }


    // Company Owner Details

    const ownerX = pageWidth - margin;

    const ownerName = company.owner_name ||
        "Jitendrasinh A Chauhan";

    doc.setFont("helvetica", "normal");

    doc.setFontSize(9);

    doc.text(ownerName, ownerX, 18, { align: "right" });

    doc.text(
        "Email: " + (company.email || "chauhanjitendrasinh60@gmail.com"),
        ownerX,
        24,
        { align: "right" }
    );

    doc.text(
        "Phone: " + (company.phone || "+91 9265311126"),
        ownerX,
        30,
        { align: "right" }
    );


    // Horizontal Line

    doc.setLineWidth(0.5);

    doc.line(margin, 48, pageWidth - margin, 48);


    // Invoice Information

    doc.setFontSize(10);

    doc.setFont("helvetica", "bold");

    doc.text("Invoice Number:", margin, 57);

    doc.setFont("helvetica", "normal");

    doc.text(String(invoice.invoice_number || "N/A"), 48, 57);

    doc.setFont("helvetica", "bold");

    doc.text("Invoice Date:", 120, 57);

    doc.setFont("helvetica", "normal");

    doc.text(String(invoice.invoice_date || "N/A"), 150, 57);


    // Customer Details

    doc.setFont("helvetica", "bold");

    doc.setFontSize(12);

    doc.text("BILL TO:", margin, 69);

    doc.setFont("helvetica", "normal");

    doc.setFontSize(10);

    let customerY = 76;

    const customerDetails = [
        customer.customer_name || "N/A",
        customer.email || "",
        customer.phone || "",
        customer.address || ""
    ];

    customerDetails.forEach(function(detail) {

        if (detail) {

            const lines = doc.splitTextToSize(String(detail), 85);

            doc.text(lines, margin, customerY);

            customerY += lines.length * 5;

        }

    });


    // Invoice Items Table

    const itemRows = currentItems.map(function(item, index) {

        return [
            index + 1,
            item.item_date || "N/A",
            item.item_description || "N/A",
            item.quantity || 1,
            formatAmount(item.rate),
            formatAmount(item.amount)
        ];

    });

    doc.autoTable({

        startY: Math.max(110, customerY + 8),

        head: [[
            "No.",
            "Date",
            "Description",
            "Qty",
            "Rate",
            "Amount"
        ]],

        body: itemRows,

        theme: "grid",

        margin: {
            left: margin,
            right: margin
        },

        styles: {
            font: "helvetica",
            fontSize: 10,
            cellPadding: 3,
            overflow: "linebreak"
        },

        headStyles: {
            fillColor: [33, 37, 41],
            textColor: 255,
            fontStyle: "bold"
        },

        columnStyles: {
            0: { cellWidth: 15 },
            1: { cellWidth: 25 },
            2: { cellWidth: "auto" },
            3: { cellWidth: 15 },
            4: { cellWidth: 30 },
            5: { cellWidth: 30 }
        }

    });


    // Invoice Summary

    let summaryY = doc.lastAutoTable.finalY + 12;

    if (summaryY + 45 > pageHeight - 20) {

        doc.addPage();

        summaryY = 25;

    }

    const summaryX = pageWidth - margin;

    const balanceDue = Number(invoice.balance_due) || 0;

    const advancePaid = getOriginalAdvancePaid();

    doc.setFontSize(10);

    doc.setFont("helvetica", "normal");

    const summaryDetails = [

        ["Subtotal:", formatAmount(invoice.subtotal)],

        ["Tax Amount:", formatAmount(invoice.tax_amount)],

        ["Grand Total:", formatAmount(invoice.total_amount)],

        ["Advance Paid:", formatAmount(advancePaid)]

    ];

    if (balanceDue > 0) {

        summaryDetails.push([
            "Balance Due:",
            formatAmount(balanceDue)
        ]);

    }

    summaryDetails.forEach(function(detail, index) {

        if (index === 2) {
            doc.setFont("helvetica", "bold");
        } else {
            doc.setFont("helvetica", "normal");
        }

        doc.text(detail[0], summaryX - 65, summaryY);

        doc.text(detail[1], summaryX, summaryY, {
            align: "right"
        });

        summaryY += 7;

    });


    // Paid Status

    if (balanceDue <= 0) {

        doc.setFont("helvetica", "bold");

        doc.setFontSize(11);

        doc.setTextColor(0, 128, 0);

        doc.text("Status: PAID", summaryX, summaryY, {
            align: "right"
        });

        doc.setTextColor(0, 0, 0);

        summaryY += 7;

    }


    // Payment History Table

    if (currentPayments.length > 0) {

        const paymentStartY = summaryY + 12;

        doc.autoTable({

            startY: paymentStartY,

            head: [[
                "No.",
                "Payment Date",
                "Payment Method",
                "Amount",
                "Notes"
            ]],

            body: currentPayments.map(function(payment, index) {

                return [
                    index + 1,
                    payment.payment_date || "N/A",
                    payment.payment_method || "Advance",
                    formatAmount(payment.amount),
                    payment.notes || "N/A"
                ];

            }),

            theme: "grid",

            margin: {
                left: margin,
                right: margin
            },

            styles: {
                font: "helvetica",
                fontSize: 8,
                cellPadding: 3
            },

            headStyles: {
                fillColor: [33, 37, 41],
                textColor: 255
            }

        });

    }


    // Final Position

    let finalY = currentPayments.length > 0
        ? doc.lastAutoTable.finalY + 15
        : summaryY + 10;

    if (finalY + 35 > pageHeight - 15) {

        doc.addPage();

        finalY = 25;

    }


    // Amount In Words

    doc.setFont("helvetica", "bold");

    doc.setFontSize(10);

    let amountWords;

    if (balanceDue <= 0) {

        amountWords = "Fully Paid.";

        doc.setTextColor(0, 128, 0);

    } else {

        amountWords = amountToWords(balanceDue);

        doc.setTextColor(0, 0, 0);

    }

    const amountWordsLines = doc.splitTextToSize(
        amountWords,
        pageWidth - margin * 2
    );

    doc.text(amountWordsLines, margin, finalY);

    doc.setTextColor(0, 0, 0);

    finalY += amountWordsLines.length * 5 + 10;


    // Thank You Message

    doc.setFont("helvetica", "bold");

    doc.setFontSize(11);

    doc.text("Thank you for the business!", margin, finalY);

    finalY += 8;


    // Company Owner Name

    doc.setFont("helvetica", "normal");

    doc.setFontSize(10);

    doc.text(ownerName, margin, finalY);

    return doc;

}


// ==========================================
// GET PDF FILE NAME
// ==========================================

function getInvoiceFileName() {

    return String(currentInvoice?.invoice_number || "Invoice")
        .replace(/[^a-zA-Z0-9_-]/g, "_") + ".pdf";

}


// ==========================================
// DOWNLOAD INVOICE PDF
// ==========================================

async function downloadInvoicePDF() {

    const hasAccess = await window.pageAccessPromise;

    if (!hasAccess) return;

    const downloadButton = document.getElementById("downloadPdfBtn");

    if (!downloadButton) return;

    downloadButton.disabled = true;

    downloadButton.textContent = "Generating PDF...";

    try {

        const doc = generateInvoicePDF();

        doc.save(getInvoiceFileName());

        showMessage("Invoice PDF Downloaded Successfully!");

    }

    catch (error) {

        console.log("PDF Error:", error);

        showMessage("Unable to Generate PDF: " + error.message, "error");

    }

    finally {

        downloadButton.disabled = false;

        downloadButton.textContent = "Download PDF";

    }

}


// ==========================================
// SHARE INVOICE PDF
// ==========================================

async function shareInvoicePDF() {

    const hasAccess = await window.pageAccessPromise;

    if (!hasAccess) return;

    const shareButton = document.getElementById("sharePdfBtn");

    if (!shareButton) return;

    if (!currentInvoice) {

        showMessage("Invoice Details Not Loaded", "error");

        return;

    }

    if (!navigator.share || !navigator.canShare) {

        showMessage(
            "Direct PDF Sharing is not supported in this browser. Please use Download PDF.",
            "error"
        );

        return;

    }

    shareButton.disabled = true;

    shareButton.textContent = "Preparing PDF...";

    try {

        const doc = generateInvoicePDF();

        const pdfBlob = doc.output("blob");

        const pdfFile = new File(
            [pdfBlob],
            getInvoiceFileName(),
            {
                type: "application/pdf"
            }
        );

        if (!navigator.canShare({ files: [pdfFile] })) {

            showMessage(
                "This browser does not support PDF file sharing. Please use Download PDF.",
                "error"
            );

            return;

        }

        await navigator.share({

            files: [pdfFile],

            title: "Invoice " + currentInvoice.invoice_number,

            text: "Please find the attached invoice PDF."

        });

        showMessage("PDF Shared Successfully!");

    }

    catch (error) {

        console.log("Share PDF Error:", error);

        if (error.name === "AbortError") {

            showMessage("PDF Sharing Cancelled.", "error");

        } else {

            showMessage("Unable to Share PDF: " + error.message, "error");

        }

    }

    finally {

        shareButton.disabled = false;

        shareButton.textContent = "Share PDF";

    }

}


// ==========================================
// INITIALIZE VIEW INVOICE PAGE
// ==========================================

async function initializeViewInvoicePage() {

    const hasAccess = await window.pageAccessPromise;

    if (!hasAccess) return;


    // Back Button

    const backButton = document.getElementById("backBtn");

    if (backButton) {

        backButton.addEventListener("click", function() {

            window.location.href = "invoices.html";

        });

    }


    // Back To List Button

    const backToListButton = document.getElementById("backToListBtn");

    if (backToListButton) {

        backToListButton.addEventListener("click", function() {

            window.location.href = "invoices.html";

        });

    }


    // Download PDF Button

    const downloadButton = document.getElementById("downloadPdfBtn");

    if (downloadButton) {

        downloadButton.addEventListener("click", function() {

            downloadInvoicePDF();

        });

    }


    // Share PDF Button

    const sharePdfButton = document.getElementById("sharePdfBtn");

    if (sharePdfButton) {

        sharePdfButton.addEventListener("click", function() {

            shareInvoicePDF();

        });

    }


    // Add Payment Form

    const paymentForm = document.getElementById("paymentForm");

    if (paymentForm) {

        paymentForm.addEventListener("submit", addInvoicePayment);

    }


    // Set Default Payment Date

    const paymentDate = document.getElementById("paymentDate");

    if (paymentDate) {

        paymentDate.value = getTodayDate();

    }


    // Load Invoice Details

    await getInvoiceDetails();

}


// ==========================================
// START VIEW INVOICE PAGE
// ==========================================

initializeViewInvoicePage();


// ==========================================
// END VIEW INVOICE MANAGEMENT
// ==========================================
