
// ==========================================
// PRIME INVOICE SYSTEM
// COMPANY SETTINGS
// ==========================================


// ==========================================
// SHOW GLOBAL TOAST MESSAGE
// ==========================================

function showCompanyMessage(message, type) {

    if (typeof window.showToast === "function") {

        let toastType = "info";

        if (type === "success") {
            toastType = "success";
        }

        else if (type === "danger" || type === "error") {
            toastType = "error";
        }

        else if (type === "warning") {
            toastType = "warning";
        }

        window.showToast(message, toastType);

    }

    else {

        console.log("Toast Function Not Available:", message);

    }

}


// ==========================================
// GET COMPANY DETAILS
// ==========================================

async function getCompanyDetails() {

    // Wait For Admin Security Check

    const hasAccess = await window.pageAccessPromise;

    if (!hasAccess) return;


    try {

        const { data, error } = await supabaseClient
            .from("company_settings")
            .select("*")
            .order("id", { ascending: false })
            .limit(1)
            .maybeSingle();


        if (error) {

            console.log("Company Details Error:", error.message);

            showCompanyMessage(
                "Unable to load company details.",
                "danger"
            );

            return;

        }


        if (!data) {

            showCompanyMessage(
                "No Company Details Found.",
                "warning"
            );

            return;

        }


        // Display Company Details

        document.getElementById("companyName").value =
            data.company_name || "";

        document.getElementById("ownerName").value =
            data.owner_name || "";

        document.getElementById("companyEmail").value =
            data.email || "";

        document.getElementById("companyPhone").value =
            data.phone || "";

        document.getElementById("companyAddress").value =
            data.address || "";

        document.getElementById("gstNumber").value =
            data.gst_number || "";

    }

    catch (error) {

        console.error("Company Details Error:", error);

        showCompanyMessage(
            "Something went wrong while loading company details.",
            "danger"
        );

    }

}


// ==========================================
// UPDATE COMPANY DETAILS
// ==========================================

async function updateCompanyDetails(event) {

    event.preventDefault();


    // Wait For Admin Security Check

    const hasAccess = await window.pageAccessPromise;

    if (!hasAccess) return;


    const companyName =
        document.getElementById("companyName").value.trim();

    const ownerName =
        document.getElementById("ownerName").value.trim();

    const email =
        document.getElementById("companyEmail").value.trim();

    const phone =
        document.getElementById("companyPhone").value.trim();

    const address =
        document.getElementById("companyAddress").value.trim();

    const gstNumber =
        document.getElementById("gstNumber").value.trim();


    // Validate Company Name

    if (companyName === "") {

        showCompanyMessage(
            "Company Name Is Required.",
            "danger"
        );

        return;

    }


    const updateButton =
        document.getElementById("updateCompanyBtn");

    if (!updateButton) return;


    updateButton.disabled = true;

    updateButton.textContent = "Updating...";


    try {

        // Get Existing Company ID

        const { data: existingCompany, error: fetchError } =
            await supabaseClient
                .from("company_settings")
                .select("id")
                .order("id", { ascending: false })
                .limit(1)
                .maybeSingle();


        if (fetchError || !existingCompany) {

            console.log(
                "Company Fetch Error:",
                fetchError?.message
            );

            showCompanyMessage(
                "Company Record Not Found.",
                "danger"
            );

            return;

        }


        // Update Database

        const { error } = await supabaseClient
            .from("company_settings")
            .update({
                company_name: companyName,
                owner_name: ownerName,
                email: email,
                phone: phone,
                address: address,
                gst_number: gstNumber || null
            })
            .eq("id", existingCompany.id);


        if (error) {

            console.log(
                "Company Update Error:",
                error.message
            );

            showCompanyMessage(
                "Unable To Update Company Details: " + error.message,
                "danger"
            );

        }

        else {

            showCompanyMessage(
                "Company Details Updated Successfully!",
                "success"
            );

        }

    }

    catch (error) {

        console.error("Company Update Error:", error);

        showCompanyMessage(
            "Something went wrong while updating company details.",
            "danger"
        );

    }

    finally {

        updateButton.disabled = false;

        updateButton.textContent = "Update Company Details";

    }

}


// ==========================================
// INITIALIZE COMPANY SETTINGS PAGE
// ==========================================

async function initializeCompanySettingsPage() {

    // Wait For Admin Security Check

    const hasAccess = await window.pageAccessPromise;

    if (!hasAccess) return;


    // Get Company Settings Form

    const companySettingsForm =
        document.getElementById("companySettingsForm");

    if (!companySettingsForm) return;


    // Attach Submit Event

    companySettingsForm.addEventListener(
        "submit",
        updateCompanyDetails
    );


    // Load Company Details

    await getCompanyDetails();

}


// ==========================================
// START COMPANY SETTINGS
// ==========================================

initializeCompanySettingsPage();


// ==========================================
// END COMPANY SETTINGS
// ==========================================
