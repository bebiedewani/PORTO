
document.addEventListener("DOMContentLoaded", async () => {

    const dashboard = document.getElementById("dashboard-app");
    const logoutButton = document.getElementById("logout-button");
    const emailElement = document.getElementById("admin-email");

    const profileForm = document.getElementById("profile-form");
    const saveButton = document.getElementById("save-button");
    const statusMessage = document.getElementById("status-message");

    if (typeof supabaseClient === "undefined" || !supabaseClient) {
        alert("Supabase configuration tidak ditemukan.");
        return;
    }

    // =====================================
    // AUTHENTICATION
    // =====================================

    async function checkAdmin() {

        try {

            const { data, error } =
                await supabaseClient.auth.getSession();

            if (error) throw error;

            const user = data.session?.user;

            if (!user) {
                window.location.replace("login.html");
                return null;
            }

            const { data: admin, error: adminError } =
                await supabaseClient
                    .from("admin_users")
                    .select("user_id")
                    .eq("user_id", user.id)
                    .maybeSingle();

            if (adminError) throw adminError;

            if (!admin) {

                await supabaseClient.auth.signOut();

                window.location.replace("login.html");

                return null;
            }

            return user;

        } catch (error) {

            console.error("Authentication error:", error);

            alert("Gagal memverifikasi admin.");

            window.location.replace("login.html");

            return null;
        }
    }


    // =====================================
    // LOAD PROFILE
    // =====================================

    async function loadProfile() {

        try {

            const { data, error } = await supabaseClient
                .from("portfolio_profile")
                .select("*")
                .eq("id", 1)
                .maybeSingle();

            if (error) throw error;

            if (!data) return;

            const fields = [
                "full_name",
                "headline",
                "location",
                "short_bio",
                "about",
                "profile_image_url",
                "email",
                "phone",
                "linkedin_url",
                "github_url",
                "website_url"
            ];

            fields.forEach(field => {

                const input = document.getElementById(field);

                if (input) {
                    input.value = data[field] || "";
                }

            });

        } catch (error) {

            console.error("Load profile error:", error);

            statusMessage.textContent =
                "Gagal mengambil data profil: " + error.message;

        }

    }


    // =====================================
    // SAVE PROFILE
    // =====================================

    profileForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        saveButton.disabled = true;
        saveButton.textContent = "Saving...";

        statusMessage.textContent = "";

        const profileData = {
            id: 1,

            full_name:
                document.getElementById("full_name").value.trim(),

            headline:
                document.getElementById("headline").value.trim(),

            location:
                document.getElementById("location").value.trim(),

            short_bio:
                document.getElementById("short_bio").value.trim(),

            about:
                document.getElementById("about").value.trim(),

            profile_image_url:
                document.getElementById("profile_image_url").value.trim(),

            email:
                document.getElementById("email").value.trim(),

            phone:
                document.getElementById("phone").value.trim(),

            linkedin_url:
                document.getElementById("linkedin_url").value.trim(),

            github_url:
                document.getElementById("github_url").value.trim(),

            website_url:
                document.getElementById("website_url").value.trim(),

            updated_at: new Date().toISOString()
        };

        try {

            const { error } = await supabaseClient
                .from("portfolio_profile")
                .upsert(profileData, {
                    onConflict: "id"
                });

            if (error) throw error;

            statusMessage.textContent =
                "Profile berhasil disimpan.";

        } catch (error) {

            console.error("Save profile error:", error);

            statusMessage.textContent =
                "Gagal menyimpan profil: " + error.message;

        } finally {

            saveButton.disabled = false;
            saveButton.textContent = "Save Profile";

        }

    });


    // =====================================
    // LOGOUT
    // =====================================

    logoutButton.addEventListener("click", async () => {

        const confirmLogout = confirm(
            "Apakah Anda yakin ingin keluar dari dashboard?"
        );

        if (!confirmLogout) return;

        logoutButton.disabled = true;

        try {

            const { error } =
                await supabaseClient.auth.signOut();

            if (error) throw error;

            window.location.replace("login.html");

        } catch (error) {

            alert("Gagal logout: " + error.message);

            logoutButton.disabled = false;

        }

    });


    // =====================================
    // INITIALIZE
    // =====================================

    const user = await checkAdmin();

    if (!user) return;

    emailElement.textContent = user.email || "Administrator";

    await loadProfile();

    dashboard.hidden = false;

});
