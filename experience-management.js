
document.addEventListener("DOMContentLoaded", async () => {

    const form = document.getElementById("experience-form");
    const list = document.getElementById("experience-list");
    const status = document.getElementById("experience-status");
    const saveButton = document.getElementById("save-button");
    const cancelButton = document.getElementById("cancel-button");

    if (typeof supabaseClient === "undefined") {
        list.textContent = "Supabase connection unavailable.";
        return;
    }

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, char => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#39;"
        }[char]));
    }

    function getValue(id) {
        return document.getElementById(id).value.trim();
    }

    function showStatus(message, success = false) {
        status.textContent = message;
        status.style.color = success ? "green" : "#dc2626";
    }

    function resetForm() {
        form.reset();
        document.getElementById("experience-id").value = "";
        document.getElementById("sort-order").value = 1;
        document.getElementById("is-visible").checked = true;
        document.getElementById("end-date").disabled = false;

        saveButton.textContent = "Save Experience";
        cancelButton.hidden = true;
    }

    document.getElementById("is-current").addEventListener("change", event => {
        const endDate = document.getElementById("end-date");

        endDate.disabled = event.target.checked;

        if (event.target.checked) {
            endDate.value = "";
        }
    });

    // CHECK ADMIN LOGIN
    const { data: sessionData } =
        await supabaseClient.auth.getSession();

    const session = sessionData.session;

    if (!session) {
        window.location.href = "login.html";
        return;
    }

    const { data: admin, error: adminError } =
        await supabaseClient
            .from("admin_users")
            .select("user_id")
            .eq("user_id", session.user.id)
            .maybeSingle();

    if (adminError || !admin) {
        await supabaseClient.auth.signOut();
        window.location.href = "login.html";
        return;
    }

    // LOAD EXPERIENCE
    async function loadExperience() {

        list.innerHTML = "<p>Loading experience...</p>";

        const { data, error } = await supabaseClient
            .from("experience")
            .select("*")
            .order("sort_order", { ascending: true });

        if (error) {
            console.error(error);
            list.textContent = "Failed to load experience.";
            return;
        }

        if (!data || data.length === 0) {
            list.textContent = "No experience added yet.";
            return;
        }

        list.innerHTML = data.map(item => {

            const period =
                `${item.start_date || "Not specified"} – ${
                    item.is_current ? "Present" : (item.end_date || "Not specified")
                }`;

            return `
                <article class="experience-card">

                    <h3>${escapeHTML(item.position)}</h3>

                    <p><strong>${escapeHTML(item.company)}</strong></p>

                    <p>${escapeHTML(item.employment_type || "")}</p>

                    <p>${escapeHTML(item.location || "")}</p>

                    <p>${escapeHTML(period)}</p>

                    <p>${escapeHTML(item.description || "")}</p>

                    <p>
                        Visibility:
                        ${item.is_visible ? "Visible" : "Hidden"}
                    </p>

                    <div class="actions">

                        <button
                            type="button"
                            class="edit-btn"
                            data-action="edit"
                            data-id="${escapeHTML(item.id)}">
                            Edit
                        </button>

                        <button
                            type="button"
                            class="visibility-btn"
                            data-action="visibility"
                            data-id="${escapeHTML(item.id)}"
                            data-visible="${item.is_visible}">
                            ${item.is_visible ? "Hide" : "Show"}
                        </button>

                        <button
                            type="button"
                            class="delete-btn"
                            data-action="delete"
                            data-id="${escapeHTML(item.id)}">
                            Delete
                        </button>

                    </div>

                </article>
            `;
        }).join("");
    }

    // SAVE EXPERIENCE
    form.addEventListener("submit", async event => {

        event.preventDefault();

        const id = getValue("experience-id");
        const startDate = getValue("start-date");
        const endDate = getValue("end-date");
        const isCurrent = document.getElementById("is-current").checked;

        if (startDate && endDate && endDate < startDate) {
            showStatus("End date cannot be earlier than start date.");
            return;
        }

        const experienceData = {
            company: getValue("company"),
            position: getValue("position"),
            employment_type: getValue("employment-type") || null,
            location: getValue("location") || null,
            start_date: startDate || null,
            end_date: isCurrent ? null : (endDate || null),
            is_current: isCurrent,
            description: getValue("description") || null,
            sort_order: Number(getValue("sort-order")) || 0,
            is_visible: document.getElementById("is-visible").checked
        };

        saveButton.disabled = true;
        saveButton.textContent = "Saving...";

        try {

            let result;

            if (id) {

                result = await supabaseClient
                    .from("experience")
                    .update(experienceData)
                    .eq("id", id);

            } else {

                result = await supabaseClient
                    .from("experience")
                    .insert([experienceData]);

            }

            if (result.error) throw result.error;

            showStatus("Experience saved successfully.", true);

            resetForm();

            await loadExperience();

        } catch (error) {

            console.error(error);
            showStatus("Failed to save experience: " + error.message);

        } finally {

            saveButton.disabled = false;
            saveButton.textContent = "Save Experience";

        }

    });

    // EDIT / DELETE / VISIBILITY
    list.addEventListener("click", async event => {

        const button = event.target.closest("button[data-action]");

        if (!button) return;

        const id = button.dataset.id;
        const action = button.dataset.action;

        if (action === "edit") {

            const { data, error } = await supabaseClient
                .from("experience")
                .select("*")
                .eq("id", id)
                .single();

            if (error) {
                showStatus(error.message);
                return;
            }

            document.getElementById("experience-id").value = data.id;
            document.getElementById("company").value = data.company;
            document.getElementById("position").value = data.position;
            document.getElementById("employment-type").value =
                data.employment_type || "";
            document.getElementById("location").value = data.location || "";
            document.getElementById("start-date").value = data.start_date || "";
            document.getElementById("end-date").value = data.end_date || "";
            document.getElementById("description").value =
                data.description || "";
            document.getElementById("sort-order").value = data.sort_order || 0;
            document.getElementById("is-current").checked = data.is_current;
            document.getElementById("is-visible").checked = data.is_visible;

            document.getElementById("end-date").disabled = data.is_current;

            saveButton.textContent = "Update Experience";
            cancelButton.hidden = false;

            form.scrollIntoView({ behavior: "smooth" });

        }

        if (action === "delete") {

            if (!confirm("Are you sure you want to delete this experience?")) {
                return;
            }

            const { error } = await supabaseClient
                .from("experience")
                .delete()
                .eq("id", id);

            if (error) {
                showStatus(error.message);
                return;
            }

            showStatus("Experience deleted successfully.", true);
            await loadExperience();

        }

        if (action === "visibility") {

            const currentVisibility = button.dataset.visible === "true";

            const { error } = await supabaseClient
                .from("experience")
                .update({ is_visible: !currentVisibility })
                .eq("id", id);

            if (error) {
                showStatus(error.message);
                return;
            }

            await loadExperience();

        }

    });

    cancelButton.addEventListener("click", () => {
        resetForm();
        status.textContent = "";
    });

    // LOGOUT
    document.getElementById("logout-button").addEventListener("click", async () => {

        await supabaseClient.auth.signOut();

        window.location.href = "login.html";

    });

    await loadExperience();

});
