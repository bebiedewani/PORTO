
// ========================================
// PORTO - SKILLS MANAGEMENT
// ========================================

document.addEventListener("DOMContentLoaded", async () => {

    // 1. ELEMENTS

    const skillsList = document.getElementById("skills-list");
    const skillsSearch = document.getElementById("skills-search");
    const categoryFilter = document.getElementById("skills-category-filter");
    const messageContainer = document.getElementById("skills-message");

    const modal = document.getElementById("skill-modal");
    const form = document.getElementById("skill-form");

    const addButton = document.getElementById("add-skill-button");
    const closeButton = document.getElementById("close-skill-modal");
    const cancelButton = document.getElementById("cancel-skill");

    const skillId = document.getElementById("skill-id");
    const skillName = document.getElementById("skill-name");
    const skillCategory = document.getElementById("skill-category");
    const skillIcon = document.getElementById("skill-icon");
    const skillProficiency = document.getElementById("skill-proficiency");
    const proficiencyValue = document.getElementById("proficiency-value");
    const skillSort = document.getElementById("skill-sort");
    const skillVisible = document.getElementById("skill-visible");

    const saveButton = document.getElementById("save-skill-button");


    // 2. STATE

    let skillsData = [];


    // 3. HELPER FUNCTIONS

    function escapeHTML(value) {
        return String(value ?? "").replace(/[&<>"']/g, character => ({
            "&": "&amp;",
            "<": "&lt;",
            ">": "&gt;",
            '"': "&quot;",
            "'": "&#039;"
        })[character]);
    }


    function showMessage(message, type = "success") {

        messageContainer.textContent = message;
        messageContainer.className = `skills-message ${type}`;
        messageContainer.style.display = "block";

        window.clearTimeout(showMessage.timeout);

        showMessage.timeout = window.setTimeout(() => {
            messageContainer.style.display = "none";
        }, 4000);
    }


    function openModal() {
        modal.style.display = "flex";
    }


    function closeModal() {
        modal.style.display = "none";
        form.reset();

        skillId.value = "";
        skillProficiency.value = 80;
        proficiencyValue.textContent = "80%";
        skillVisible.checked = true;
    }


    // 4. LOAD SKILLS

    async function loadSkills() {

        skillsList.innerHTML = `
            <div class="skills-loading">
                Loading skills...
            </div>
        `;

        const { data, error } = await supabaseClient
            .from("skills")
            .select("*")
            .order("sort_order", { ascending: true })
            .order("created_at", { ascending: false });

        if (error) {
            console.error("Load skills error:", error);

            skillsList.innerHTML = `
                <div class="skills-empty">
                    Failed to load skills.
                </div>
            `;

            showMessage(error.message, "error");
            return;
        }

        skillsData = data || [];

        updateStatistics();
        updateCategoryFilter();
        renderSkills();
    }


    // 5. UPDATE STATISTICS

    function updateStatistics() {

        const total = skillsData.length;

        const visible = skillsData.filter(skill =>
            skill.is_visible === true
        ).length;

        const categories = new Set(
            skillsData
                .map(skill => skill.category)
                .filter(category => category && category.trim() !== "")
        );

        document.getElementById("skills-total").textContent = total;

        document.getElementById("skills-visible").textContent = visible;

        document.getElementById("skills-categories").textContent =
            categories.size;
    }


    // 6. CATEGORY FILTER

    function updateCategoryFilter() {

        const selectedCategory = categoryFilter.value;

        const categories = [...new Set(
            skillsData
                .map(skill => skill.category)
                .filter(category => category && category.trim() !== "")
        )].sort((a, b) => a.localeCompare(b));

        categoryFilter.innerHTML = `
            <option value="all">All Categories</option>
            ${categories.map(category => `
                <option value="${escapeHTML(category)}">
                    ${escapeHTML(category)}
                </option>
            `).join("")}
        `;

        if (categories.includes(selectedCategory)) {
            categoryFilter.value = selectedCategory;
        } else {
            categoryFilter.value = "all";
        }
    }


    // 7. RENDER SKILLS

    function renderSkills() {

        const searchTerm = skillsSearch.value
            .trim()
            .toLowerCase();

        const selectedCategory = categoryFilter.value;

        const filteredSkills = skillsData.filter(skill => {

            const searchableText = [
                skill.name,
                skill.category,
                skill.icon
            ].join(" ").toLowerCase();

            const matchesSearch = searchableText.includes(searchTerm);

            const matchesCategory =
                selectedCategory === "all" ||
                skill.category === selectedCategory;

            return matchesSearch && matchesCategory;
        });


        if (filteredSkills.length === 0) {

            skillsList.innerHTML = `
                <div class="skills-empty">
                    <h3>No skills found</h3>
                    <p>Try another search or add a new skill.</p>
                </div>
            `;

            return;
        }


        skillsList.innerHTML = filteredSkills.map(skill => {

            const proficiency = Math.min(
                100,
                Math.max(0, Number(skill.proficiency) || 0)
            );

            const statusClass = skill.is_visible
                ? "visible"
                : "hidden-status";

            const statusText = skill.is_visible
                ? "Visible"
                : "Hidden";

            return `
                <div class="skill-card">

                    <div class="skill-card-top">

                        <div class="skill-card-info">

                            <div class="skill-card-icon">
                                ${escapeHTML(skill.icon || "</>")}
                            </div>

                            <div>
                                <h3 class="skill-card-name">
                                    ${escapeHTML(skill.name)}
                                </h3>

                                <p>
                                    ${escapeHTML(skill.category || "Uncategorized")}
                                </p>
                            </div>

                        </div>

                        <span class="skill-status ${statusClass}">
                            ${statusText}
                        </span>

                    </div>


                    <div class="skill-proficiency-info">

                        <span>Proficiency</span>

                        <strong>${proficiency}%</strong>

                    </div>


                    <div class="skill-progress">

                        <div
                            class="skill-progress-bar"
                            style="width: ${proficiency}%"
                        ></div>

                    </div>


                    <div class="skill-card-actions">

                        <button
                            type="button"
                            class="skill-action-button"
                            data-edit-id="${skill.id}"
                        >
                            Edit
                        </button>

                        <button
                            type="button"
                            class="skill-action-button delete"
                            data-delete-id="${skill.id}"
                        >
                            Delete
                        </button>

                    </div>

                </div>
            `;

        }).join("");


        // EDIT BUTTONS

        document.querySelectorAll("[data-edit-id]").forEach(button => {

            button.addEventListener("click", () => {

                const id = button.dataset.editId;

                const skill = skillsData.find(item => item.id === id);

                if (skill) {
                    editSkill(skill);
                }

            });

        });


        // DELETE BUTTONS

        document.querySelectorAll("[data-delete-id]").forEach(button => {

            button.addEventListener("click", async () => {

                const id = button.dataset.deleteId;

                await deleteSkill(id);

            });

        });

    }


    // 8. ADD SKILL

    addButton.addEventListener("click", () => {

        form.reset();

        skillId.value = "";
        skillProficiency.value = 80;
        proficiencyValue.textContent = "80%";
        skillVisible.checked = true;

        openModal();

    });


    // 9. EDIT SKILL

    function editSkill(skill) {

        skillId.value = skill.id;
        skillName.value = skill.name || "";
        skillCategory.value = skill.category || "";
        skillIcon.value = skill.icon || "";

        skillProficiency.value = skill.proficiency ?? 80;

        proficiencyValue.textContent =
            `${skillProficiency.value}%`;

        skillSort.value = skill.sort_order ?? 0;

        skillVisible.checked = skill.is_visible ?? true;

        openModal();
    }


    // 10. SAVE SKILL

    form.addEventListener("submit", async event => {

        event.preventDefault();

        const id = skillId.value;

        const skillData = {
            name: skillName.value.trim(),
            category: skillCategory.value.trim() || null,
            icon: skillIcon.value.trim() || null,
            proficiency: Number(skillProficiency.value),
            sort_order: Number(skillSort.value) || 0,
            is_visible: skillVisible.checked
        };


        if (!skillData.name) {
            showMessage("Skill name is required.", "error");
            return;
        }


        saveButton.disabled = true;
        saveButton.textContent = "Saving...";


        try {

            let result;

            if (id) {

                result = await supabaseClient
                    .from("skills")
                    .update(skillData)
                    .eq("id", id);

            } else {

                result = await supabaseClient
                    .from("skills")
                    .insert([skillData]);

            }


            if (result.error) {
                throw result.error;
            }


            closeModal();

            showMessage(
                id
                    ? "Skill updated successfully."
                    : "Skill added successfully."
            );

            await loadSkills();


        } catch (error) {

            console.error("Save skill error:", error);

            showMessage(error.message, "error");

        } finally {

            saveButton.disabled = false;
            saveButton.textContent = "Save Skill";

        }

    });


    // 11. DELETE SKILL

    async function deleteSkill(id) {

        const skill = skillsData.find(item => item.id === id);

        if (!skill) return;

        const confirmed = confirm(
            `Are you sure you want to delete "${skill.name}"?`
        );

        if (!confirmed) return;


        try {

            const { error } = await supabaseClient
                .from("skills")
                .delete()
                .eq("id", id);

            if (error) {
                throw error;
            }


            showMessage("Skill deleted successfully.");

            await loadSkills();


        } catch (error) {

            console.error("Delete skill error:", error);

            showMessage(error.message, "error");

        }

    }


    // 12. SEARCH

    skillsSearch.addEventListener("input", renderSkills);


    // 13. CATEGORY CHANGE

    categoryFilter.addEventListener("change", renderSkills);


    // 14. PROFICIENCY SLIDER

    skillProficiency.addEventListener("input", () => {

        proficiencyValue.textContent =
            `${skillProficiency.value}%`;

    });


    // 15. CLOSE MODAL

    closeButton.addEventListener("click", closeModal);

    cancelButton.addEventListener("click", closeModal);


    modal.addEventListener("click", event => {

        if (event.target === modal) {
            closeModal();
        }

    });


    document.addEventListener("keydown", event => {

        if (
            event.key === "Escape" &&
            modal.style.display === "flex"
        ) {
            closeModal();
        }

    });


    // 16. INITIALIZATION

    try {

        const { data: sessionData, error: sessionError } =
            await supabaseClient.auth.getSession();

        if (sessionError) {
            throw sessionError;
        }

        if (!sessionData.session) {
            window.location.href = "admin.html";
            return;
        }

        await loadSkills();

    } catch (error) {

        console.error("Skills initialization error:", error);

        showMessage(error.message, "error");

    }

});
