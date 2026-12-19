
// ========================================
// PORTO - JAVASCRIPT INTERACTIONS
// ========================================


// ========================================
// 1. MOBILE NAVIGATION
// ========================================

const menuToggle = document.getElementById("menu-toggle");
const navMenu = document.querySelector(".nav-menu");
const navLinks = document.querySelectorAll(".nav-menu a");

if (menuToggle && navMenu) {

    menuToggle.addEventListener("click", () => {

        const isOpen = navMenu.classList.toggle("show");

        menuToggle.textContent = isOpen ? "✕" : "☰";

        menuToggle.setAttribute("aria-expanded", isOpen);

        menuToggle.setAttribute(
            "aria-label",
            isOpen ? "Tutup menu" : "Buka menu"
        );

    });

    navLinks.forEach(link => {

        link.addEventListener("click", () => {

            navMenu.classList.remove("show");

            menuToggle.textContent = "☰";

            menuToggle.setAttribute("aria-expanded", "false");

            menuToggle.setAttribute("aria-label", "Buka menu");

        });

    });

}


// ========================================
// 2. SCROLL REVEAL ANIMATION
// ========================================

const revealElements = document.querySelectorAll(
    ".hero-text, .hero-visual, .section-heading, " +
    ".project-card, .about-text, .skill-item, " +
    ".contact-content"
);

revealElements.forEach(element => {
    element.classList.add("reveal");
});

const revealObserver = new IntersectionObserver(
    (entries, observer) => {

        entries.forEach(entry => {

            if (entry.isIntersecting) {

                entry.target.classList.add("visible");

                observer.unobserve(entry.target);

            }

        });

    },
    {
        threshold: 0.12
    }
);

revealElements.forEach(element => {
    revealObserver.observe(element);
});


// ========================================
// 3. ACTIVE NAVIGATION ON SCROLL
// ========================================

const sections = document.querySelectorAll("section[id]");

const sectionObserver = new IntersectionObserver(
    entries => {

        entries.forEach(entry => {

            if (entry.isIntersecting) {

                const currentId = entry.target.id;

                navLinks.forEach(link => {

                    link.classList.remove("active");

                    if (
                        link.getAttribute("href") ===
                        "#" + currentId
                    ) {

                        link.classList.add("active");

                    }

                });

            }

        });

    },
    {
        rootMargin: "-30% 0px -60% 0px"
    }
);

sections.forEach(section => {
    sectionObserver.observe(section);
});


// ========================================
// 4. PROJECT CARD HOVER EFFECT
// ========================================

function initializeProjectHover() {

    const projectCards = document.querySelectorAll(".project-card");

    projectCards.forEach(card => {

        card.addEventListener("mouseenter", () => {

            card.style.transition = "all 0.3s ease";

        });

    });

}


// ========================================
// 5. AUTOMATIC COPYRIGHT YEAR
// ========================================

const footerText = document.querySelector(".footer-content p");

if (footerText) {

    footerText.textContent =
        `© ${new Date().getFullYear()} PORTO. All rights reserved.`;

}


// ========================================
// PROJECT FILTER STATE
// ========================================

let allProjects = [];

let activeCategory = "all";


// ========================================
// 6. LOAD PROJECTS FROM SUPABASE
// ========================================

async function loadPortfolioProjects() {

    const projectGrid = document.getElementById("project-grid");

    const filterContainer = document.getElementById("project-filters");

    if (!projectGrid) return;

    projectGrid.innerHTML = `
        <p class="project-loading">Loading projects...</p>
    `;

    try {

        const { data: projects, error } = await supabaseClient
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
                status,
                sort_order,
                is_featured,
                created_at
            `)
            .eq("status", "published")
            .order("is_featured", { ascending: false })
            .order("sort_order", { ascending: true })
            .order("created_at", { ascending: false });

        if (error) {
            throw error;
        }

        allProjects = projects || [];

        if (allProjects.length === 0) {

            projectGrid.innerHTML = `
                <p class="project-empty">
                    Belum ada project yang dipublikasikan.
                </p>
            `;

            if (filterContainer) {
                filterContainer.innerHTML = "";
            }

            return;
        }

        // GENERATE CATEGORY FILTERS
        generateProjectFilters();

        // DISPLAY PROJECTS
        renderProjects();

    } catch (error) {

        console.error("Gagal memuat project:", error);

        projectGrid.innerHTML = `
            <p class="project-error">
                Project belum dapat dimuat.
                Silakan coba beberapa saat lagi.
            </p>
        `;

    }

}


// ========================================
// 7. GENERATE PROJECT FILTERS
// ========================================

function generateProjectFilters() {

    const filterContainer = document.getElementById("project-filters");

    if (!filterContainer) return;

    filterContainer.innerHTML = "";

    // ALL PROJECTS BUTTON

    const allButton = document.createElement("button");

    allButton.type = "button";
    allButton.className = "filter-btn active";
    allButton.dataset.category = "all";
    allButton.textContent = "All Projects";

    filterContainer.appendChild(allButton);


    // GET UNIQUE CATEGORIES

    const categories = [
        ...new Set(
            allProjects
                .map(project => project.category?.trim())
                .filter(category => category)
        )
    ];

    categories.forEach(category => {

        const button = document.createElement("button");

        button.type = "button";
        button.className = "filter-btn";
        button.dataset.category = category;
        button.textContent = category;

        filterContainer.appendChild(button);

    });


    // FILTER BUTTON EVENTS

    filterContainer.querySelectorAll(".filter-btn").forEach(button => {

        button.addEventListener("click", () => {

            activeCategory = button.dataset.category;

            filterContainer.querySelectorAll(".filter-btn").forEach(btn => {

                btn.classList.remove("active");

            });

            button.classList.add("active");

            renderProjects();

        });

    });

}


// ========================================
// 8. RENDER PROJECTS
// ========================================

function renderProjects() {

    const projectGrid = document.getElementById("project-grid");

    if (!projectGrid) return;

    projectGrid.innerHTML = "";


    // FILTER PROJECTS

    const searchInput = document.getElementById("project-search");

    const searchKeyword = searchInput
        ? searchInput.value.trim().toLowerCase()
        : "";

    const filteredProjects = allProjects.filter(project => {

        // FILTER KATEGORI
        const matchesCategory =
            activeCategory === "all" ||
            project.category?.trim() === activeCategory;

        // FILTER PENCARIAN
        const searchableContent = [
            project.title,
            project.description,
            project.category,
            ...(Array.isArray(project.technologies)
                ? project.technologies
                : [])
        ]
            .filter(Boolean)
            .join(" ")
            .toLowerCase();

        const matchesSearch =
            searchableContent.includes(searchKeyword);

        return matchesCategory && matchesSearch;
    });

    // EMPTY CATEGORY

    if (filteredProjects.length === 0) {

        const emptyMessage = document.createElement("p");

        emptyMessage.className = "project-empty";

        emptyMessage.textContent =
            "Belum ada project dalam kategori ini.";

        projectGrid.appendChild(emptyMessage);

        return;

    }


    // DISPLAY PROJECT CARDS

    filteredProjects.forEach(project => {

        // CARD

        const card = document.createElement("a");

        card.className = "project-card reveal";

        card.href =
            "project-detail.html?slug=" +
            encodeURIComponent(project.slug);

        card.style.textDecoration = "none";

        card.style.color = "inherit";

        card.setAttribute(
            "aria-label",
            "Lihat detail project " + project.title
        );


        // IMAGE CONTAINER

        const imageContainer = document.createElement("div");

        imageContainer.className = "project-image";


        if (project.cover_image_url) {

            const image = document.createElement("img");

            image.src = project.cover_image_url;

            image.alt = project.title || "Project image";

            image.loading = "lazy";

            image.addEventListener("error", () => {

                image.remove();

            });

            imageContainer.appendChild(image);

        }


        // CATEGORY LABEL

        const categoryLabel = document.createElement("span");

        categoryLabel.textContent =
            project.category || "PROJECT";

        imageContainer.appendChild(categoryLabel);


        // FEATURED BADGE

        if (project.is_featured) {

            const featuredBadge = document.createElement("span");

            featuredBadge.className = "featured-badge";

            featuredBadge.textContent = "★ FEATURED";

            imageContainer.appendChild(featuredBadge);

        }


        // PROJECT INFORMATION

        const info = document.createElement("div");

        info.className = "project-info";


        // TITLE

        const title = document.createElement("h3");

        title.textContent =
            project.title || "Untitled Project";


        // DESCRIPTION

        const description = document.createElement("p");

        description.textContent =
            project.description || "No description available.";


        // TECHNOLOGY TAGS

        const tags = document.createElement("div");

        tags.className = "project-tags";

        const technologies = Array.isArray(project.technologies)
            ? project.technologies
            : [];

        technologies.forEach(technology => {

            const tag = document.createElement("span");

            tag.textContent = technology;

            tags.appendChild(tag);

        });


        // APPEND ELEMENTS

        info.appendChild(title);

        info.appendChild(description);

        info.appendChild(tags);

        card.appendChild(imageContainer);

        card.appendChild(info);

        projectGrid.appendChild(card);


        // SCROLL REVEAL

        revealObserver.observe(card);


        // HOVER EFFECT

        card.addEventListener("mouseenter", () => {

            card.style.transition = "all 0.3s ease";

        });

    });

}

// ========================================
// PROJECT LIVE SEARCH
// ========================================

const projectSearchInput = document.getElementById("project-search");

if (projectSearchInput) {
    projectSearchInput.addEventListener("input", () => {
        renderProjects();
    });
}

// ========================================
// 9. LOAD PROJECTS WHEN PAGE IS READY
// ========================================

loadPortfolioProjects();


// ========================================
// 10. CONSOLE MESSAGE
// ========================================

console.log(
    "%c PORTO ",
    "background: #65452F; color: white; " +
    "font-size: 20px; padding: 10px;"
);

console.log(
    "Welcome to PORTO Developer Portfolio!"
);
