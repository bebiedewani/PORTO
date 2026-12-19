
document.addEventListener("DOMContentLoaded", async () => {

    // =====================================
    // ELEMENTS
    // =====================================

    const dashboard = document.getElementById("dashboard-app");
    const emailElement = document.getElementById("admin-email");
    const logoutButton = document.getElementById("logout-button");

    const projectsList = document.getElementById("projects-list");
    const loadingElement = document.getElementById("loading-projects");
    const emptyElement = document.getElementById("empty-projects");
    const errorElement = document.getElementById("error-projects");
    const tableWrapper = document.getElementById("projects-table-wrapper");
    const countElement = document.getElementById("projects-count");

    const searchInput = document.getElementById("search-project");
    const statusFilter = document.getElementById("filter-status");

    let allProjects = [];


    // =====================================
    // CHECK SUPABASE
    // =====================================

    if (
        typeof supabaseClient === "undefined" ||
        !supabaseClient
    ) {
        alert("Supabase configuration tidak ditemukan.");
        return;
    }


    // =====================================
    // HTML SECURITY
    // =====================================

    function escapeHTML(value) {

        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[char]);

    }


    function safeImageURL(value) {

        try {

            const url = new URL(value);

            if (
                url.protocol === "https:" ||
                url.protocol === "http:"
            ) {
                return escapeHTML(url.href);
            }

        } catch (error) {
            // URL tidak valid
        }

        return "";
    }


    // =====================================
    // CHECK ADMIN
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
    // LOAD PROJECTS
    // =====================================

    async function loadProjects() {

        loadingElement.hidden = false;
        emptyElement.hidden = true;
        errorElement.hidden = true;
        tableWrapper.hidden = true;

        try {

            const { data, error } = await supabaseClient
                .from("projects")
                .select(`
                    id,
                    title,
                    slug,
                    category,
                    cover_image_url,
                    status,
                    is_featured,
                    sort_order,
                    created_at
                `)
                .order("sort_order", { ascending: true })
                .order("created_at", { ascending: false });

            if (error) throw error;

            allProjects = data || [];

            renderProjects();

        } catch (error) {

            console.error("Load projects error:", error);

            loadingElement.hidden = true;
            tableWrapper.hidden = true;
            emptyElement.hidden = true;
            errorElement.hidden = false;

            errorElement.textContent =
                "Gagal mengambil data proyek: " + error.message;

            countElement.textContent = "Data projects tidak tersedia.";

        }

    }


    // =====================================
    // RENDER PROJECTS
    // =====================================

    function renderProjects() {

        const keyword = searchInput.value
            .trim()
            .toLowerCase();

        const selectedStatus = statusFilter.value;

        const filteredProjects = allProjects.filter(project => {

            const matchesSearch =
                (project.title || "").toLowerCase().includes(keyword) ||
                (project.category || "").toLowerCase().includes(keyword) ||
                (project.slug || "").toLowerCase().includes(keyword);

            const matchesStatus =
                selectedStatus === "all" ||
                project.status === selectedStatus;

            return matchesSearch && matchesStatus;

        });


        loadingElement.hidden = true;

        projectsList.innerHTML = "";


        if (filteredProjects.length === 0) {

            tableWrapper.hidden = true;
            emptyElement.hidden = false;

            if (allProjects.length === 0) {

                emptyElement.querySelector("h3").textContent =
                    "No projects yet";

                emptyElement.querySelector("p").textContent =
                    "Start by adding your first creative project.";

            } else {

                emptyElement.querySelector("h3").textContent =
                    "No matching projects";

                emptyElement.querySelector("p").textContent =
                    "Try another search keyword or status filter.";

            }

            countElement.textContent =
                "Showing 0 of " + allProjects.length + " projects";

            return;
        }


        emptyElement.hidden = true;
        tableWrapper.hidden = false;


        filteredProjects.forEach(project => {

            const title = escapeHTML(project.title);
            const category = escapeHTML(
                project.category || "Uncategorized"
            );

            const status = project.status || "draft";

            const statusClass =
                status === "published"
                    ? "status-published"
                    : "status-draft";

            const statusLabel =
                status === "published"
                    ? "PUBLISHED"
                    : "DRAFT";

            const featuredHTML =
                project.is_featured
                    ? '<span class="featured-label">✦ Featured</span>'
                    : '<span class="normal-label">Standard</span>';

            const imageURL = safeImageURL(
                project.cover_image_url
            );

            const imageHTML = imageURL
                ? `<img class="project-thumbnail"
                        src="${imageURL}"
                        alt="${title}"
                        loading="lazy">`
                : `<div class="project-thumbnail"
                       style="display:flex;align-items:center;justify-content:center;color:#a58b70;font-size:20px;">
                       ▣
                   </div>`;


            const row = document.createElement("tr");

            row.innerHTML = `

                <td>

                    <div class="project-title-cell">

                        ${imageHTML}

                        <div>
                            <div class="project-name">
                                ${title}
                            </div>

                            <div class="project-category">
                                ${escapeHTML(project.slug || "")}
                            </div>
                        </div>

                    </div>

                </td>

                <td>
                    ${category}
                </td>

                <td>
                    <span class="status-badge ${statusClass}">
                        ${statusLabel}
                    </span>
                </td>

                <td>
                    ${featuredHTML}
                </td>

                <td>
                    ${Number(project.sort_order ?? 0)}
                </td>

                <td>
                    <div class="project-actions">

                        <a href="project-form.html?id=${encodeURIComponent(project.id)}"
                        class="action-btn"
                        title="Edit Project">
                            ✎
                        </a>

                        <button type="button"
                                class="action-btn delete-btn"
                                data-delete-id="${escapeHTML(project.id)}"
                                title="Delete Project">
                            🗑
                        </button>

                    </div>
                </td>

            `;

            projectsList.appendChild(row);

        });


        countElement.textContent =
            "Showing " + filteredProjects.length +
            " of " + allProjects.length + " projects";

    }


    // =====================================
    // SEARCH
    // =====================================

    searchInput.addEventListener("input", renderProjects);


    // =====================================
    // STATUS FILTER
    // =====================================

    statusFilter.addEventListener("change", renderProjects);


    // =====================================
    // DELETE PROJECT
    // =====================================

    projectsList.addEventListener("click", async (event) => {

        const deleteButton = event.target.closest("[data-delete-id]");

        if (!deleteButton) return;

        const projectId = deleteButton.dataset.deleteId;

        const confirmDelete = confirm(
            "Apakah Anda yakin ingin menghapus project ini? Data yang dihapus tidak dapat dikembalikan."
        );

        if (!confirmDelete) return;

        deleteButton.disabled = true;

        try {

            const { error } = await supabaseClient
                .from("projects")
                .delete()
                .eq("id", projectId);

            if (error) throw error;

            // Hapus dari daftar lokal
            allProjects = allProjects.filter(
                project => String(project.id) !== String(projectId)
            );

            // Perbarui tampilan
            renderProjects();

            alert("Project berhasil dihapus!");

        } catch (error) {

            console.error("Delete project error:", error);

            alert("Gagal menghapus project: " + error.message);

            deleteButton.disabled = false;

        }

    });

    // =====================================
    // LOGOUT
    // =====================================

    logoutButton.addEventListener("click", async () => {

        const confirmLogout = confirm(
            "Apakah Anda yakin ingin keluar?"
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

    emailElement.textContent =
        user.email || "Administrator";

    dashboard.hidden = false;

    await loadProjects();

});
