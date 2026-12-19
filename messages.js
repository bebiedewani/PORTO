
document.addEventListener("DOMContentLoaded", async () => {

    const messageList = document.getElementById("message-list");
    const messageDetail = document.getElementById("message-detail");
    const messageCount = document.getElementById("message-count");

    if (typeof supabaseClient === "undefined") {
        alert("Konfigurasi Supabase tidak ditemukan.");
        return;
    }

    // Periksa login dan hak akses admin
    const { data: sessionData, error: sessionError } =
        await supabaseClient.auth.getSession();

    if (sessionError || !sessionData.session) {
        window.location.replace("login.html");
        return;
    }

    const user = sessionData.session.user;

    const { data: admin, error: adminError } =
        await supabaseClient
            .from("admin_users")
            .select("user_id")
            .eq("user_id", user.id)
            .maybeSingle();

    if (adminError || !admin) {
        await supabaseClient.auth.signOut();
        window.location.replace("login.html");
        return;
    }

    // Ambil semua pesan
    async function loadMessages() {

        messageList.textContent = "Memuat pesan...";

        const { data, error } = await supabaseClient
            .from("contact_messages")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) {
            messageList.textContent = "Gagal mengambil pesan: " + error.message;
            console.error(error);
            return;
        }

        messageList.replaceChildren();

        messageCount.textContent = data.length;

        if (data.length === 0) {
            messageList.textContent = "Belum ada pesan.";
            return;
        }

        data.forEach(message => {

            const item = document.createElement("button");
            item.type = "button";
            item.className = "message-item";

            const name = document.createElement("strong");
            name.textContent = message.name;

            const subject = document.createElement("span");
            subject.textContent = message.subject;

            const status = document.createElement("small");
            status.textContent = message.is_read
                ? "Sudah dibaca"
                : "Belum dibaca";

            item.append(name, subject, status);

            item.addEventListener("click", () => {
                openMessage(message);
            });

            messageList.appendChild(item);
        });
    }

    // Buka detail pesan dan tandai sudah dibaca
    async function openMessage(message) {

        const { data, error } = await supabaseClient
            .from("contact_messages")
            .update({ is_read: true })
            .eq("id", message.id)
            .select("id, is_read");

        if (error) {
            console.error("UPDATE ERROR:", error);
            alert("Gagal mengubah status: " + error.message);
            return;
        }

        if (!data || data.length === 0) {
            console.error("Tidak ada baris yang berhasil diperbarui.");
            alert("Pesan tidak berubah. Periksa izin UPDATE Supabase.");
            return;
        }

console.log("Berhasil diperbarui:", data);

        messageDetail.replaceChildren();

        const fields = [
            ["Nama", message.name],
            ["Email", message.email],
            ["Subjek", message.subject],
            ["Pesan", message.message]
        ];

        fields.forEach(([label, value]) => {
            const section = document.createElement("div");

            const heading = document.createElement("strong");
            heading.textContent = label;

            const content = document.createElement("p");
            content.textContent = value || "-";

            section.append(heading, content);
            messageDetail.appendChild(section);
        });

        const date = document.createElement("p");
        date.textContent = "Tanggal: " +
            new Date(message.created_at).toLocaleString("id-ID");

        messageDetail.appendChild(date);

        await loadMessages();

        // Perbarui angka statistik dashboard
        window.dispatchEvent(new Event("messages-updated"));
    }

    await loadMessages();

});
