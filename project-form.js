
document.addEventListener("DOMContentLoaded", async () => {

    // =====================================
    // ELEMENTS
    // =====================================

    const dashboard = document.getElementById("dashboard-app");
    const emailElement = document.getElementById("admin-email");
    const logoutButton = document.getElementById("logout-button");

    const form = document.getElementById("project-form");
    const pageTitle = document.getElementById("page-title");
    const formHeading = document.getElementById("form-heading");
    const messageElement = document.getElementById("form-message");
    const saveButton = document.getElementById("save-button");

    const titleInput = document.getElementById("title");
    const slugInput = document.getElementById("slug");
    const descriptionInput = document.getElementById("description");
    const categoryInput = document.getElementById("category");
    const technologiesInput = document.getElementById("technologies");

    const coverFileInput = document.getElementById("cover_image_file");
    const coverPreview = document.getElementById("cover-preview");
    const coverDropzone = document.getElementById("cover-dropzone");
    const coverDropContent = document.getElementById("cover-drop-content");
    const removeCoverButton = document.getElementById("remove-cover");

    const demoInput = document.getElementById("demo_url");
    const githubInput = document.getElementById("github_url");
    const statusInput = document.getElementById("status");
    const orderInput = document.getElementById("sort_order");
    const featuredInput = document.getElementById("is_featured");

    let selectedCoverFile = null;
    let existingCoverURL = "";
    let previewObjectURL = null;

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
    // PROJECT ID
    // =====================================

    const params = new URLSearchParams(window.location.search);
    const projectId = params.get("id");

    const isEditMode = Boolean(projectId);

    if (isEditMode) {
        pageTitle.textContent = "Edit Project";
        formHeading.textContent = "Update Project Information";
        saveButton.innerHTML = "<span>✓</span> Update Project";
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
    // MESSAGE
    // =====================================

    function showMessage(message, type = "error") {

        messageElement.textContent = message;
        messageElement.className = "form-message " + type;

        messageElement.scrollIntoView({
            behavior: "smooth",
            block: "center"
        });

    }

    // =====================================
    // GENERATE SLUG
    // =====================================

    function generateSlug(value) {

        return value
            .toLowerCase()
            .trim()
            .normalize("NFD")
            .replace(/[\u0300-\u036f]/g, "")
            .replace(/[^a-z0-9]+/g, "-")
            .replace(/^-+|-+$/g, "");

    }

    // =====================================
    // NORMALIZE TECHNOLOGIES
    // =====================================

    function normalizeTechnologies(value) {

        return [...new Set(
            value
                .split(",")
                .map(item => item.trim())
                .filter(item => item.length > 0)
        )];

    }

    // =====================================
    // AUTO SLUG
    // =====================================

    let slugManuallyEdited = false;

    slugInput.addEventListener("input", () => {
        slugManuallyEdited = true;
    });

    titleInput.addEventListener("input", () => {

        if (!slugManuallyEdited) {
            slugInput.value = generateSlug(titleInput.value);
        }

    });

    // =====================================
    // URL VALIDATION
    // =====================================

    function validateOptionalURL(value, label) {

        const trimmedValue = value.trim();

        if (!trimmedValue) return null;

        try {

            const url = new URL(trimmedValue);

            if (
                url.protocol !== "https:" &&
                url.protocol !== "http:"
            ) {
                throw new Error();
            }

            return url.href;

        } catch (error) {

            throw new Error(
                label + " harus menggunakan URL HTTP atau HTTPS yang valid."
            );

        }

    }

    // =====================================
    // COVER IMAGE PREVIEW
    // =====================================

    function displayCoverPreview(src) {

        coverPreview.src = src;
        coverPreview.hidden = false;

        coverDropContent.hidden = true;
        removeCoverButton.hidden = false;

    }

    function resetCoverPreview() {

        if (previewObjectURL) {
            URL.revokeObjectURL(previewObjectURL);
            previewObjectURL = null;
        }

        coverPreview.src = "";
        coverPreview.hidden = true;

        coverDropContent.hidden = false;
        removeCoverButton.hidden = true;

    }

    function handleCoverFile(file) {

        if (!file) return;

        const allowedTypes = [
            "image/jpeg",
            "image/png",
            "image/webp"
        ];

        if (!allowedTypes.includes(file.type)) {

            alert("Format gambar harus JPG, PNG, atau WebP.");

            coverFileInput.value = "";

            return;
        }

        if (file.size > 5 * 1024 * 1024) {

            alert("Ukuran gambar maksimal 5 MB.");

            coverFileInput.value = "";

            return;
        }

        if (previewObjectURL) {
            URL.revokeObjectURL(previewObjectURL);
        }

        selectedCoverFile = file;

        previewObjectURL = URL.createObjectURL(file);

        displayCoverPreview(previewObjectURL);

    }

    // Klik area upload untuk memilih gambar

    coverDropzone.addEventListener("click", () => {
        coverFileInput.click();
    });

    // Pilih gambar dari komputer

    coverFileInput.addEventListener("change", () => {

        const file = coverFileInput.files[0];

        handleCoverFile(file);

    });

    // Drag over

    coverDropzone.addEventListener("dragover", (event) => {

        event.preventDefault();

        coverDropzone.classList.add("dragover");

    });

    // Drag keluar area

    coverDropzone.addEventListener("dragleave", (event) => {

        if (!coverDropzone.contains(event.relatedTarget)) {
            coverDropzone.classList.remove("dragover");
        }

    });

    // Drop gambar

    coverDropzone.addEventListener("drop", (event) => {

        event.preventDefault();

        coverDropzone.classList.remove("dragover");

        const file = event.dataTransfer.files[0];

        handleCoverFile(file);

    });

    // Hapus atau reset gambar

    removeCoverButton.addEventListener("click", (event) => {

        event.preventDefault();
        event.stopPropagation();

        selectedCoverFile = null;
        existingCoverURL = "";

        coverFileInput.value = "";

        resetCoverPreview();

    });

    // =====================================
    // UPLOAD COVER IMAGE TO SUPABASE
    // =====================================

    async function uploadCoverImage(file) {

        const safeName = file.name.replace(
            /[^a-zA-Z0-9._-]/g,
            "-"
        );

        const filePath =
            "projects/" + Date.now() + "-" + safeName;

        const { error } = await supabaseClient
            .storage
            .from("project-image")
            .upload(filePath, file, {
                cacheControl: "3600",
                upsert: false,
                contentType: file.type
            });

        if (error) {
            throw error;
        }

        const { data } = supabaseClient
            .storage
            .from("project-image")
            .getPublicUrl(filePath);

        return data.publicUrl;

    }

    // =====================================
    // LOAD PROJECT FOR EDIT
    // =====================================

    async function loadProject() {

        try {

            const { data, error } = await supabaseClient
                .from("projects")
                .select(`
                    id,
                    title,
                    slug,
                    description,
                    status,
                    category,
                    technologies,
                    cover_image_url,
                    demo_url,
                    github_url,
                    sort_order,
                    is_featured
                `)
                .eq("id", projectId)
                .maybeSingle();

            if (error) throw error;

            if (!data) {
                throw new Error("Project tidak ditemukan.");
            }

            titleInput.value = data.title || "";
            slugInput.value = data.slug || "";
            descriptionInput.value = data.description || "";
            categoryInput.value = data.category || "";

            technologiesInput.value =
                Array.isArray(data.technologies)
                    ? data.technologies.join(", ")
                    : "";

            existingCoverURL = data.cover_image_url || "";

            if (existingCoverURL) {

                displayCoverPreview(existingCoverURL);

            }

            demoInput.value = data.demo_url || "";
            githubInput.value = data.github_url || "";

            statusInput.value = data.status || "draft";

            orderInput.value = data.sort_order ?? 0;

            featuredInput.checked = Boolean(data.is_featured);

            slugManuallyEdited = true;

        } catch (error) {

            console.error("Load project error:", error);

            showMessage(
                "Gagal mengambil data project: " + error.message,
                "error"
            );

            saveButton.disabled = true;

        }

    }

    // =====================================
    // SAVE PROJECT
    // =====================================

    form.addEventListener("submit", async (event) => {

        event.preventDefault();

        saveButton.disabled = true;
        saveButton.textContent = "Saving...";

        messageElement.className = "form-message";

        try {

            const title = titleInput.value.trim();

            const slug = generateSlug(slugInput.value);

            if (!title) {
                throw new Error("Project title wajib diisi.");
            }

            if (!slug) {
                throw new Error("Project slug wajib diisi.");
            }

            if (!["draft", "published"].includes(statusInput.value)) {
                throw new Error("Status project tidak valid.");
            }

            const technologies = normalizeTechnologies(
                technologiesInput.value
            );

            // Jika ada gambar baru, upload ke Supabase.
            // Jika tidak, gunakan gambar lama.
            // Jika gambar dihapus, URL menjadi null.

            const coverImageURL = selectedCoverFile
                ? await uploadCoverImage(selectedCoverFile)
                : existingCoverURL || null;

            const projectData = {

                title: title,

                slug: slug,

                description: descriptionInput.value.trim(),

                category: categoryInput.value.trim() || null,

                technologies: technologies,

                cover_image_url: coverImageURL,

                demo_url: validateOptionalURL(
                    demoInput.value,
                    "Demo URL"
                ),

                github_url: validateOptionalURL(
                    githubInput.value,
                    "GitHub URL"
                ),

                status: statusInput.value,

                sort_order: Number(orderInput.value) || 0,

                is_featured: featuredInput.checked

            };

            let result;

            if (isEditMode) {

                result = await supabaseClient
                    .from("projects")
                    .update(projectData)
                    .eq("id", projectId)
                    .select("id")
                    .single();

            } else {

                result = await supabaseClient
                    .from("projects")
                    .insert([projectData])
                    .select("id")
                    .single();

            }

            if (result.error) {
                throw result.error;
            }

            showMessage(
                isEditMode
                    ? "Project berhasil diperbarui!"
                    : "Project baru berhasil ditambahkan!",
                "success"
            );

            saveButton.textContent = "Saved!";

            setTimeout(() => {
                window.location.href = "projects.html";
            }, 1200);

        } catch (error) {

            console.error("Save project error:", error);

            showMessage(
                "Gagal menyimpan project: " + error.message,
                "error"
            );

            saveButton.disabled = false;

            saveButton.innerHTML = isEditMode
                ? "<span>✓</span> Update Project"
                : "<span>✓</span> Save Project";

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

    if (isEditMode) {
        await loadProject();
    }

});
