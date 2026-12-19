
document.addEventListener("DOMContentLoaded", () => {

    loadProjectDetail();

});


async function loadProjectDetail() {

    const detailContent = document.getElementById("detail-content");

    const params = new URLSearchParams(window.location.search);
    const slug = params.get("slug");

    if (!slug) {
        showDetailMessage("Project tidak ditemukan.");
        return;
    }

    try {

        const { data: project, error } = await supabaseClient
            .from("projects")
            .select(`
                id,
                title,
                slug,
                description,
                category,
                technologies,
                cover_image_url,
                demo_url,
                github_url,
                status
            `)
            .eq("slug", slug)
            .eq("status", "published")
            .maybeSingle();

        if (error) {
            throw error;
        }

        if (!project) {
            showDetailMessage(
                "Project tidak ditemukan atau belum dipublikasikan."
            );
            return;
        }

        // CATEGORY
        const category = document.createElement("p");
        category.className = "detail-category";
        category.textContent = project.category || "PROJECT";

        // TITLE
        const title = document.createElement("h1");
        title.className = "detail-title";
        title.textContent = project.title;

        // DESCRIPTION
        const description = document.createElement("p");
        description.className = "detail-description";
        description.textContent =
            project.description || "Belum ada deskripsi project.";

        // COVER IMAGE
        const elements = [
            category,
            title,
            description
        ];

        if (project.cover_image_url) {

            const image = document.createElement("img");

            image.className = "detail-cover";
            image.src = project.cover_image_url;
            image.alt = project.title;
            image.loading = "eager";

            image.addEventListener("error", () => {
                image.remove();
            });

            elements.push(image);
        }

        // TECHNOLOGIES
        const technologySection = document.createElement("section");
        technologySection.className = "detail-section";

        const technologyHeading = document.createElement("h2");
        technologyHeading.textContent = "Technologies Used";

        const tags = document.createElement("div");
        tags.className = "detail-tags";

        const technologies = Array.isArray(project.technologies)
            ? project.technologies
            : [];

        technologies.forEach(technology => {

            const tag = document.createElement("span");
            tag.textContent = technology;

            tags.appendChild(tag);

        });

        if (technologies.length === 0) {
            const emptyTag = document.createElement("span");
            emptyTag.textContent = "Not specified";
            tags.appendChild(emptyTag);
        }

        technologySection.appendChild(technologyHeading);
        technologySection.appendChild(tags);

        elements.push(technologySection);

        // PROJECT LINKS
        const actions = document.createElement("div");
        actions.className = "detail-actions";

        if (project.demo_url) {

            const demoButton = document.createElement("a");

            demoButton.className = "detail-button";
            demoButton.href = project.demo_url;
            demoButton.target = "_blank";
            demoButton.rel = "noopener noreferrer";
            demoButton.textContent = "View Live Demo ↗";

            actions.appendChild(demoButton);
        }

        if (project.github_url) {

            const githubButton = document.createElement("a");

            githubButton.className = "detail-button secondary";
            githubButton.href = project.github_url;
            githubButton.target = "_blank";
            githubButton.rel = "noopener noreferrer";
            githubButton.textContent = "View GitHub ↗";

            actions.appendChild(githubButton);
        }

        if (actions.children.length > 0) {
            elements.push(actions);
        }

        // DISPLAY PROJECT
        detailContent.replaceChildren(...elements);

        // UPDATE PAGE TITLE
        document.title = project.title + " | PORTO";

    } catch (error) {

        console.error("Gagal memuat detail project:", error);

        showDetailMessage(
            "Terjadi kesalahan saat memuat detail project."
        );

    }

}


function showDetailMessage(message) {

    const detailContent = document.getElementById("detail-content");

    const messageElement = document.createElement("p");

    messageElement.className = "detail-message";
    messageElement.textContent = message;

    detailContent.replaceChildren(messageElement);

}
