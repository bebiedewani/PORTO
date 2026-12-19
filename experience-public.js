
document.addEventListener("DOMContentLoaded", async () => {
    const container = document.getElementById("public-experience-list");

    if (!container) return;

    if (typeof supabaseClient === "undefined") {
        container.innerHTML = "<p>Experience data unavailable.</p>";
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

    function formatDate(date) {
        if (!date) return "Present";

        return new Date(date + "T00:00:00").toLocaleDateString("en-US", {
            month: "long",
            year: "numeric"
        });
    }

    const { data, error } = await supabaseClient
        .from("experience")
        .select("*")
        .eq("is_visible", true)
        .order("sort_order", { ascending: true });

    if (error) {
        console.error("Experience error:", error);
        container.innerHTML = "<p>Unable to load experience data.</p>";
        return;
    }

    if (!data || data.length === 0) {
        container.innerHTML = "<p>No experience information available yet.</p>";
        return;
    }

    container.innerHTML = data.map(item => {
        const start = formatDate(item.start_date);
        const end = item.is_current
            ? "Present"
            : formatDate(item.end_date);

        return `
            <article class="public-experience-item">
                <div class="experience-content">
                    <h3>${escapeHTML(item.position)}</h3>

                    <p class="experience-company">
                        ${escapeHTML(item.company)}
                    </p>

                    ${item.employment_type ? `
                        <p class="experience-type">
                            ${escapeHTML(item.employment_type)}
                        </p>
                    ` : ""}

                    <p class="experience-period">
                        ${escapeHTML(start)} – ${escapeHTML(end)}
                    </p>

                    ${item.location ? `
                        <p>${escapeHTML(item.location)}</p>
                    ` : ""}

                    ${item.description ? `
                        <p class="experience-description">
                            ${escapeHTML(item.description)}
                        </p>
                    ` : ""}
                </div>
            </article>
        `;
    }).join("");
});
