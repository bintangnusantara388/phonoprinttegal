# Katalog Undangan Digital & Percetakan — PHONO PRINT TEGAL (Redesign)

Redesign komprehensif untuk storefront **PHONO PRINT TEGAL** (`smstory.id/katalog-tema?sr=phono-print-tegal`) yang memadukan katalog **120 tema undangan digital website**, **paket & harga transparan**, **undangan video adat**, serta **layanan percetakan fisik (offset & digital printing)**.

## Peningkatan Utama UX & UI

1. **Identitas Visual Editorial Warm Luxury**
   - Palet linen hangat (`#faf7f2`), kartu elevated (`#fffdf9`), serta aksen perunggu dan espresso (`#9c6440` / `#1d1b18`) menggantikan tampilan abu-abu monokrom polos.
   - Tipografi memakai `Playfair Display` untuk judul editorial dan `Plus Jakarta Sans` untuk antarmuka yang tajam di ponsel maupun desktop.

2. **Paket Harga & Lama Pengerjaan Transparan**
   - **Undangan Digital Website**: Mulai **Rp80.000** (paket reguler) hingga **Rp150.000** (paket kilat/ekspres), pengerjaan cepat **1–2 hari**, masa aktif selamanya, responsif ponsel, RSVP otomatis, navigasi Google Maps, amplop digital/QRIS, galeri pre-wedding, countdown, & musik latar.
   - **Undangan Video Animasi**: Mulai **Rp70.000 – Rp90.000** (pengerjaan **1–2 hari**) dengan pilihan tema adat lengkap (**Jawa, Sunda, Minang, Bali**).
   - **Percetakan Fisik (Offset & Digital Printing)**: Media Promosi & Kantor (brosur, flyer, poster, kartu nama, buku cover & isi), Kemasan/Dus Produk UMKM, Undangan Cetak Eksklusif (**Art Paper** & **Art Carton**), serta Banner, Bendera, Lanyard, & Paket Souvenir.

3. **Pencarian, Koleksi Gaya, Modal Preview & Simpan Favorit**
   - Pencarian real-time + 6 Koleksi Gaya ramah pengguna + dropdown 19 kategori asli.
   - Quick Preview Modal dengan pemilih paket **Reguler (Rp80.000)** vs **Kilat (s.d. Rp150.000)** yang otomatis masuk ke pesan WhatsApp.
   - Fitur **Daftar Favorit** (`localStorage`) untuk menyimpan beberapa kandidat tema dan mengirimkannya sekaligus ke admin via WhatsApp.

## Cara Menjalankan

- **Buka langsung**: Buka `index.html` di browser, atau
- **Via server lokal (Direkomendasikan agar Admin Upload Artikel tersimpan permanen ke disk)**:
  ```bash
  npm start
  ```
  Lalu buka:
  - Halaman Katalog & Publik: `http://127.0.0.1:4173`
  - Halaman Admin (Setup / Login / Logout / Upload Artikel): `http://127.0.0.1:4173/admin.html`
- **Verifikasi otomatis**:
  ```bash
  npm test
  ```

> **Keamanan Admin**: Pada kunjungan pertama ke `/admin.html`, buat username & password admin Anda (disimpan ter-hash dengan `scrypt` + salt acak di `data/admin-auth.json`, yang diabaikan oleh `.gitignore`). Seluruh perubahan artikel, pengaturan sound, & upload foto/audio dilindungi cookie sesi `HttpOnly`, rate limit login, dan endpoint `/api/auth/logout`.

## Deploy ke Vercel & Admin Online

1. **Vercel (`phonoprinttegal.vercel.app`)**:
   - Halaman publik & aset dibundel statis ke `_site` via [scripts/build-static.js](scripts/build-static.js).
   - Route `/api/*` diarahkan via [vercel.json](vercel.json) ke Serverless Function tunggal [api/index.js](api/index.js) (menggunakan [lib/cloud-api.js](lib/cloud-api.js)).
2. **Admin Online (`/admin.html`)**:
   - **Cara Termudah (Langsung Aktif via Token GitHub)**: Buka `https://phonoprinttegal.vercel.app/admin.html`, masuk menggunakan Personal Access Token GitHub dengan izin **Contents: Read and write** pada repo `bintangnusantara388/phonoprinttegal`. Setiap upload foto/audio atau perubahan artikel langsung ter-commit ke GitHub dan memicu auto-deploy ke Vercel.
   - **Opsional Login Username & Password di Vercel**: Tambahkan Environment Variables `ADMIN_USERNAME`, `ADMIN_PASSWORD`, `GITHUB_TOKEN`, dan `SESSION_SECRET` di Project Settings Vercel agar admin bisa login cukup dengan username & password.
3. **GitHub Pages**: Tetap mendukung fallback statis ke `data/articles.json`, `data/sound-settings.json`, serta Admin Online via GitHub Sync.
