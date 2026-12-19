
document.addEventListener("DOMContentLoaded", async () => {

    // =====================================
    // ELEMENT
    // =====================================

    const certificateList = document.getElementById(
        "public-certificates-list"
    );

    if (!certificateList) return;

    // =====================================
    // FORMAT TANGGAL
    // =====================================

    function formatDate(date) {
        if (!date) return "";

        const parsedDate = new Date(date);

        if (Number.isNaN(parsedDate.getTime())) {
            return "";
        }

        return parsedDate.toLocaleDateString("id-ID", {
            day: "numeric",
            month: "long",
            year: "numeric"
        });
    }

    // =====================================
    // MEMBUAT ELEMEN TEKS
    // =====================================

    function createTextElement(tag, className, value) {
        const element = document.createElement(tag);

        if (className) {
            element.className = className;
        }

        element.textContent = value || "";

        return element;
    }

    // =====================================
    // VALIDASI URL
    // =====================================

    function safeUrl(value) {
        if (!value) return null;

        try {
            const url = new URL(value);

            if (
                url.protocol === "https:" ||
                url.protocol === "http:"
            ) {
                return url.href;
            }

            return null;

        } catch {
            return null;
        }
    }

    // =====================================
    // MEMBUAT KARTU SERTIFIKAT
    // =====================================

    function createCertificateCard(certificate) {

        const card = document.createElement("article");
        card.className = "public-certificate-item";

        // IMAGE
        if (certificate.image_url) {

            const imageWrapper = document.createElement("div");
            imageWrapper.className = "certificate-image";

            const image = document.createElement("img");

            image.src = certificate.image_url;
            image.alt = certificate.certificate_name
                ? `Sertifikat ${certificate.certificate_name}`
                : "Certificate";

            image.loading = "lazy";

            image.onerror = function () {
                imageWrapper.remove();
            };

            imageWrapper.appendChild(image);
            card.appendChild(imageWrapper);
        }

        // INFORMATION
        const info = document.createElement("div");
        info.className = "certificate-info";

        // CERTIFICATE NAME
        info.appendChild(
            createTextElement(
                "h3",
                "",
                certificate.certificate_name
            )
        );

        // ISSUER
        if (certificate.issuer) {
            info.appendChild(
                createTextElement(
                    "p",
                    "certificate-issuer",
                    certificate.issuer
                )
            );
        }

        // ISSUE DATE
        if (certificate.issue_date) {
            info.appendChild(
                createTextElement(
                    "p",
                    "certificate-date",
                    "Issued: " + formatDate(certificate.issue_date)
                )
            );
        }

        // EXPIRY DATE
        if (certificate.expiry_date) {
            info.appendChild(
                createTextElement(
                    "p",
                    "certificate-date",
                    "Expires: " + formatDate(certificate.expiry_date)
                )
            );
        }

        // CREDENTIAL ID
        if (certificate.credential_id) {
            info.appendChild(
                createTextElement(
                    "p",
                    "certificate-credential",
                    "Credential ID: " + certificate.credential_id
                )
            );
        }

        // DESCRIPTION
        if (certificate.description) {
            info.appendChild(
                createTextElement(
                    "p",
                    "certificate-description",
                    certificate.description
                )
            );
        }

        // CREDENTIAL URL
        const credentialUrl = safeUrl(
            certificate.credential_url
        );

        if (credentialUrl) {

            const link = document.createElement("a");

            link.className = "certificate-link";
            link.href = credentialUrl;
            link.target = "_blank";
            link.rel = "noopener noreferrer";
            link.textContent = "View Credential ↗";

            info.appendChild(link);
        }

        card.appendChild(info);

        return card;
    }

    // =====================================
    // LOAD CERTIFICATES FROM SUPABASE
    // =====================================

    async function loadCertificates() {

        certificateList.innerHTML = "";

        certificateList.appendChild(
            createTextElement(
                "p",
                "",
                "Loading certificates..."
            )
        );

        try {

            if (typeof supabaseClient === "undefined") {
                throw new Error(
                    "Supabase client tidak ditemukan."
                );
            }

            const { data, error } = await supabaseClient
                .from("certificates")
                .select(`
                    id,
                    certificate_name,
                    issuer,
                    issue_date,
                    expiry_date,
                    credential_id,
                    credential_url,
                    image_url,
                    description,
                    sort_order
                `)
                .eq("is_visible", true)
                .order("sort_order", {
                    ascending: true
                })
                .order("issue_date", {
                    ascending: false
                });

            if (error) {
                throw error;
            }

            certificateList.innerHTML = "";

            // EMPTY DATA
            if (!data || data.length === 0) {

                certificateList.appendChild(
                    createTextElement(
                        "p",
                        "certificate-empty",
                        "No certificates available yet."
                    )
                );

                return;
            }

            // DISPLAY CERTIFICATES
            data.forEach((certificate) => {

                const card = createCertificateCard(certificate);

                certificateList.appendChild(card);

            });

        } catch (error) {

            console.error(
                "Certificates Public Error:",
                error
            );

            certificateList.innerHTML = "";

            certificateList.appendChild(
                createTextElement(
                    "p",
                    "certificate-error",
                    "Unable to load certificates. Please try again later."
                )
            );
        }
    }

    // =====================================
    // INITIALIZE
    // =====================================

    await loadCertificates();

});
