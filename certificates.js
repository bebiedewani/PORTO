
document.addEventListener("DOMContentLoaded", async () => {

    // =====================================
    // ELEMENTS
    // =====================================

    const form = document.getElementById("certificateForm");
    const certificateList = document.getElementById("certificateList");
    const logoutBtn = document.getElementById("logoutBtn");
    const cancelBtn = document.getElementById("cancelBtn");
    const saveBtn = document.getElementById("saveBtn");

    const imageInput = document.getElementById("certificateImage");
    const dropzone = document.getElementById("certificateDropzone");
    const preview = document.getElementById("certificatePreview");
    const previewContainer = document.getElementById("imagePreviewContainer");
    const uploadPlaceholder = document.getElementById("uploadPlaceholder");
    const removeImageBtn = document.getElementById("removeCertificateImage");

    const certificateIdInput = document.getElementById("certificateId");
    const certificateNameInput = document.getElementById("certificateName");
    const issuerInput = document.getElementById("issuer");
    const issueDateInput = document.getElementById("issueDate");
    const expiryDateInput = document.getElementById("expiryDate");
    const credentialIdInput = document.getElementById("credentialId");
    const credentialUrlInput = document.getElementById("credentialUrl");
    const descriptionInput = document.getElementById("description");
    const sortOrderInput = document.getElementById("sortOrder");
    const isVisibleInput = document.getElementById("isVisible");
    const formTitle = document.getElementById("formTitle");

    // =====================================
    // CHECK ELEMENTS
    // =====================================

    if (
        !form ||
        !certificateList ||
        !saveBtn ||
        !imageInput ||
        !dropzone ||
        !preview ||
        !previewContainer ||
        !uploadPlaceholder ||
        !removeImageBtn ||
        !certificateIdInput ||
        !certificateNameInput ||
        !issuerInput ||
        !issueDateInput ||
        !expiryDateInput ||
        !credentialIdInput ||
        !credentialUrlInput ||
        !descriptionInput ||
        !sortOrderInput ||
        !isVisibleInput ||
        !formTitle
    ) {
        console.error("Certificate HTML elements are incomplete.");
        return;
    }

    if (typeof supabaseClient === "undefined") {
        alert("Supabase connection is unavailable.");
        return;
    }

    // =====================================
    // CONFIGURATION
    // =====================================

    const BUCKET_NAME = "certificates";
    const MAX_FILE_SIZE = 5 * 1024 * 1024;

    const ALLOWED_TYPES = [
        "image/png",
        "image/jpeg",
        "image/webp"
    ];

    let selectedCertificateFile = null;
    let currentImageUrl = "";
    let imageRemoved = false;

    // =====================================
    // ADMIN AUTHENTICATION
    // =====================================

    const {
        data: { session },
        error: sessionError
    } = await supabaseClient.auth.getSession();

    if (sessionError || !session) {
        window.location.href = "login.html";
        return;
    }

    const { data: admin, error: adminError } = await supabaseClient
        .from("admin_users")
        .select("user_id")
        .eq("user_id", session.user.id)
        .maybeSingle();

    if (adminError || !admin) {
        alert("You do not have administrator access.");
        await supabaseClient.auth.signOut();
        window.location.href = "login.html";
        return;
    }

    // =====================================
    // HTML ESCAPE
    // =====================================

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[char]));
    }

    // =====================================
    // IMAGE VALIDATION
    // =====================================

    function validateImage(file) {

        if (!file) return false;

        if (!ALLOWED_TYPES.includes(file.type)) {
            alert("Only PNG, JPG, JPEG, and WEBP images are allowed.");
            return false;
        }

        if (file.size > MAX_FILE_SIZE) {
            alert("Maximum image size is 5 MB.");
            return false;
        }

        return true;
    }

    // =====================================
    // SHOW IMAGE PREVIEW
    // =====================================

    function showImagePreview(file) {

        if (!file) return;

        if (!validateImage(file)) {
            imageInput.value = "";
            return;
        }

        selectedCertificateFile = file;
        imageRemoved = false;

        const reader = new FileReader();

        reader.onload = event => {
            preview.src = event.target.result;

            previewContainer.hidden = false;
            uploadPlaceholder.hidden = true;
        };

        reader.onerror = () => {
            alert("Unable to preview this image.");
        };

        reader.readAsDataURL(file);
    }

    // =====================================
    // SHOW EXISTING IMAGE
    // =====================================

    function showExistingImage(url) {

        if (!url) return;

        preview.src = url;

        previewContainer.hidden = false;
        uploadPlaceholder.hidden = true;
    }

    // =====================================
    // CLICK TO UPLOAD
    // =====================================

    dropzone.addEventListener("click", event => {

        if (event.target.closest("#removeCertificateImage")) {
            return;
        }

        imageInput.click();
    });

    // Keyboard accessibility
    dropzone.addEventListener("keydown", event => {

        if (event.target !== dropzone) return;

        if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            imageInput.click();
        }
    });

    // =====================================
    // FILE INPUT CHANGE
    // =====================================

    imageInput.addEventListener("change", () => {

        const file = imageInput.files[0];

        if (file) {
            showImagePreview(file);
        }
    });

    // =====================================
    // DRAG AND DROP
    // =====================================

    ["dragenter", "dragover"].forEach(eventName => {

        dropzone.addEventListener(eventName, event => {

            event.preventDefault();
            event.stopPropagation();

            dropzone.classList.add("dragover");

        });

    });

    ["dragleave", "dragend"].forEach(eventName => {

        dropzone.addEventListener(eventName, event => {

            event.preventDefault();
            event.stopPropagation();

            dropzone.classList.remove("dragover");

        });

    });

    dropzone.addEventListener("drop", event => {

        event.preventDefault();
        event.stopPropagation();

        dropzone.classList.remove("dragover");

        const files = event.dataTransfer.files;

        if (!files || files.length === 0) return;

        const file = files[0];

        if (!validateImage(file)) return;

        // Put dropped file into input
        const transfer = new DataTransfer();

        transfer.items.add(file);

        imageInput.files = transfer.files;

        showImagePreview(file);

    });

    // =====================================
    // REMOVE IMAGE
    // =====================================

    removeImageBtn.addEventListener("click", event => {

        event.preventDefault();
        event.stopPropagation();

        selectedCertificateFile = null;
        currentImageUrl = "";
        imageRemoved = true;

        imageInput.value = "";
        preview.src = "";

        previewContainer.hidden = true;
        uploadPlaceholder.hidden = false;
    });

    // =====================================
    // UPLOAD IMAGE TO SUPABASE
    // =====================================

    async function uploadCertificateImage(file) {

        const extension = file.name.split(".").pop().toLowerCase();

        const filePath =
            `${session.user.id}/${Date.now()}-${crypto.randomUUID()}.${extension}`;

        const { data, error } = await supabaseClient.storage
            .from(BUCKET_NAME)
            .upload(filePath, file, {
                contentType: file.type,
                cacheControl: "3600",
                upsert: false
            });

        if (error) {
            throw error;
        }

        const { data: publicData } = supabaseClient.storage
            .from(BUCKET_NAME)
            .getPublicUrl(data.path);

        return publicData.publicUrl;
    }

    // =====================================
    // GET STORAGE PATH
    // =====================================

    function getStoragePath(url) {

        if (!url) return null;

        try {

            const parsedUrl = new URL(url);

            const marker =
                `/storage/v1/object/public/${BUCKET_NAME}/`;

            const index = parsedUrl.pathname.indexOf(marker);

            if (index === -1) return null;

            return decodeURIComponent(
                parsedUrl.pathname.substring(index + marker.length)
            );

        } catch (error) {

            console.error("Invalid storage URL:", error);

            return null;
        }
    }

    // =====================================
    // DELETE STORAGE IMAGE
    // =====================================

    async function deleteStorageImage(url) {

        const path = getStoragePath(url);

        if (!path) return;

        const { error } = await supabaseClient.storage
            .from(BUCKET_NAME)
            .remove([path]);

        if (error) {
            console.error("Storage delete error:", error);
        }
    }

    // =====================================
    // RESET FORM
    // =====================================

    function resetForm() {

        form.reset();

        certificateIdInput.value = "";

        formTitle.textContent = "Add New Certificate";
        saveBtn.textContent = "Save Certificate";

        isVisibleInput.checked = true;
        sortOrderInput.value = 0;

        selectedCertificateFile = null;
        currentImageUrl = "";
        imageRemoved = false;

        imageInput.value = "";
        preview.src = "";

        previewContainer.hidden = true;
        uploadPlaceholder.hidden = false;

        saveBtn.disabled = false;
    }

    // =====================================
    // LOAD CERTIFICATES
    // =====================================

    async function loadCertificates() {

        certificateList.innerHTML =
            "<p>Loading certificates...</p>";

        const { data, error } = await supabaseClient
            .from("certificates")
            .select("*")
            .order("sort_order", { ascending: true });

        if (error) {

            console.error("Load certificates error:", error);

            certificateList.innerHTML =
                "<p>Unable to load certificates.</p>";

            return;
        }

        if (!data || data.length === 0) {

            certificateList.innerHTML =
                "<p>No certificates added yet.</p>";

            return;
        }

        certificateList.innerHTML = data.map(item => `

            <div class="management-card">

                ${item.image_url ? `
                    <img
                        src="${escapeHTML(item.image_url)}"
                        alt="${escapeHTML(item.certificate_name)}"
                        style="
                            width: 120px;
                            height: 100px;
                            object-fit: contain;
                            border-radius: 8px;
                        "
                    >
                ` : ""}

                <div class="management-info">

                    <h3>
                        ${escapeHTML(item.certificate_name)}
                    </h3>

                    <p>
                        Issued by: ${escapeHTML(item.issuer)}
                    </p>

                    <p>
                        ${item.issue_date
                            ? escapeHTML(item.issue_date)
                            : "Issue date not specified"}
                    </p>

                    <p>
                        Status: ${item.is_visible ? "Visible" : "Hidden"}
                    </p>

                    <div class="certificate-actions">

                        <button
                            type="button"
                            data-action="edit"
                            data-id="${escapeHTML(item.id)}">
                            Edit
                        </button>

                        <button
                            type="button"
                            data-action="toggle"
                            data-id="${escapeHTML(item.id)}">
                            ${item.is_visible ? "Hide" : "Show"}
                        </button>

                        <button
                            type="button"
                            data-action="delete"
                            data-id="${escapeHTML(item.id)}">
                            Delete
                        </button>

                    </div>

                </div>

            </div>

        `).join("");

        // =================================
        // EDIT, TOGGLE, DELETE
        // =================================

        certificateList
            .querySelectorAll("button[data-action]")
            .forEach(button => {

                button.addEventListener("click", async () => {

                    const id = button.dataset.id;
                    const action = button.dataset.action;

                    const certificate = data.find(
                        item => String(item.id) === String(id)
                    );

                    if (!certificate) return;

                    // EDIT CERTIFICATE

                    if (action === "edit") {

                        resetForm();

                        certificateIdInput.value = certificate.id;

                        certificateNameInput.value =
                            certificate.certificate_name || "";

                        issuerInput.value =
                            certificate.issuer || "";

                        issueDateInput.value =
                            certificate.issue_date || "";

                        expiryDateInput.value =
                            certificate.expiry_date || "";

                        credentialIdInput.value =
                            certificate.credential_id || "";

                        credentialUrlInput.value =
                            certificate.credential_url || "";

                        descriptionInput.value =
                            certificate.description || "";

                        sortOrderInput.value =
                            certificate.sort_order ?? 0;

                        isVisibleInput.checked =
                            certificate.is_visible;

                        currentImageUrl =
                            certificate.image_url || "";

                        if (currentImageUrl) {
                            showExistingImage(currentImageUrl);
                        }

                        formTitle.textContent = "Edit Certificate";
                        saveBtn.textContent = "Update Certificate";

                        form.scrollIntoView({
                            behavior: "smooth"
                        });
                    }

                    // TOGGLE VISIBILITY

                    if (action === "toggle") {

                        const { error } = await supabaseClient
                            .from("certificates")
                            .update({
                                is_visible: !certificate.is_visible
                            })
                            .eq("id", id);

                        if (error) {

                            alert(
                                "Failed to update visibility: " +
                                error.message
                            );

                            return;
                        }

                        await loadCertificates();
                    }

                    // DELETE CERTIFICATE

                    if (action === "delete") {

                        if (!confirm(
                            "Are you sure you want to delete this certificate?"
                        )) {
                            return;
                        }

                        const { error } = await supabaseClient
                            .from("certificates")
                            .delete()
                            .eq("id", id);

                        if (error) {

                            alert(
                                "Failed to delete certificate: " +
                                error.message
                            );

                            return;
                        }

                        await deleteStorageImage(certificate.image_url);

                        alert("Certificate deleted successfully.");

                        resetForm();

                        await loadCertificates();
                    }

                });

            });
    }

    // =====================================
    // SAVE / UPDATE CERTIFICATE
    // =====================================

    form.addEventListener("submit", async event => {

        event.preventDefault();

        const id = certificateIdInput.value;
        const oldImageUrl = currentImageUrl;

        saveBtn.disabled = true;
        saveBtn.textContent = "Saving...";

        let uploadedImageUrl = null;

        try {

            let imageUrl = currentImageUrl;

            // UPLOAD NEW IMAGE

            if (selectedCertificateFile) {

                uploadedImageUrl = await uploadCertificateImage(
                    selectedCertificateFile
                );

                imageUrl = uploadedImageUrl;
            }

            // REMOVE IMAGE

            if (imageRemoved) {
                imageUrl = null;
            }

            // DATABASE DATA

            const certificateData = {

                certificate_name:
                    certificateNameInput.value.trim(),

                issuer:
                    issuerInput.value.trim(),

                issue_date:
                    issueDateInput.value || null,

                expiry_date:
                    expiryDateInput.value || null,

                credential_id:
                    credentialIdInput.value.trim() || null,

                credential_url:
                    credentialUrlInput.value.trim() || null,

                image_url:
                    imageUrl || null,

                description:
                    descriptionInput.value.trim() || null,

                sort_order:
                    Number(sortOrderInput.value) || 0,

                is_visible:
                    isVisibleInput.checked

            };

            let result;

            if (id) {

                result = await supabaseClient
                    .from("certificates")
                    .update(certificateData)
                    .eq("id", id);

            } else {

                result = await supabaseClient
                    .from("certificates")
                    .insert([certificateData]);

            }

            if (result.error) {
                throw result.error;
            }

            // DELETE OLD IMAGE AFTER SUCCESSFUL UPDATE

            if (
                id &&
                oldImageUrl &&
                (selectedCertificateFile || imageRemoved)
            ) {
                await deleteStorageImage(oldImageUrl);
            }

            alert(
                id
                    ? "Certificate updated successfully."
                    : "Certificate added successfully."
            );

            resetForm();

            await loadCertificates();

        } catch (error) {

            console.error("Certificate save error:", error);

            // CLEAN UP UPLOADED IMAGE IF DATABASE SAVE FAILS

            if (uploadedImageUrl) {
                await deleteStorageImage(uploadedImageUrl);
            }

            alert(
                "Failed to save certificate: " + error.message
            );

        } finally {

            saveBtn.disabled = false;

            saveBtn.textContent = certificateIdInput.value
                ? "Update Certificate"
                : "Save Certificate";
        }
    });

    // =====================================
    // CANCEL
    // =====================================

    if (cancelBtn) {

        cancelBtn.addEventListener("click", () => {
            resetForm();
        });

    }

    // =====================================
    // LOGOUT
    // =====================================

    if (logoutBtn) {

        logoutBtn.addEventListener("click", async () => {

            await supabaseClient.auth.signOut();

            window.location.href = "login.html";

        });

    }

    // =====================================
    // INITIAL LOAD
    // =====================================

    resetForm();

    await loadCertificates();

});
