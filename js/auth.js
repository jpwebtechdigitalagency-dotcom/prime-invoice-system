
// ==========================================
// PRIME INVOICE SYSTEM
// AUTHENTICATION FUNCTIONS
// ==========================================


// ==========================================
// LOGIN FORM
// ==========================================

const loginForm = document.getElementById("loginForm");

if (loginForm) {

    loginForm.addEventListener("submit", async function(event) {

        event.preventDefault();


        // Get Form Values

        const email = document.getElementById("email").value.trim();

        const password = document.getElementById("password").value;

        const loginMessage = document.getElementById("loginMessage");

        const loginButton = loginForm.querySelector(
            'button[type="submit"]'
        );


        // Clear Previous Message

        loginMessage.textContent = "";

        loginMessage.style.color = "";


        // Disable Login Button

        if (loginButton) {

            loginButton.disabled = true;

            loginButton.textContent = "Please Wait...";

        }


        try {

            // Supabase Login

            const { data, error } =
                await supabaseClient.auth.signInWithPassword({

                    email: email,

                    password: password

                });


            if (error) {

                throw error;

            }


            // Check Admin Permission

            const { data: isAdmin, error: adminError } =
                await supabaseClient.rpc("is_app_admin");


            if (adminError || !isAdmin) {

                // Logout Unauthorized User

                await supabaseClient.auth.signOut({
                    scope: "local"
                });


                throw new Error(
                    "Access Denied! Only Admin users can login."
                );

            }


            // Login Successful

            loginMessage.textContent = "Login Successful!";

            loginMessage.style.color = "green";


            // Redirect To Dashboard

            window.location.replace("index.html");


        } catch (error) {

            console.error("Login Error:", error);


            loginMessage.textContent = error.message;

            loginMessage.style.color = "red";


            // Enable Login Button

            if (loginButton) {

                loginButton.disabled = false;

                loginButton.textContent = "Login";

            }

        }

    });

}


// ==========================================
// END AUTHENTICATION
// ==========================================
