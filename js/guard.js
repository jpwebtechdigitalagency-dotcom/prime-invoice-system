
 // ==========================================
 // PRIME INVOICE SYSTEM
 // ADMIN PAGE SECURITY GUARD
 // ==========================================


 // ==========================================
 // SECTION 1: LOGOUT MANAGEMENT
 // ==========================================

 (function initializeLogout() {

     const button = document.getElementById("logoutBtn");

     if (!button) {
         return;
     }

     // Prevent Duplicate Event Listener

     if (button.dataset.logoutBound === "true") {
         return;
     }

     button.dataset.logoutBound = "true";


     // Logout Button Event

     button.addEventListener("click", async function() {

         button.disabled = true;

         button.textContent = "Logging Out...";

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

             alert("Logout Failed: " + error.message);

             button.disabled = false;

             button.textContent = "Logout";

         }

     });

 })();


 // ==========================================
 // SECTION 2: CHECK ADMIN PAGE ACCESS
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
                 scope: "global"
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


 // ==========================================
 // SECTION 3: START SECURITY CHECK
 // ==========================================

 window.pageAccessPromise = checkPageAccess();


 // ==========================================
 // END ADMIN PAGE SECURITY GUARD
 // ==========================================
