
const loginForm = document.getElementById("login-form");
const loginButton = document.getElementById("login-button");
const message = document.getElementById("message");

loginForm.addEventListener("submit", async function(event) {
    event.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;

    loginButton.disabled = true;
    loginButton.textContent = "Signing in...";
    message.textContent = "";

    try {
        // Login menggunakan Supabase Auth
        const { data, error } =
            await supabaseClient.auth.signInWithPassword({
                email,
                password
            });

        if (error) throw error;

        // Periksa apakah akun terdaftar sebagai admin
        const { data: admin, error: adminError } =
            await supabaseClient
                .from("admin_users")
                .select("user_id")
                .eq("user_id", data.user.id)
                .maybeSingle();

        if (adminError) throw adminError;

        if (!admin) {
            await supabaseClient.auth.signOut();
            throw new Error("Akun ini tidak memiliki akses administrator.");
        }

        message.style.color = "#287A43";
        message.textContent = "Login berhasil! Mengalihkan...";

        window.location.href = "admin.html";

    } catch (error) {
        message.style.color = "#B42318";
        message.textContent = error.message;

        loginButton.disabled = false;
        loginButton.textContent = "Login to Dashboard";
    }
});
