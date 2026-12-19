
 // ==========================================
 // PRIME INVOICE SYSTEM
 // ADMIN PAGE SECURITY GUARD
 // ==========================================

async function checkPageAccess() {

    try {

        // Check Login Session

        const {
            data: { session },
            error
        } = await supabaseClient.auth.getSession();


        if (error || !session) {

            window.location.replace("login.html");

            return false;

        }


        // Check Admin Permission

        const {
            data: isAdmin,
            error: adminError
        } = await supabaseClient.rpc("is_app_admin");


        if (adminError || !isAdmin) {

            await supabaseClient.auth.signOut({
                scope: "local"
            });

            alert("Access Denied! Admin Only.");

            window.location.replace("login.html");

            return false;

        }


        console.log("Admin Page Access Granted");

        return true;


    } catch (error) {

        console.error("Page Security Error:", error);

        window.location.replace("login.html");

        return false;

    }

}


// Start Security Check

window.pageAccessPromise = checkPageAccess();


// ==========================================
// END SECURITY GUARD
// ==========================================
