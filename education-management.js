
document.addEventListener("DOMContentLoaded", async () => {

    const dashboard = document.getElementById("dashboard-app");
    const emailElement = document.getElementById("admin-email");
    const logoutButton = document.getElementById("logout-button");
    const form = document.getElementById("education-form");
    const list = document.getElementById("education-list");
    const status = document.getElementById("education-status");
    const saveButton = document.getElementById("save-button");
    const cancelButton = document.getElementById("cancel-button");

    if (typeof supabaseClient === "undefined" || !supabaseClient) {
        alert("Supabase configuration tidak ditemukan.");
        return;
    }

    const el = id => document.getElementById(id);
    const value = id => el(id).value.trim();

    const escapeHTML = input =>
        String(input ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[char]));

    const formatDate = date =>
        date
            ? new Date(`${date}T00:00:00`).toLocaleDateString("en-US", {
                month: "short",
                year: "numeric"
            })
            : "Present";

    async function verifyAdmin() {

        const { data, error } = await supabaseClient.auth.getSession();

        if (error) throw error;

        const user = data.session?.user;

        if (!user) {
            window.location.replace("login.html");
            return null;
        }

        const {
            data: admin,
            error: adminError
        } = await supabaseClient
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
    }

    function resetForm() {

        form.reset();

        el("education-id").value = "";
        el("sort_order").value = "0";
        el("is_visible").checked = true;

        el("form-heading").textContent = "Add Education";

        saveButton.textContent = "Save Education";
        cancelButton.hidden = true;

        status.textContent = "";
    }

    async function loadEducation() {

        list.innerHTML = "<p>Loading education data...</p>";

        const {
            data,
            error
        } = await supabaseClient
            .from("education")
            .select("*")
            .order("sort_order", { ascending: true })
            .order("created_at", { ascending: false });

        if (error) {

            console.error(error);

            list.innerHTML =
                `<p>Gagal memuat data: ${escapeHTML(error.message)}</p>`;

            return;
        }

        if (!data.length) {

            list.innerHTML =
                "<p>Belum ada data pendidikan. Tambahkan data melalui formulir di atas.</p>";

            return;
        }

        list.innerHTML = data.map(item => {

            const period =
                `${formatDate(item.start_date)} – ${
                    item.is_current
                        ? "Present"
                        : formatDate(item.end_date)
                }`;

            return `
                <article class="education-item">

                    <h3>${escapeHTML(item.institution)}</h3>

                    <p>
                        <strong>
                            ${escapeHTML(
                                [item.degree, item.field_of_study]
                                    .filter(Boolean)
                                    .join(" · ")
                            )}
                        </strong>
                    </p>

                    <p>
                        ${escapeHTML(item.location || "")}
                        ${item.location ? " · " : ""}
                        ${escapeHTML(period)}
                    </p>

                    ${
                        item.description
                            ? `<p>${escapeHTML(item.description)}</p>`
                            : ""
                    }

                    <span class="education-status">
                        ${item.is_visible ? "VISIBLE" : "HIDDEN"}
                    </span>

                    <div class="item-actions">

                        <button
                            type="button"
                            class="education-btn"
                            data-edit="${item.id}">
                            Edit
                        </button>

                        <button
                            type="button"
                            class="education-btn secondary"
                            data-toggle="${item.id}"
                            data-visible="${item.is_visible}">
                            ${item.is_visible ? "Hide" : "Show"}
                        </button>

                        <button
                            type="button"
                            class="education-btn danger"
                            data-delete="${item.id}">
                            Delete
                        </button>

                    </div>

                </article>
            `;

        }).join("");
    }

    form.addEventListener("submit", async event => {

        event.preventDefault();

        status.textContent = "Saving education...";
        saveButton.disabled = true;

        const current = el("is_current").checked;

        const payload = {

            institution: value("institution"),

            degree: value("degree") || null,

            field_of_study:
                value("field_of_study") || null,

            location:
                value("location") || null,

            start_date:
                value("start_date") || null,

            end_date:
                current
                    ? null
                    : (value("end_date") || null),

            is_current: current,

            description:
                value("description") || null,

            sort_order:
                Number(el("sort_order").value) || 0,

            is_visible:
                el("is_visible").checked

        };

        const id = value("education-id");

        try {

            const query = id
                ? supabaseClient
                    .from("education")
                    .update(payload)
                    .eq("id", id)
                : supabaseClient
                    .from("education")
                    .insert(payload);

            const { error } = await query;

            if (error) throw error;

            status.textContent = id
                ? "Education berhasil diperbarui."
                : "Education berhasil ditambahkan.";

            resetForm();

            await loadEducation();

        } catch (error) {

            console.error(error);

            status.textContent =
                "Gagal menyimpan education: " + error.message;

        } finally {

            saveButton.disabled = false;

        }

    });

    list.addEventListener("click", async event => {

        const editId = event.target.dataset.edit;
        const deleteId = event.target.dataset.delete;
        const toggleId = event.target.dataset.toggle;

        if (editId) {

            const {
                data,
                error
            } = await supabaseClient
                .from("education")
                .select("*")
                .eq("id", editId)
                .single();

            if (error) {

                status.textContent =
                    "Gagal mengambil data: " + error.message;

                return;
            }

            [
                "institution",
                "degree",
                "field_of_study",
                "location",
                "start_date",
                "end_date",
                "description",
                "sort_order"
            ].forEach(key => {

                el(key).value =
                    data[key] ?? (key === "sort_order" ? 0 : "");

            });

            el("education-id").value = data.id;

            el("is_current").checked = !!data.is_current;
            el("is_visible").checked = !!data.is_visible;

            el("form-heading").textContent = "Edit Education";

            saveButton.textContent = "Update Education";
            cancelButton.hidden = false;

            form.scrollIntoView({
                behavior: "smooth",
                block: "start"
            });

        }

        if (toggleId) {

            const currentlyVisible =
                event.target.dataset.visible === "true";

            const { error } = await supabaseClient
                .from("education")
                .update({
                    is_visible: !currentlyVisible
                })
                .eq("id", toggleId);

            if (error) {

                status.textContent =
                    "Gagal mengubah visibilitas: " + error.message;

                return;
            }

            await loadEducation();

        }

        if (deleteId && confirm("Yakin ingin menghapus data pendidikan ini?")) {

            const { error } = await supabaseClient
                .from("education")
                .delete()
                .eq("id", deleteId);

            if (error) {

                status.textContent =
                    "Gagal menghapus data: " + error.message;

                return;
            }

            status.textContent =
                "Data pendidikan berhasil dihapus.";

            await loadEducation();

        }

    });

    cancelButton.addEventListener("click", resetForm);

    logoutButton.addEventListener("click", async () => {

        if (!confirm("Apakah Anda yakin ingin keluar dari dashboard?")) {
            return;
        }

        const { error } = await supabaseClient.auth.signOut();

        if (error) {
            alert("Gagal logout: " + error.message);
            return;
        }

        window.location.replace("login.html");

    });

    try {

        const user = await verifyAdmin();

        if (!user) return;

        emailElement.textContent =
            user.email || "Administrator";

        await loadEducation();

        dashboard.hidden = false;

    } catch (error) {

        console.error(error);

        alert(
            "Gagal memverifikasi admin: " + error.message
        );

        window.location.replace("login.html");

    }

});
