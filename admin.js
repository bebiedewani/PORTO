
document.addEventListener("DOMContentLoaded", async () => {

    // =====================================
    // ELEMENTS
    // =====================================

    const dashboard = document.getElementById("dashboard-app");
    const logoutButton = document.getElementById("logout-button");
    const emailElement = document.getElementById("admin-email");

    const totalProjects = document.getElementById("total-projects");
    const publishedProjects = document.getElementById("published-projects");
    const featuredProjects = document.getElementById("featured-projects");
    const totalSkills = document.getElementById("total-skills");
    const totalMessages = document.getElementById("total-messages");
    const unreadMessages = document.getElementById("unread-messages");
    const sidebarUnreadCount = document.getElementById("sidebar-unread-count");


    // =====================================
    // CEK SUPABASE
    // =====================================

    if (
        typeof supabaseClient === "undefined" ||
        !supabaseClient
    ) {
        alert("Supabase configuration tidak ditemukan.");
        return;
    }


    // =====================================
    // CEK ELEMENT
    // =====================================

    if (!dashboard || !logoutButton || !emailElement) {
        console.error("Dashboard HTML elements tidak ditemukan.");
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

            console.error("Admin verification:", error);

            alert("Gagal memverifikasi admin: " + error.message);

            window.location.replace("login.html");

            return null;
        }
    }


    // =====================================
    // STATISTICS
    // =====================================

    async function loadStatistics() {

    // Tampilkan loading
    totalProjects.textContent = "...";
    publishedProjects.textContent = "...";
    featuredProjects.textContent = "...";
    totalSkills.textContent = "...";
    totalMessages.textContent = "...";
    unreadMessages.textContent = "...";

    try {

        const results = await Promise.all([

            // 0. Total Projects
            supabaseClient
                .from("projects")
                .select("*", {
                    count: "exact",
                    head: true
                }),

            // 1. Published Projects
            supabaseClient
                .from("projects")
                .select("*", {
                    count: "exact",
                    head: true
                })
                .eq("status", "published"),

            // 2. Featured Projects
            supabaseClient
                .from("projects")
                .select("*", {
                    count: "exact",
                    head: true
                })
                .eq("is_featured", true),

            // 3. Visible Skills
            supabaseClient
                .from("skills")
                .select("*", {
                    count: "exact",
                    head: true
                })
                .eq("is_visible", true),

            // 4. Total Messages
            supabaseClient
                .from("contact_messages")
                .select("*", {
                    count: "exact",
                    head: true
                }),

            // 5. Unread Messages
            supabaseClient
                .from("contact_messages")
                .select("*", {
                    count: "exact",
                    head: true
                })
                .eq("is_read", false)

        ]);

        const elements = [
            totalProjects,
            publishedProjects,
            featuredProjects,
            totalSkills,
            totalMessages,
            unreadMessages
        ];

        const names = [
            "Total Projects",
            "Published Projects",
            "Featured Projects",
            "Total Skills",
            "Total Messages",
            "Unread Messages"
        ];

        results.forEach((result, index) => {

            if (result.error) {

                console.error(
                    names[index] + ":",
                    result.error
                );

                elements[index].textContent = "!";

            } else {

                elements[index].textContent =
                    result.count ?? 0;
            }

        });

        // Perbarui notifikasi sidebar
        const unreadCount = results[5].count ?? 0;

        if (sidebarUnreadCount) {
            sidebarUnreadCount.textContent =
                unreadCount > 0 ? unreadCount : "";
        }

    } catch (error) {

        console.error("Statistics error:", error);

        totalProjects.textContent = "!";
        publishedProjects.textContent = "!";
        featuredProjects.textContent = "!";
        totalSkills.textContent = "!";
        totalMessages.textContent = "!";
        unreadMessages.textContent = "!";

    }
}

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

            console.error("Logout error:", error);

            alert("Gagal logout: " + error.message);

            logoutButton.disabled = false;
        }

    });


    // =====================================
    // MENU NAVIGATION
    // =====================================

    document.querySelectorAll("[data-feature]").forEach(button => {

        button.addEventListener("click", () => {

            const feature = button.dataset.feature;

            alert(
                "Menu " + feature +
                " akan segera tersedia."
            );

        });

    });


    // =====================================
    // INITIALIZE DASHBOARD
    // =====================================

    const user = await checkAdmin();

    if (!user) return;

    emailElement.textContent = user.email || "Administrator";

    await loadStatistics();

    dashboard.hidden = false;

});
