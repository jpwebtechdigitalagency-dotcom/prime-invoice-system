
// Company Settings


// Get Company Details

async function getCompanyDetails() {

    const { data, error } = await supabaseClient
        .from("company_settings")
        .select("*")
        .order("id", { ascending: false })
        .limit(1)
        .maybeSingle();


    if (error) {

        console.log("Company Details Error:", error.message);

        showCompanyMessage("Unable to load company details.", "danger");

        return;

    }


    if (!data) {

        showCompanyMessage("No Company Details Found.", "warning");

        return;

    }


    // Display Company Details

    document.getElementById("companyName").value = data.company_name || "";

    document.getElementById("ownerName").value = data.owner_name || "";

    document.getElementById("companyEmail").value = data.email || "";

    document.getElementById("companyPhone").value = data.phone || "";

    document.getElementById("companyAddress").value = data.address || "";

    document.getElementById("gstNumber").value = data.gst_number || "";

}


// Show Message

function showCompanyMessage(message, type) {

    const companyMessage = document.getElementById("companyMessage");

    companyMessage.textContent = message;

    companyMessage.className = "mt-3 text-" + type;

}


// Update Company Details

document.getElementById("companySettingsForm").addEventListener("submit", async function(event) {

    event.preventDefault();


    const companyName = document.getElementById("companyName").value.trim();

    const ownerName = document.getElementById("ownerName").value.trim();

    const email = document.getElementById("companyEmail").value.trim();

    const phone = document.getElementById("companyPhone").value.trim();

    const address = document.getElementById("companyAddress").value.trim();

    const gstNumber = document.getElementById("gstNumber").value.trim();


    if (companyName === "") {

        showCompanyMessage("Company Name Is Required.", "danger");

        return;

    }


    const updateButton = document.getElementById("updateCompanyBtn");

    updateButton.disabled = true;

    updateButton.textContent = "Updating...";


    // Get Existing Company ID

    const { data: existingCompany, error: fetchError } = await supabaseClient
        .from("company_settings")
        .select("id")
        .order("id", { ascending: false })
        .limit(1)
        .maybeSingle();


    if (fetchError || !existingCompany) {

        console.log("Company Fetch Error:", fetchError?.message);

        showCompanyMessage("Company Record Not Found.", "danger");

        updateButton.disabled = false;

        updateButton.textContent = "Update Company Details";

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

        console.log("Company Update Error:", error.message);

        showCompanyMessage("Unable To Update Company Details: " + error.message, "danger");

    } else {

        showCompanyMessage("Company Details Updated Successfully!", "success");

    }


    updateButton.disabled = false;

    updateButton.textContent = "Update Company Details";

});


// Load Company Details

getCompanyDetails();
