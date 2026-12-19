# PROGRESS.md — AniSphere (ringkas)

> Baca di awal setiap chat. Berisi kondisi sekarang, keputusan, rencana, dan pengingat penting.
> Struktur kode, database, utang teknis lengkap, dan riwayat penuh ada di `docs/PROGRESS-DETAIL.md` (repo saja; lampirkan ke chat hanya bila tugasnya membutuhkan).
> Dokumen lain: `API.md` (kontrak API), `DESIGN.md` (desain), PRD (target). Ringkas ini diperbarui 2026-12-19.

## 1. Posisi Saat Ini

- **Phase aktif:** Phase 2 selesai. Fase desain: D0 sampai D5D selesai. L1 selesai (kerangka). F1A dan F1B selesai, D6A, D6B-1, D6B-2, D6B-3, D4B-1, D4B-2, D4B-3, F2A, F2B, D6C-1, D6C-2, D6C-3, D7, D8A, D8B, D8C-1, D8C-1b, D8C-2, DB1, L3, P3A, P3B, P3C, P3D, P3E-1, P3E-2.
- **Sedang dikerjakan:** -
- **Berikutnya:** Relations di Detail

## 2. Stack Aktual (sesuai repo)

- **Frontend:** React 19, Vite 8, Tailwind CSS 4 (`@tailwindcss/vite`), React Router 7, Axios, lucide-react (ikon, hanya lewat components/common/icons.jsx), React Compiler. Package manager: pnpm.
- **Backend:** Node.js (ESM, file `.mjs`), Express 5, MySQL (`mysql2`), JWT (`jsonwebtoken`), `bcryptjs`, `cors`, `dotenv`, `axios`, `cookie-parser`, `express-rate-limit`. Dev: `nodemon`, Vitest, Supertest.
- **API anime eksternal:** AniList (GraphQL) saja. Jikan dibuang.

## 3. Keputusan Final

- AniList adalah satu-satunya API anime publik. Jangan menambah atau memakai Jikan.
- Arsitektur target: modular monolith (`backend/src/modules/<fitur>/`) dan frontend per fitur (`frontend/src/features/<fitur>/`).
- Validasi input dengan Zod. HTML dari API eksternal wajib disanitasi.
- Strategi: refactor bertahap, jangan tulis ulang dari nol.
- Format anime AniList (TV_SHORT, MUSIC) ditampung di database lewat migrasi #6 sebagai 'TV Short' dan 'Music'. Frontend tidak memakai pemetaan format.
- Watchlist memakai anime_catalog + user_anime. Nilai status memakai spasi ('plan to watch', 'on hold', 'rewatching'), bukan underscore seperti draf PRD. API baru menerima 4 status (watching, completed, dropped, plan to watch).
- Perubahan skema database hanya lewat file migrasi bernomor di backend/src/db/migrations/ (pnpm migrate): tanpa DROP/TRUNCATE, tanpa DELIMITER, idempotent. project_akhir_blk.sql hanya untuk instalasi baru.
- Skor di API: angka 1-10 dengan maksimal 1 desimal (mis. 8.5). Kolom database DECIMAL(3,1).
- Katalog (anime_catalog) dibagi antar user dan diisi SERVER dari AniList berdasarkan externalId (opsi C, berlaku sejak C1). Total episode untuk aturan completed dan batas episode selalu dari katalog. Gambar katalog = coverImage.large. Field lama di body (title, imgUrl, totalEps, type di POST; teps di PUT) ditolak 400 sejak C3.
- Katalog: perPage 48 ditentukan server; daftar top (semua filter) maks 10 halaman; filter hanya berlaku tanpa q (klik tab menghapus q, mencari menghapus filter). q, page, dan filter disimpan di URL.
- Dua perangkat (Windows dan Linux): .env, .env.test, isi database, dan node_modules per perangkat, tidak ikut git. Setelah git pull: pnpm install bila package.json/lockfile berubah; pnpm migrate (backup dulu) bila ada file migrasi baru. Database test (AniWatchList_test) dibuat manual di tiap perangkat.
- Semua respons error API memakai status "error" (bukan "fail"). POST /auth/register mengembalikan us_id.
- Tes backend: black box lewat Supertest berdasarkan API.md; hanya jalan di database berakhiran `_test`; tidak boleh memanggil internet (AniList di-mock). Temuan yang belum diputuskan ditandai it.fails, bukan diperbaiki diam-diam.
- Auth cookie: access_token (JWT, HttpOnly) dan csrf_token (bisa dibaca JS, double-submit lewat header X-CSRF-Token). SameSite=Lax; frontend dan backend harus satu situs (localhost:5173 dan localhost:3000 sama-situs; di produksi satu domain induk, kalau tidak pakai none + Secure). CSRF dicek di dalam middleware protect (route baru otomatis terlindungi); register, login, logout bebas CSRF, Bearer dihapus; hanya cookie. CSRF wajib untuk semua mutasi terautentikasi.
- Path API dipertahankan (/anime, /catalog/anime, /auth/profile); PRD disesuaikan dengan kode.
- Modul backend diekspor lewat modules/<nama>/index.mjs. Kode di luar modul hanya boleh mengimpor index.mjs modul itu; integrations/ tidak boleh mengimpor modules/. Dijaga tests/architecture.test.mjs. Modul baru memakai pola controller-service-model.
- Phase 2: URL profil memakai username (us_name). Respons profil camelCase, tidak pernah memuat email, hash password, atau us_id. Profil privat menyembunyikan statistik dari orang lain; follow tanpa persetujuan. Avatar dan banner ditunda ke Phase 3. Follow memakai POST dan DELETE (idempotent), bukan toggle. Daftar followers/following dan pencarian pengguna ditunda; hanya jumlah yang tampil. Statistik dihitung saat diminta, tanpa cache. Kode frontend baru di frontend/src/features/profile/.
- Follow dan unfollow idempotent (INSERT ... ON DUPLICATE KEY UPDATE; DELETE), mengikuti diri sendiri 400, follow juga untuk profil privat. followersCount dan followingCount selalu tampil, juga untuk profil privat; isFollowing hanya true untuk pemanggil login non-pemilik yang mengikuti. Pembatas follow (60/15 menit per user) dipakai bersama oleh POST dan DELETE lewat satu instance.
- Desain: lihat DESIGN.md (tema terang/gelap/sistem ala GitHub, aksen global biru, aksen profil 5 pilihan + default, ponsel dulu dengan titik pisah 1024px). Perombakan hanya mengubah tampilan, bukan logika atau kontrak.
- UI dan pesan API berbahasa Inggris; dokumen kerja Indonesia; judul anime selalu romaji (pesan server diterjemahkan di server, bukan dipetakan di klien).
- Favorit: anime maks 10 per user (409 bila lewat). Tabel user_favorite_anime, path /favorites/anime. Favorit dan anime list pengguna terlihat orang lain mengikuti profil publik/privat; detail di D6.
- Karakter favorit (F2A): katalog karakter bersama (character_catalog) diisi server dari AniList saat pertama difavoritkan (hanya name.full, name.native, image.large; tanpa penyegaran); tabel user_favorite_characters; maks 20 (409); POST /favorites/characters (body externalId), DELETE /favorites/characters/:externalId, GET /favorites/characters; publik lewat /users/:username/favorites/characters; privasi seperti favorit anime.
- Karakter di Detail: endpoint terpisah GET /catalog/anime/:id/characters (page, perPage 1-25); 10 item di Detail, 24 per halaman di /anime/:id/characters (?page=); kartu menampilkan semua pengisi suara Jepang; id karakter AniList = kunci F2. Kerangka Detail dipakai bersama lewat AnimeDetailFrame.
- Trailer: modal embed youtube-nocookie/dailymotion, tanpa autoplay, tombol sumber di tab baru.
- Karakter favorit (F2B): CharacterFavoritesProvider terpisah dari FavoritesProvider (bentuk data dan batas berbeda); state berubah hanya setelah server sukses (tanpa update optimistis); tamu diarahkan ke /login dengan state.from.
- GET /users/:username/anime: ?limit= (1-50) mengurutkan terakhir diperbarui dulu dan menambah total; tanpa limit perilaku lama (id DESC, tanpa total). Item selalu memuat updatedAt. Baris lama migrasi 001 punya updatedAt sama sampai diubah.
- Halaman list publik: rute /u/:username/list (read-only, bisa dibuka siapa saja); PublicAnime diadaptasi ke bentuk anim\_\* oleh publicAnimeAdapter agar komponen MyList dipakai ulang; MyList milik pemilik tidak berubah.
- Halaman auth: /login dan /register penuh tanpa MainLayout; validasi klien hanya aturan yang terdokumentasi di API.md (pesan server tampil apa adanya, duplikat register = 400 tidak dipetakan ke kolom); Confirm password hanya di klien; ruang "Continue with Google" disiapkan tetapi belum dirender.
- Lingkup Phase 3 (2026-12-16): post teks + like + komentar (satu tingkat balasan); post boleh menautkan anime; visibilitas ikut privasi profil, plus tab "Following". Upload gambar: P3E-1 (backend) selesai, P3E-2 (frontend) berikutnya.
- Gambar Phase 3 memakai Cloudinary (paket Free). Privasi post mengikuti privasi penulis (rinci di API.md).
- Rencana publish (usulan, setelah Relations, halaman /users dan /about, laci navigasi, lalu buat README.MD di repo): Vercel (rewrite /api), Render Free, TiDB Cloud Starter, Cloudinary; branch main (online) dan dev; database mulai kosong; tahap H1 sampai H4.

## 4. Rencana Berikutnya

Selesai: Phase 0 (keamanan, migrasi, test runner, cookie + CSRF, rate limiter), refactor modules/, Phase 2 (profil dan follow), desain D0 sampai D4, T1 (judul romaji), L1 dan L2 (terjemahan), W1 (Total Rewatches), D5A (modal edit baru), D5B (MyList: tabel gabungan), D5C, D5D, F1A, F1B, D6A, D6B-1, D6B-2, D6B-3, D4B-1, batas displayName 20, D4B-2, D4B-3, F2A, F2B, D6C-1, D6C-2, D6C-3, D7, D8A, D8B, D8C-1, D8C-1b, D8C-2, DB1, L3, P3A, P3B, P3C, P3D, P3E-1, P3E-2.

Urutan yang tersisa:

1. 1. R1 (backend): data Relations dari AniList untuk Detail.
2. R2 (frontend): kartu Relations di Detail (ganti placeholder).
3. U1 (backend): GET /users, daftar pengguna dengan pencarian (usulan: hanya profil publik, cari username dan displayName, page/limit).
4. U2 (frontend): halaman /users, daftar pengguna dan kolom cari.
5. A1 (frontend): halaman /about, isi sementara.
6. Avatar di header: butuh avatarUrl di login dan GET /auth/profile (backend kecil), dikerjakan bersama laci navigasi.
7. Laci navigasi: sidebar kiri di header, di bawah list menu yang ada, tampilkan 3 anime terakhir diperbarui lewat ?limit=3 (tugas FE terpisah, belum dijadwalkan).
8. Publikasi gratis (H1 sampai H4, lihat bagian 3).
9. Email transaksional: verifikasi email lalu welcome email (modul integrations/mail, penyedia email, domain dengan SPF/DKIM/DMARC; belum dijadwalkan; setelah publikasi).
10. Login dengan Google ("Continue with Google"): migrasi identitas, password boleh kosong untuk akun Google, pilih username, penautan akun hanya bila email terverifikasi (belum dijadwalkan; setelah email).

## 5. Pengingat dan Utang Penting

- Dua perangkat (Windows dan Linux): setelah `git pull` jalankan `pnpm install` bila perlu dan `pnpm migrate` (backup dulu). Migrasi terbaru: 011. `.env`, `.env.test`, dan isi database per perangkat; wajib ada CORS_ORIGINS, COOKIE_SECURE, COOKIE_SAMESITE.
- Skrip sekali pakai `pnpm catalog:refresh` (T1): jalankan `--dry-run` lalu sungguhan di tiap perangkat (backup dulu). Setelah itu skrip, fungsi refreshCatalog dan getAnimeBatches, serta tesnya boleh dihapus.
- Sebelum produksi: COOKIE_SECURE=true, HTTPS, CORS_ORIGINS produksi, frontend dan backend satu domain induk, NODE_ENV=production, TRUST_PROXY sesuai jumlah proxy, pembatas laju di memori (Redis bila multi-instance), dan pengumpulan log server; bila memasang CSP, izinkan frame-src https://www.youtube-nocookie.com https://www.dailymotion.com dan img-src untuk host thumbnail trailer (i.ytimg.com), Cloudinary (kunci khusus produksi, CLOUDINARY_FOLDER=anisphere-prod, img-src res.cloudinary.com bila memasang CSP).
- Detail: sidebar, Characters (10 item), dan Trailer sudah berdata (D4B-1); Relations masih placeholder.
- Daftar lengkap utang teknis dan riwayat: `docs/PROGRESS-DETAIL.md`.
- Daftar watchlist di-cache selama sesi (perubahan dari perangkat lain baru terlihat setelah muat ulang).
- Kontras dihitung dari token, belum diukur di browser pada poster nyata (Lighthouse atau axe). ProfileEditSkeleton berukuran perkiraan, perlu diukur di browser. Pagination: hover:bg-subtle tidak terlihat bila dipasang di atas bilah bg-subtle.
- Frontend belum punya test runner (UI diuji manual).

## 6. Template Serah-Terima (tempel di akhir tiap tugas)

```
- **[tanggal]** — [nama tugas]
  - Selesai: ...
  - File diubah: ...
  - Keputusan baru: ...
  - Berikutnya: ...
```

## 7. Log (3 entri terakhir)

### Ringkasan riwayat (lengkap: docs/PROGRESS-DETAIL.md)

- Phase 0: audit, hapus Jikan, perbaikan keamanan (DOMPurify, Zod, cookie HttpOnly + CSRF + CORS, rate limiter), migrasi database, test runner, katalog diisi server dari AniList, UX katalog (pagination, filter, Back).
- Refactor: pensiun tabel animes (animes_legacy; DROP manual dan kode dirapikan di DB1).
- Desain: DESIGN.md (D0), fondasi (D1), kerangka (D2), Home (D3A sampai D3D), Detail (D4, D4b, D4c).
- Terjemahan: T1 (judul romaji), L1 (frontend), L2 (pesan server).
- Watchlist: W1 (Total Rewatches, migrasi 006).
- Desain lanjutan: D5A (modal edit baru), D5B (MyList: tabel gabungan, filter, urut, kartu), D5C (Currently Watching diperkaya), D5D (WatchlistProvider, "In your list" di Detail, hati placeholder), D6B-1 (Profil: kerangka, aksen, status, terjemahan, picker aksen), D6B-2 (Profil: statistik dan distribusi skor), D6B-3 (Profil: favorit anime, Characters placeholder), D4B-1 (Detail: sidebar, Characters, Trailer), D4B-2 (halaman All characters), D4B-3 (modal trailer di Detail), D6C-2 (halaman list publik read-only dan tombol Anime list), D6C-3 (frontend: kartu "Last anime updates"), D7 (frontend: tampilan Login dan Register), D8A (keadaan halaman konsisten), D8B (poles interaksi), D8C-1 (auth, aria toggle, target sentuh, pratinjau, audit), D8C-1b (pratinjau, audit kontras, cincin fokus di atas foto), D8C-2 (dedupe list, state sisa, audit kontras).
- Favorit dan profil, backend: F1A (favorit anime, migrasi 007), D6A (aksen profil migrasi 008, favorit dan list publik), F2A (karakter favorit, migrasi 009), D6C-1 (?limit= di daftar anime publik), batas displayName 20 (di service, bukan Zod). Frontend: F1B (hati berfungsi), F2B (karakter favorit di Detail dan profil).
- Database: DB1 (pensiun animes_legacy).
- Keamanan: L3 (pesan 500 generik di produksi).
- Phase 3: P3A (post dan like, backend), P3B (komentar dan satu tingkat balasan, backend), P3C (feed komunitas, frontend).

- **2026-12-17** — P3D (komentar di feed, frontend)
  - Selesai: butir 1 sampai 7 selesai penuh. (1) Jumlah komentar di PostCard jadi tombol buka/tutup (aria-expanded); komentar baru diambil saat dibuka. (2) Komentar utama terlama dulu dengan "Load more comments", balasan satu tingkat. (3) Form komentar dan balasan (maks 500 dengan penghitung), tamu melihat ajakan Log in. (4) Hapus bila canDelete lewat ConfirmDialog. (5) commentsCount di feed +1 setelah tambah, -(1 + jumlah balasan) setelah hapus. (6) Keadaan loading, kosong, error, 404, 409, 429; teks biasa, UI Inggris, token warna, tanpa library baru. (7) DESIGN.md diperbarui (bagian 7, 9, 17).
  - File baru: frontend/src/features/community/{useComments.js,CommentSection.jsx,CommentItem.jsx,CommentForm.jsx}
  - File diubah: frontend/src/features/community/{PostCard.jsx,usePostFeed.js}, frontend/src/pages/Community.jsx, docs/DESIGN.md, docs/PROGRESS.md
  - File dihapus: -
  - Keputusan baru: panel komentar dirender hanya saat terbuka (fetch saat dibuka, dimuat ulang tiap dibuka, draf hilang saat ditutup). updatePost di usePostFeed menerima objek ATAU fungsi (patch) agar commentsCount tidak basi. Komentar utama baru tidak disisipkan bila masih ada halaman berikutnya (menjaga urutan terlama dulu); form memberi pemberitahuan. Hapus 404 dianggap sudah terhapus (dihapus dari daftar, hitungan tetap disesuaikan). Tombol komentar memakai aria-expanded (disclosure) dengan nama tetap; jumlah dibaca lewat aria-describedby. Tidak ada perubahan backend atau API.md.
  - Utang: paginasi offset: menghapus komentar utama saat Load more masih tersedia bisa membuat satu komentar terlewat (kursor dipertimbangkan di Phase 5). Daftar balasan tidak dipaginasi (maks 50 per komentar, mengikuti API). Hitungan setelah hapus 404 hanya perkiraan sampai muat ulang. Belum ada edit komentar. Avatar komentar masih inisial (menunggu P3E). moreCommentsMessage menduplikasi moreErrorMessage di Community.jsx (bisa digabung ke satu helper bersama). Pesan 500 production ("Internal server error") ditampilkan apa adanya pada aksi komentar. Belum diuji di browser: asumsi bentuk toLoadError dan toActionMessage dari profileErrors.js.
  - Berikutnya: P3E (upload avatar dan banner, Cloudinary).
- **2026-12-18** — P3E-1 (upload avatar dan banner ke Cloudinary, backend)
  - Selesai: (1) Migrasi 012 TIDAK diperlukan: avatar_url dan banner_url sudah ada sejak migrasi 005. (2) PUT dan DELETE /users/profile/avatar dan /banner (auth + CSRF), multipart field "file", file di memori (multer memoryStorage), tidak ke disk. (3) JPG/PNG/WebP dicek dari byte awal file (utils/imageType.mjs), avatar maks 2 MB, banner maks 4 MB; terlalu besar 413, format salah 400. (4) integrations/cloudinary: public_id tetap <CLOUDINARY_FOLDER>/<avatar|banner>-<userId> (overwrite), URL tersimpan = secure_url berversi, DELETE ikut menghapus di Cloudinary. (5) avatarUrl dan bannerUrl di objek Profile; avatarUrl di author Post dan Comment. (6) Pembatas laju upload 10/15 menit per user. (7) Tanpa env Cloudinary server tetap jalan, upload = 503. (8) Tes profileImages.test.mjs (Cloudinary di-mock, juga mencakup avatarUrl penulis komentar), API.md dan .env.example diperbarui.
  - File baru: backend/src/utils/imageType.mjs, backend/src/integrations/cloudinary/{index,cloudinary.client}.mjs, backend/src/modules/users/users.upload.mjs, backend/tests/profileImages.test.mjs
  - File diubah: backend/src/config/{env,rateLimit}.mjs, backend/src/modules/users/{users.model,users.service,users.controller,users.routes}.mjs, backend/src/modules/posts/{posts.model,posts.service}.mjs, backend/tests/users.test.mjs (daftar kunci profil), backend/.env.example, backend/package.json (multer, cloudinary), backend/src/modules/comments/{comments.model,comments.service}.mjs, docs/API.md, docs/PROGRESS.md
  - File dihapus: -
  - Keputusan baru: upload memakai PUT (idempotent, menimpa), bukan POST. Satu pembatas `upload` dipakai PUT dan DELETE kedua jenis gambar (DELETE juga memanggil Cloudinary). Urutan middleware: protect, pembatas laju, cek Cloudinary aktif (503), multer, cek isi file. DELETE memanggil Cloudinary lebih dulu, baru mengosongkan database (gagal = URL tetap, aman diulang); DELETE tanpa gambar tersimpan tidak memanggil Cloudinary dan tidak butuh konfigurasi. Gambar diperkecil di Cloudinary (avatar maks 512 px, banner maks 1600 px, mode limit) dan allowed_formats jpg/png/webp sebagai lapis kedua. Nilai CLOUDINARY_FOLDER divalidasi saat start. Gambar profil privat tetap tampil di profil (seperti displayName dan bio); post penulis privat sudah disembunyikan oleh aturan post. PUT /users/profile tetap menolak avatarUrl/bannerUrl (strict). Migrasi terbaru tetap 011.
  - Utang: Cek byte awal tidak membuktikan gambar utuh (Cloudinary menolak yang rusak: 400 "Image could not be processed"). Belum ada penghapusan file Cloudinary saat akun dihapus (belum ada fitur hapus akun). Upload 4 MB ditampung di memori per permintaan; dibatasi pembatas laju 10/15 menit per user. .env.test tidak berisi CLOUDINARY\_\*; jika .env asli berisi kunci, tes tetap aman karena integrasi di-mock. Belum diuji di browser dengan Cloudinary sungguhan (hanya uji manual curl).
  - Berikutnya: P3E-2 (frontend: unggah avatar dan banner di halaman edit profil, tampilan avatar di profil, PostCard, dan komentar).
- **2026-12-18** — P3E-2 (unggah avatar dan banner, frontend)
  - Selesai: (1) Bagian "Profile images" di edit profil: pilih file, pratinjau lokal, Upload, Cancel, Remove (ConfirmDialog) untuk avatar dan banner. (2) Cek klien JPG/PNG/WebP, avatar maks 2 MB, banner maks 4 MB; FormData field "file"; header Content-Type default dihapus dari services/api.js agar boundary multipart benar; CSRF tetap terkirim. (3) Status "Uploading…" (role="status"), cegah klik ganda (ref + disabled), pesan 400/413/429/502/503/504 per kode status, draf tetap bila gagal. (4) Layar diperbarui dari respons server tanpa muat ulang. (5) avatarUrl tampil di Profile, PostCard, CommentItem dengan cadangan inisial; bannerUrl menggantikan gradien (gradien tetap jadi dasar dan cadangan). (6) Header/auth: tidak ada avatar di data sesi, dicatat sebagai utang. (7) alt: avatar dekoratif (prop decorative) di semua tempat karena nama sudah tampil. (8) DESIGN.md diperbarui.
  - File baru: frontend/src/features/profile/ProfileImages.jsx
  - File diubah: frontend/src/services/api.js, frontend/src/features/profile/{profileApi.js,profileErrors.js,ProfileBanner.jsx,ProfileEditForm.jsx}, frontend/src/components/common/Avatar.jsx, frontend/src/pages/Profile.jsx, frontend/src/features/community/{PostCard.jsx,CommentItem.jsx}, docs/DESIGN.md, docs/PROGRESS.md
  - File dihapus: -
  - Keputusan baru: header Content-Type: application/json dihapus dari instance Axios (Axios 1.x mengubah FormData menjadi JSON bila header itu ada; body objek tetap otomatis JSON). ProfileImages menyimpan URL gambarnya sendiri dan memperbarui hanya field yang berubah (dua upload paralel tidak saling menimpa); form teks tidak ikut ter-reset. Foto banner dibuat absolute di atas gradien supaya tinggi asli foto tidak meregangkan grid. Tidak ada library baru; tidak ada perubahan backend atau API.md, interceptor request di services/api.js menghapus Content-Type bila body adalah FormData (lebih kuat daripada hanya mengandalkan header default).
  - Utang: Header belum bisa menampilkan avatar: login dan GET /auth/profile hanya memuat id, name, email (bukan avatarUrl); butuh perubahan backend atau request tambahan GET /users/:username (belum dijadwalkan). Cek tipe di klien memakai file.type (MIME dari browser), server tetap otoritas. Belum ada crop atau zoom; banner dipotong object-cover. Remove saat ada draf tidak membuang draf (disengaja). Frontend belum punya test runner. Avatar belum lazy-load di feed. Kunci Cloudinary: uji lokal dengan kunci berizin terbatas mendapat 403, jadi sementara memakai kunci Master Admin; untuk produksi coba lagi kunci terbatas (periksa izin folder), bila tetap 403 pakai Master Admin dan simpan hanya di env server. Log backend hanya menampilkan "unexpected status code - 403" tanpa isi pesan Cloudinary (perbaikan kecil di cloudinary.client.mjs, tugas terpisah).
  - Berikutnya: Relations di Detail.
