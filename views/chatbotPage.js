// Halaman chat sederhana untuk mencoba POST /api/chatbot dari browser.
// Disimpan sebagai string di file JS (bukan file .html) supaya pasti ikut ter-deploy di Vercel.
module.exports = `<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Chatbot RisTI</title>
  <style>
    * { box-sizing: border-box; }
    body { margin: 0; font-family: system-ui, -apple-system, "Segoe UI", sans-serif; background: #F4F6F5; color: #1C2421; }
    header { background: #0B6B3A; color: #fff; padding: 16px 20px; }
    header h1 { margin: 0; font-size: 20px; }
    header p { margin: 4px 0 0; font-size: 13px; opacity: .85; }
    main { max-width: 760px; margin: 24px auto; padding: 0 16px; }
    .kartu { background: #fff; border: 1px solid #DDE3E0; border-radius: 12px; padding: 20px; }
    label { display: block; font-size: 13px; font-weight: 600; margin: 12px 0 4px; }
    input, textarea { width: 100%; padding: 10px 12px; border: 1px solid #C9D1CD; border-radius: 8px; font: inherit; }
    input:focus, textarea:focus { outline: 2px solid #0B6B3A; outline-offset: 1px; }
    button { background: #0B6B3A; color: #fff; border: 0; border-radius: 8px; padding: 10px 18px; font: inherit; font-weight: 600; cursor: pointer; }
    button:disabled { opacity: .6; cursor: wait; }
    button.sekunder { background: #fff; color: #0B6B3A; border: 1px solid #0B6B3A; padding: 6px 12px; font-size: 13px; }
    .baris { display: flex; gap: 8px; align-items: flex-end; margin-top: 12px; }
    .baris textarea { flex: 1; resize: vertical; min-height: 44px; }
    .atas { display: flex; justify-content: space-between; align-items: center; margin-bottom: 12px; font-size: 14px; }
    #riwayat { height: 420px; overflow-y: auto; background: #F8FAF9; border: 1px solid #E3E8E5; border-radius: 8px; padding: 12px; }
    .pesan { max-width: 85%; padding: 10px 12px; border-radius: 10px; margin: 8px 0; white-space: pre-wrap; line-height: 1.45; font-size: 14px; }
    .pengguna { background: #0B6B3A; color: #fff; margin-left: auto; }
    .bot { background: #fff; border: 1px solid #E3E8E5; }
    .galat { background: #FDECEC; border: 1px solid #F3C2C2; color: #8A1F1F; }
    .info { color: #5B6661; font-size: 13px; margin-top: 8px; min-height: 18px; }
    .tersembunyi { display: none; }
  </style>
</head>
<body>
  <header>
    <h1>Chatbot RisTI</h1>
    <p>Tanya tentang karya ilmiah yang sudah disetujui di Repositori Riset Teknologi Informasi.</p>
  </header>
  <main>
    <section id="bagianMasuk" class="kartu">
      <strong>Masuk dulu untuk memakai chatbot</strong>
      <form id="formMasuk">
        <label for="email">Email</label>
        <input id="email" type="email" autocomplete="username" required>
        <label for="password">Password</label>
        <input id="password" type="password" autocomplete="current-password" required>
        <div class="baris"><button id="tombolMasuk" type="submit">Masuk</button></div>
      </form>
      <div id="infoMasuk" class="info" role="status"></div>
    </section>

    <section id="bagianChat" class="kartu tersembunyi">
      <div class="atas">
        <span>Masuk sebagai <strong id="namaPengguna"></strong></span>
        <button id="tombolKeluar" class="sekunder" type="button">Keluar</button>
      </div>
      <div id="riwayat" aria-live="polite"></div>
      <form id="formChat" class="baris">
        <textarea id="pesan" maxlength="500" placeholder="Contoh: Ada karya tentang jaringan komputer?" required></textarea>
        <button id="tombolKirim" type="submit">Kirim</button>
      </form>
      <div id="infoChat" class="info" role="status"></div>
    </section>
  </main>

  <script>
    // Token hanya disimpan di memori: jika halaman di-refresh, pengguna masuk lagi.
    let accessToken = null;
    let refreshToken = null;

    // Riwayat percakapan (seperti array "messages" di praktikum chatbot) supaya AI paham pertanyaan lanjutan.
    let riwayatChat = [];

    const el = (id) => document.getElementById(id);

    // Teks dari server dan AI selalu dimasukkan lewat textContent (bukan innerHTML) supaya aman dari XSS.
    function tambahPesan(teks, jenis) {
      const div = document.createElement("div");
      div.className = "pesan " + jenis;
      div.textContent = teks;
      el("riwayat").appendChild(div);
      el("riwayat").scrollTop = el("riwayat").scrollHeight;
    }

    function tampilkanChat(nama) {
      el("namaPengguna").textContent = nama;
      el("bagianMasuk").classList.add("tersembunyi");
      el("bagianChat").classList.remove("tersembunyi");
      el("riwayat").textContent = "";
      riwayatChat = [];
      tambahPesan("Halo " + nama + "! Mau cari karya tentang apa?", "bot");
      el("pesan").focus();
    }

    function tampilkanMasuk(info) {
      accessToken = null;
      refreshToken = null;
      el("bagianChat").classList.add("tersembunyi");
      el("bagianMasuk").classList.remove("tersembunyi");
      el("infoMasuk").textContent = info || "";
    }

    el("formMasuk").addEventListener("submit", async (e) => {
      e.preventDefault();
      el("tombolMasuk").disabled = true;
      el("infoMasuk").textContent = "Memeriksa akun...";
      try {
        const res = await fetch("/api/auth/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: el("email").value, password: el("password").value })
        });
        const hasil = await res.json();
        if (!res.ok) {
          el("infoMasuk").textContent = hasil.message || "Gagal masuk";
          return;
        }
        accessToken = hasil.data.access_token;
        refreshToken = hasil.data.refresh_token;
        el("password").value = "";
        el("infoMasuk").textContent = "";
        tampilkanChat(hasil.data.user.nama);
      } catch (err) {
        el("infoMasuk").textContent = "Server tidak dapat dihubungi";
      } finally {
        el("tombolMasuk").disabled = false;
      }
    });

    el("formChat").addEventListener("submit", async (e) => {
      e.preventDefault();
      const pesan = el("pesan").value.trim();
      // Jangan kirim pesan baru selagi jawaban sebelumnya belum datang.
      if (!pesan || el("tombolKirim").disabled) return;
      tambahPesan(pesan, "pengguna");
      el("pesan").value = "";
      el("tombolKirim").disabled = true;
      el("infoChat").textContent = "Chatbot sedang mengetik...";
      try {
        const res = await fetch("/api/chatbot", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + accessToken },
          body: JSON.stringify({ pesan, riwayat: riwayatChat })
        });
        const hasil = await res.json();
        if (res.status === 401) {
          tampilkanMasuk("Sesi berakhir, silakan masuk lagi.");
          return;
        }
        if (!res.ok) {
          tambahPesan(hasil.message || "Terjadi kesalahan", "galat");
          return;
        }
        tambahPesan(hasil.data.jawaban, "bot");
        // Hanya percakapan yang berhasil yang disimpan ke riwayat.
        riwayatChat.push({ role: "user", content: pesan }, { role: "assistant", content: hasil.data.jawaban });
      } catch (err) {
        tambahPesan("Server tidak dapat dihubungi", "galat");
      } finally {
        el("tombolKirim").disabled = false;
        el("infoChat").textContent = "";
        el("pesan").focus();
      }
    });

    // Enter untuk kirim, Shift+Enter untuk baris baru.
    el("pesan").addEventListener("keydown", (e) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        el("formChat").requestSubmit();
      }
    });

    el("tombolKeluar").addEventListener("click", async () => {
      try {
        await fetch("/api/auth/logout", {
          method: "POST",
          headers: { "Content-Type": "application/json", Authorization: "Bearer " + accessToken },
          body: JSON.stringify({ refresh_token: refreshToken })
        });
      } catch (err) {
        // Tetap keluar dari halaman walaupun server tidak menjawab.
      }
      tampilkanMasuk("Anda sudah keluar.");
    });
  </script>
</body>
</html>`;