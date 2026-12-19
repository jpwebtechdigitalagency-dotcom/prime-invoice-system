
// Authentication Functions

async function loginUser(email, password) {

    console.log("Login Function Called");

}

async function logoutUser() {

    console.log("Logout Function Called");

}



// Login Form

const loginForm = document.getElementById("loginForm");

loginForm.addEventListener("submit", async function(event) {

    event.preventDefault();

    // Get Form Values

    const email = document.getElementById("email").value.trim();

    const password = document.getElementById("password").value;

    const loginMessage = document.getElementById("loginMessage");

    // Supabase Login

    const { data, error } = await supabaseClient.auth.signInWithPassword({
        email: email,
        password: password
    });

    if (error) {

        loginMessage.textContent = error.message;

    } else {

        loginMessage.textContent = "Login Successful!";

        console.log(data);

        window.location.href = "index.html";

    }

});
