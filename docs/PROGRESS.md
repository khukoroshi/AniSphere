# PROGRESS.md — AniSphere (ringkas)

> Baca di awal setiap chat. Berisi kondisi sekarang, keputusan, rencana, dan pengingat penting.
> Struktur kode, database, utang teknis lengkap, dan riwayat penuh ada di `docs/PROGRESS-DETAIL.md` (repo saja; lampirkan ke chat hanya bila tugasnya membutuhkan).
> Dokumen lain: `API.md` (kontrak API), `DESIGN.md` (desain), PRD (target). Ringkas ini diperbarui 2026-12-23.

## 1. Posisi Saat Ini

- **Phase aktif:** Phase 2 selesai. Fase desain: D0 sampai D5D selesai. L1 selesai (kerangka). F1A dan F1B selesai, D6A, D6B-1, D6B-2, D6B-3, D4B-1, D4B-2, D4B-3, F2A, F2B, D6C-1, D6C-2, D6C-3, D7, D8A, D8B, D8C-1, D8C-1b, D8C-2, DB1, L3, P3A, P3B, P3C, P3D, P3E-1, P3E-2, R1, R2, R3, R4, U1, U2, A1, AV1, N1, H1-BE, H1-FE.
- **Sedang dikerjakan:** -
- **Berikutnya:** publikasi (H1-DOC, H2 sampai H4)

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
- Publikasi (2026-12-27): frontend di Vercel (rewrite /api ke backend), backend di Railway Free (region Singapore, Serverless/auto-sleep, Root Directory backend, healthcheck /api/health), database TiDB Cloud Starter (Singapore, TLS, database anisphere dibangun lewat pnpm migrate), gambar di Cloudinary (CLOUDINARY_FOLDER=anisphere-prod). Alamat: https://anisphere.khukoroshi.id (domain di Citrahost, CNAME ke Vercel; nameserver dnsint1/dnsint2.citrahost.com) dan https://anisphere-tracker.vercel.app. Branch main = online, dev = kerja harian. Render gugur (minta kartu), Zeabur tutup, SnapDeploy cadangan.
- Catatan operasional: server tidur setelah sepi (permintaan pertama lambat, frontend menampilkan "The server is waking up"); CORS_ORIGINS di Railway harus memuat semua alamat frontend; vercel.json berisi alamat Railway; aktifkan 2FA di Vercel sebelum 2027-01-20; kredit Railway $5 per bulan (pantau halaman Usage).
- Relations mencakup anime, manga, dan light novel (R3 dan R4). Manga dan light novel belum punya halaman Detail: tampil tanpa tautan dengan keterangan "Coming soon" ketika di hover.

## 4. Rencana Berikutnya

Selesai: Phase 0 (keamanan, migrasi, test runner, cookie + CSRF, rate limiter), refactor modules/, Phase 2 (profil dan follow), desain D0 sampai D4, T1 (judul romaji), L1 dan L2 (terjemahan), W1 (Total Rewatches), D5A (modal edit baru), D5B (MyList: tabel gabungan), D5C, D5D, F1A, F1B, D6A, D6B-1, D6B-2, D6B-3, D4B-1, batas displayName 20, D4B-2, D4B-3, F2A, F2B, D6C-1, D6C-2, D6C-3, D7, D8A, D8B, D8C-1, D8C-1b, D8C-2, DB1, L3, P3A, P3B, P3C, P3D, P3E-1, P3E-2, R1, R2, R3, R4, U1, U2, A1, AV1, N1, H1-BE, H1-FE, H2, H3, H4.

Urutan yang tersisa:

1. Uji online oleh penguji kedua (adik) dan perbaikan temuan.
2. H1-DOC: tiga README (root, backend, frontend) berbahasa Inggris, dengan tautan demo dan tangkapan layar.
3. Tugas kecil yang tertunda: perbaikan pesan error Cloudinary di cloudinary.client.mjs.
4. Email transaksional: verifikasi email lalu welcome email (modul integrations/mail, penyedia email, domain dengan SPF/DKIM/DMARC; belum dijadwalkan; setelah publikasi).
5. Login dengan Google ("Continue with Google"): migrasi identitas, password boleh kosong untuk akun Google, pilih username, penautan akun hanya bila email terverifikasi (belum dijadwalkan; setelah email).

## 5. Pengingat dan Utang Penting

- Dua perangkat (Windows dan Linux): setelah `git pull` jalankan `pnpm install` bila perlu dan `pnpm migrate` (backup dulu). Migrasi terbaru: 011. `.env`, `.env.test`, dan isi database per perangkat; wajib ada CORS_ORIGINS, COOKIE_SECURE, COOKIE_SAMESITE.
- Skrip sekali pakai `pnpm catalog:refresh` (T1): jalankan `--dry-run` lalu sungguhan di tiap perangkat (backup dulu). Setelah itu skrip, fungsi refreshCatalog dan getAnimeBatches, serta tesnya boleh dihapus.
- Sebelum produksi: COOKIE_SECURE=true, HTTPS, CORS_ORIGINS produksi, frontend dan backend satu domain induk, NODE_ENV=production, TRUST_PROXY sesuai jumlah proxy, pembatas laju di memori (Redis bila multi-instance), pengumpulan log server, dan Cloudinary (kunci khusus produksi, CLOUDINARY_FOLDER=anisphere-prod); bila memasang CSP, izinkan frame-src https://www.youtube-nocookie.com https://www.dailymotion.com dan img-src untuk host thumbnail trailer (i.ytimg.com) dan res.cloudinary.com.
- Detail: sidebar, Characters (10 item), Trailer, dan Relations sudah berdata.
- Daftar lengkap utang teknis dan riwayat: `docs/PROGRESS-DETAIL.md`.
- Daftar watchlist di-cache selama sesi (perubahan dari perangkat lain baru terlihat setelah muat ulang).
- Kontras dihitung dari token, belum diukur di browser pada poster nyata (Lighthouse atau axe). ProfileEditSkeleton berukuran perkiraan, perlu diukur di browser. Pagination: hover:bg-subtle tidak terlihat bila dipasang di atas bilah bg-subtle.
- Frontend belum punya test runner (UI diuji manual).
- Alamat API produksi: "/api" (rewrite Vercel ke Render). Sebelum deploy, ganti placeholder NAMA-BACKEND di frontend/vercel.json. Jangan isi VITE_API_URL di Vercel. CORS_ORIGINS di Render = alamat Vercel.
- Utang (publikasi 2026-12-27): hitungan pembatas laju per IP terpecah di balik Vercel dan Railway (ratelimit-remaining tidak turun konsisten, baik pada TRUST_PROXY=2 maupun 3; header X-Forwarded-For palsu tidak berhasil mengakali). Batas login per email tetap efektif. Perbaikan: tugas H1-IP (log diagnostik req.ip dan X-Forwarded-For, aktif hanya dengan LOG_CLIENT_IP=true), lalu tentukan TRUST_PROXY atau kunci pembatas. Matikan LOG_CLIENT_IP setelah selesai.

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
- Phase 3: P3A (post dan like, backend), P3B (komentar dan satu tingkat balasan, backend), P3C (feed komunitas, frontend), P3D (komentar di feed, frontend), P3E-1 (upload avatar dan banner ke Cloudinary, backend), P3E-2 (unggah avatar dan banner, frontend).
- Relation: R1 (data Relations untuk Detail, backend), R2 (kartu Relations di Detail, frontend), R3 (Relations mencakup manga dan light novel, backend), R4 (kartu Relations untuk manga dan light novel, frontend).
- Users: U1 (daftar pengguna dengan pencarian, backend), U2 (halaman /users, frontend).
- lainnya: A1 (halaman /about, frontend), AV1 (avatarUrl di data sesi, backend).

- **2026-12-22** — N1 (avatar header dan Recent updates, frontend)
  - Selesai: avatarUrl di objek user (login dan cek sesi), updateUser di AuthProvider, avatar header, "Recent updates" di laci. Juga: scrollbar kustom di CSS global (DESIGN.md bagian 23). Sudah diuji manual (2026-12-22).
  - File diubah: frontend/src/context/AuthProvider.jsx, components/common/{Header,NavDrawer,StateBlocks}.jsx, features/profile/{ProfileImages.jsx,useProfileAnimeList.js,LastUpdateItem.jsx}, docs/DESIGN.md, docs/PROGRESS.md, frontend/src/assets/styles/index.css
  - File baru: frontend/src/features/profile/RecentUpdates.jsx
  - Keputusan baru: cache 60 detik di memori lewat opsi maxAge pada useProfileAnimeList; API tidak berubah.
  - Berikutnya: publikasi (H1)
- **2026-12-22** — H1-BE (backend siap hosting)
  - Selesai: daftar tanpa stored procedure; pnpm migrate membangun database kosong; TLS dan pool dari env; /api/health; no-store; validasi env produksi; skrip start. Tes penuh (local) sudah dijalankan (2026-12-22).
  - File diubah: backend/{index.mjs,package.json}, src/app.mjs, src/config/db.mjs, src/db/{migrate.mjs,migrations 001,004,007,009,010,011}, model users/favorites/comments, tests/base-schema.sql, docs/{API,PROGRESS}.md; baru: config/{dbOptions,productionEnv}.mjs, db/base-schema.sql, tests/hosting.test.mjs; dihapus: db/project_akhir_blk.sql
  - Env baru: DB_SSL (false/true), DB_SSL_CA_PEM (opsional), DB_CONNECTION_LIMIT (5); produksi: TRUST_PROXY (diukur saat deploy)
  - Keputusan baru: instalasi baru cukup buat database kosong lalu pnpm migrate; collation utf8mb4_0900_ai_ci; transaksi berbatas memakai READ COMMITTED
  - Berikutnya: H1-FE
- **2026-12-23** — H1-FE (frontend siap Vercel)
  - Selesai: alamat API relatif, proxy dev, vercel.json, meta dasar, pesan server bangun. Uji manual dan pnpm build lulus (2026-12-23).
  - File diubah: frontend/{vite.config.js,index.html,.env.example}, src/services/api.js, components/common/{StateBlocks,ErrorApiPage}.jsx, features/profile/profileErrors.js, docs/{API,PROGRESS}.md; baru: frontend/vercel.json
  - Keputusan baru: bawaan API "/api"; VITE_API_URL opsional; kegagalan jaringan atau 502/503/504 tanpa JSON backend dan respons HTML dianggap server bangun
  - Berikutnya: H1-DOC
