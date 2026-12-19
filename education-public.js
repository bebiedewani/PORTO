
document.addEventListener("DOMContentLoaded", async () => {

    const container = document.getElementById(
        "public-education-list"
    );

    if (!container) return;

    if (typeof supabaseClient === "undefined") {
        container.innerHTML = "<p>Education data unavailable.</p>";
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

        return new Date(date + "T00:00:00").toLocaleDateString(
            "en-US",
            {
                month: "long",
                year: "numeric"
            }
        );
    }

    const { data, error } = await supabaseClient
        .from("education")
        .select("*")
        .eq("is_visible", true)
        .order("sort_order", { ascending: true });

    if (error) {
        console.error("Education error:", error);
        container.innerHTML = "<p>Unable to load education data.</p>";
        return;
    }

    if (!data || data.length === 0) {
        container.innerHTML = "<p>No education information available yet.</p>";
        return;
    }

    container.innerHTML = data.map(item => {

        const period = `
            ${formatDate(item.start_date)}
            – 
            ${item.is_current
                ? "Present"
                : formatDate(item.end_date)}
        `;

        return `
            <article class="public-education-item">

                <h3>${escapeHTML(item.institution)}</h3>

                <p class="education-degree">
                    ${escapeHTML(item.degree || "")}
                    ${item.field_of_study
                        ? " · " + escapeHTML(item.field_of_study)
                        : ""}
                </p>

                <p class="education-period">
                    ${escapeHTML(period)}
                </p>

                ${item.location
                    ? `<p>${escapeHTML(item.location)}</p>`
                    : ""}

                ${item.description
                    ? `<p>${escapeHTML(item.description)}</p>`
                    : ""}

            </article>
        `;

    }).join("");

});
