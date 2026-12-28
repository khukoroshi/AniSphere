# PROGRESS-DETAIL.md — AniSphere (arsip lengkap)

> Berkas referensi di repo (`docs/`). Bukan untuk Project context; lampirkan ke chat hanya bila perlu (struktur kode, database, utang teknis, riwayat).
> Dipecah dari PROGRESS.md (2026-12-02) pada 2026-12-03. Isi bagian 4 sampai 8 dan log di bawah dipindahkan apa adanya; perbarui di sini bila ada perubahan struktur.

## 1. Struktur Saat Ini

**Backend** (modular):
`src/{config, db (migrate.mjs, migrations/), integrations/anilist (anilist.client.mjs, anilist.format.mjs, index.mjs), middlewares, modules/{anime, watchlist, auth, users} (tiap modul: <nama>.{controller,service,model,routes,validator}.mjs + index.mjs), utils (validation.mjs, authCookies.mjs, ...), app.mjs}`

- Modul watchlist punya service hanya untuk statistik (`watchlist.service.mjs`); controller-nya masih memanggil model langsung.
- Watchlist (W1): objek Anime memuat anim_rewatches (alias ua.rewatches di SELECT_ANIME); updateWatchList memakai rewatches kiriman klien, atau nilai tersimpan bila tidak dikirim. Validator: rewatchesField (opsional, 0-999) hanya di updateAnimeSchema. Tes: blok "rewatches (W1)" di tests/watchlist.test.mjs dan "migration 006" di tests/db.test.mjs.
- Aturan impor (dijaga `tests/architecture.test.mjs`): kode di luar `modules/<b>` hanya boleh mengimpor `modules/<b>/index.mjs`; `integrations/` tidak boleh mengimpor `modules/`.
- Fitur yang ada: `auth`, `watchlist` (modul di modules/watchlist), `anime` (katalog, sudah modul di modules/anime), users (modul di modules/users: controller, service, model, routes, validator; profil dan follow).
- `backend/public/` berisi frontend statis lama (HTML/JS/CSS), kemungkinan sudah tidak dipakai.
- `backend/api_test/` berisi koleksi uji endpoint (format YAML).
- Tes backend: `backend/vitest.config.mjs`, `backend/tests/` (base-schema.sql, global-setup.mjs, setup.mjs, support/, {auth,auth-cookie,watchlist,catalog,catalog-featured,rateLimit,db,architecture,users,follow}.test.mjs).
- Folder yang diizinkan di src/: config, db, integrations, middlewares, modules, utils, plus app.mjs (dijaga tests/architecture.test.mjs).
- Katalog (T1): modules/anime/{catalog.service.mjs (toCatalogRow, aturan judul romaji), catalog.refresh.service.mjs (refreshCatalog)}; integrations/anilist menambah getAnimeBatches (id_in per 50, jeda, retry 429); CLI db/refresh-catalog.mjs (pnpm catalog:refresh [--dry-run]). Tes: tests/catalog-refresh.test.mjs.

**Frontend:**
`src/{components/common, components/features/{anime,aunt,user}, context, features/profile, hooks, layouts, pages, services, utils}`

- Fondasi desain (D1): `utils/{theme.js, cx.js}`, `hooks/useTheme.js`, `components/common/{icons.jsx, Button, Card, Input, Modal, Badge, Avatar, Skeleton, ThemeToggle}.jsx`, `pages/DesignPreview.jsx` (rute /design hanya saat import.meta.env.DEV). Token warna ada di `assets/styles/index.css` (variabel `--ds-*`, dipetakan lewat @theme inline).
- Halaman lama belum memakai token. ThemeProvider lama (kelas .dark, kunci localStorage "theme") dan @custom-variant dark lama masih aktif sampai D2.
- Kerangka (D2): `components/common/{Header, NavDrawer, Footer, linkButtonClasses}, layouts/MainLayout.jsx` (min-h-dvh, tautan "Skip to content", wadah max-w-7xl). Tema hanya lewat `utils/theme.js` dan `hooks/useTheme.js` (kunci anisphere-theme, DEFAULT_MODE). ThemeProvider, ThemeContext, context/useTheme, ThemeSwitcher, dan Navbar sudah dihapus. @custom-variant dark berbasis data-theme.
- Home (D3B): `components/common/{AnimeGridSkeleton, Pagination, FilterTabs, DaftarAnime, CardImage}.jsx` sudah memakai token. `utils/animeLabels.js` berisi formatLabel dan statusLabel.
- Home (D3C): tampilan grid/daftar lewat ?view=list (grid default, nilai lain dianggap grid). `components/common/{AnimeListItem, ViewToggle}.jsx` baru; DaftarAnime dan AnimeGridSkeleton menerima prop view. `utils/catalogLayout.js` (kelas grid bersama), `utils/catalogFilters.js` memuat buildCatalogPath dan parseCatalogView (semua URL katalog dibangun lewat sini). `utils/animeLabels.js` memuat getAnimeTitle dan seasonLabel; label status berbahasa Inggris.
- Home (D3D): `features/anime/{useFeatured.js, FeaturedCarousel.jsx, FeaturedSlide.jsx, FeaturedRow.jsx}, features/watchlist/useAddToList.js, features/community/ForumPanel.jsx, hooks/usePrefersReducedMotion.js`. icons.jsx menambah MessagesSquare, Pause, Play. Baris unggulan tampil di atas hero hanya bila tanpa ?q= dan page = 1.
- Detail (D4): `features/anime/{useAnimeDetail.js, AnimeHero.jsx, AnimeScoreCard.jsx, ComingSoonButton.jsx, AnimeSynopsis.jsx, AnimeInfoSidebar.jsx, AnimeExternalLinks.jsx, AnimeRelations.jsx, AnimeCharacters.jsx, AnimeDetailSkeleton.jsx}`. pages/AnimeDetail.jsx hanya merangkai hook dan komponen (MainLayout username tetap dipakai).
- MyList (D5A): `components/common/{Select, Textarea, NumberStepper, ConfirmDialog}.jsx` baru; `Modal` kini punya prop opsional size (md/lg/xl), header (fungsi ({ titleId, onClose })), footer lengket di luar area gulir, footerClassName, sheetOnMobile, dan fokus awal lewat atribut data-autofocus. `icons.jsx` menambah Minus dan Heart. `components/features/anime/EditAnimeModal.jsx` ditulis ulang (props: anime, onClose, onSave, onDelete); AnimeList memakai ConfirmDialog (state deleteTarget) untuk hapus dari baris.
- Halaman: `Home`, `MyList` (protected), `AnimeDetail`, `Profile` (publik, /u/:username), `ProfileEdit` (protected, /profile/edit), `NotFound`. Login dan Register berupa komponen form yang dipakai langsung sebagai route.
- Fitur profil: `features/profile/{profileApi.js, profileErrors.js, useProfile.js, ProfileHeader.jsx, ProfileStats.jsx, ScoreDistribution.jsx, ProfileStatus.jsx, ProfileEditForm.jsx, FollowButton.jsx}`. `pages/Profile.jsx` dan `pages/ProfileEdit.jsx` hanya merangkai hook dan komponen.
- Baru `features/profile` yang mengikuti struktur PRD; komponen lama di `components/features/{anime,aunt,user}` dipindahkan saat fase desain.
- Frontend katalog: `components/common/{Pagination,DaftarAnime,FilterTabs}.jsx`, `utils/catalogFilters.js` (daftar filter, harus sama dengan validator backend).

## 2. Endpoint yang Sudah Ada (ringkas; sumber utama: API.md)

| Method | Path                            | Auth     | Keterangan                                                                                                              |
| ------ | ------------------------------- | -------- | ----------------------------------------------------------------------------------------------------------------------- |
| POST   | `/api/auth/register`            | tidak    | daftar                                                                                                                  |
| POST   | `/api/auth/login`               | tidak    | user di body, JWT hanya di cookie                                                                                       |
| GET    | `/api/auth/profile`             | ya       | profil dari JWT                                                                                                         |
| GET    | `/api/anime`                    | ya       | seluruh watchlist user                                                                                                  |
| GET    | `/api/anime/:anim_id`           | ya       | satu item watchlist                                                                                                     |
| POST   | `/api/anime`                    | ya       | tambah ke watchlist                                                                                                     |
| PUT    | `/api/anime/:anim_id`           | ya       | ubah item                                                                                                               |
| PATCH  | `/api/anime/:anim_id/increment` | ya       | tambah episode                                                                                                          |
| DELETE | `/api/anime/:anim_id`           | ya       | hapus item                                                                                                              |
| GET    | `/api/catalog/anime`            | tidak    | daftar top (10 filter) dan pencarian, berpaginasi (?q, ?page, ?filter); item memuat genres, season, seasonYear.         |
| GET    | `/api/catalog/anime/featured`   | tidak    | maks 8 anime RELEASING trending untuk carousel Home (cache 30 menit, tanpa parameter)                                   |
| GET    | `/api/catalog/anime/:id`        | tidak    | detail anime (AniList)                                                                                                  |
| GET    | `/api/users/:username`          | opsional | profil publik + statistik + followersCount, followingCount, isFollowing (stats null untuk profil privat bukan pemilik). |
| PUT    | `/api/users/profile`            | ya       | ubah displayName, bio, isPrivate                                                                                        |
| POST   | `/api/users/:username/follow`   | ya       | ikuti pengguna (idempotent), data: username, isFollowing, followersCount                                                |
| DELETE | `/api/users/:username/follow`   | ya       | berhenti mengikuti (idempotent)                                                                                         |

**Catatan**: Keputusan (2026-11-16): path di kode dipertahankan; PRD disesuaikan.

## 3. Database Saat Ini

- Database `AniWatchList`. Tabel: `users`, `anime_catalog`, `user_anime` (kolom rewatches INT UNSIGNED NOT NULL DEFAULT 0 sejak migrasi 006), `schema_migrations`, `user_profiles` dan `follows` (migrasi 005; follows dipakai sejak 2B), `user_favorite_anime` (migrasi 007; FK ke users dan anime_catalog, ON DELETE CASCADE), `user_profiles.accent` (migrasi 008), `character_catalog` dan `user_favorite_characters` (migrasi 009).
- Stored procedure: hanya `sp_insert_user` (dipakai auth).
- Migrasi: 001 sampai 009.
- `animes_legacy` sudah di-DROP manual di kedua perangkat (DB1, tanggal sesuai pelaksanaan).

## 4. Status Checklist Phase 0 (selesai)

Status hasil pemeriksaan kode, bukan asumsi.

| #   | Item                   | Status      | Temuan                                                                                                                                                   |
| --- | ---------------------- | ----------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | AuthProvider ganda     | [x] SELESAI | Tersisa satu di `main.jsx`.                                                                                                                              |
| 2   | URL API hardcode       | [x] SELESAI | `api.js` memakai `VITE_API_URL`. `.env.example` terisi.                                                                                                  |
| 3   | JWT di cookie HttpOnly | [x] SELESAI | 13A, 13B, 13C selesai: cookie HttpOnly + CSRF, tanpa Bearer, tanpa token di body                                                                         |
| 4   | Validasi Zod           | [x] SELESAI | Auth dan watchlist (param, POST, PUT) divalidasi strict di `validators/`.                                                                                |
| 5   | Sanitasi HTML          | [x] SELESAI | DOMPurify, whitelist tag dasar, tanpa atribut.                                                                                                           |
| 6   | Migrasi DB aman        | [x] SELESAI | Kode watchlist memakai anime_catalog + user_anime. Tabel animes lama jadi cadangan.                                                                      |
| 7   | standarkan AniList     | [x] SELESAI | Timeout 10 detik, cache memori 5 menit, pesan error 429/502/504.                                                                                         |
| 8   | Test runner            | [x] SELESAI | Vitest + Supertest, database test AniWatchList_test, ~28 tes auth, ~93 tes watchlist, ~51 tes katalog (AniList di-mock). Tidak ada tes it.fails tersisa. |

## 5. Utang Teknis dan Kebersihan (lengkap)

- `frontend/package.json` bernama `react-starter-kit`, ganti jadi `anisphere-frontend`.
- Nama file dan komentar campur Indonesia dan Inggris (`aunt`). Rapikan saat refactor modul.
- Daftar filter katalog ada di dua tempat (validator backend dan frontend/src/utils/catalogFilters.js). Jaga tetap sama.
- tests/base-schema.sql menyalin skema users dan sp_insert_user dari project_akhir_blk.sql; jaga tetap sama.
- Perilaku belum tercatat di API.md: isi data pada respons DELETE; hasil PATCH saat episode sudah sama dengan total.
- Batas minimal JWT_SECRET (16) ada di dua tempat (env.mjs dan tests/support/env.mjs), jaga tetap sama.
- Katalog hanya disegarkan saat ada yang menambahkan anime itu (tidak ada penyegaran terjadwal, MyList tidak memicu penyegaran).
- Variabel CORS_ORIGINS, COOKIE_SECURE, COOKIE_SAMESITE wajib ada di .env dan .env.test di tiap perangkat (cek Linux).
- Logout hanya menghapus cookie, tidak ada revokasi token: JWT yang bocor berlaku sampai kedaluwarsa (7 hari).
- Koleksi Bruno (backend/api_test) harus memakai cookie + header X-CSRF-Token. Perbarui jika masih Bearer.
- Sebelum produksi: COOKIE_SECURE=true, HTTPS, CORS_ORIGINS produksi, frontend dan backend satu domain induk, NODE_ENV=production (stack error dimatikan).
- State pembatas laju di memori proses (per instance); pindah ke store Redis jika multi-instance. Produksi di belakang proxy wajib mengisi TRUST_PROXY sesuai jumlah proxy.
- controller watchlist masih memanggil model langsung, service baru hanya untuk statistik
- Nama internal watchlist (Anime, getAllAnime, cariAnimeById) masih campur Indonesia dan Inggris. Jangan mengganti nama field respons `anim_*`, itu kontrak.
- Komentar di watchlist.model.mjs masih menyebut Stored Procedure padahal sudah query biasa. Perbaiki sambil lalu.
- bio dan displayName disimpan apa adanya; frontend wajib merender sebagai teks (tidak boleh dangerouslySetInnerHTML).
- Regex username hanya untuk pendaftar baru; username lama bisa tidak cocok (cek query pemeriksaan di setiap perangkat) dan diakses ter-encode.
- Hitungan follow dihitung saat diminta dengan `COUNT(*)` (tanpa cache). Bergantung pada indeks: primary key (follower_id, following_id) dan indeks foreign key following_id dari migrasi 005. Jika kelak lambat, tambah kolom hitungan atau cache.
- GET profil kini menjalankan 2 query tambahan (hitungan dan isFollowing) secara paralel.
- Pencocokan username mengikuti collation MySQL (tidak peka huruf besar/kecil); respons follow memakai ejaan tersimpan.
- Daftar followers/following, pencarian pengguna, dan notifikasi follow belum ada (Phase 5 untuk notifikasi).
- Menyimpan formulir edit profil tanpa mengubah apa pun menyimpan username sebagai displayName (bukan null). Tidak berbahaya; rapikan di D6 (kirim null bila sama dengan username).
- Frontend belum punya test runner; UI diverifikasi manual. Pertimbangkan Vitest + Testing Library setelah fase desain.
- Gambar berat: public/favicon.png (304 KB) dan public/logo.png (250 KB). Optimalkan.
- Nama berkas logo di Header.jsx (LOGO_SRC) harus sama dengan berkas di frontend/public/.
- Halaman lama masih memakai warna mentah (`slate-*`, `bg-white`) dan belum memakai token; dirapikan di D3 sampai D7.
- utils/formatStatus.js dan utils/formatValue.js tidak lagi diimpor AnimeDetail (kini memakai animeLabels.js); berkas belum dihapus dan pemakai lain belum diperiksa.
- AnimeListItem memakai div dengan kelas yang sama seperti CardImage, bukan komponen Card. Samakan ke Card di D8 bila Card cocok.
- Teks antarmuka Inggris sudah mencakup Home, FilterTabs, Pagination, CardImage, animeLabels, komponen D3C, Header, NavDrawer, Footer, ThemeToggle, Modal, ErrorApiPage, NotFound, dan formatDate (L1), AnimeDetail (D4). Masih memuat teks Indonesia: layouts/MainLayout.jsx ("Skip to content"), features/profile/\*, pages/Profile.jsx, pages/ProfileEdit.jsx, LoginForm dan form Register (components/features/aunt), ProtectedRoute.jsx. Dirapikan per chat desain. AnimeCard, AnimeTable, dan komponen lain di components/features/{anime,user} masih menunggu D5B/D5C.
- Pemanggil formatDate (ProfileHeader, MyList) perlu dicek saat berkasnya disentuh. formatDate hanya menerima { year, month, day }; periksa apakah joinedAt (string ISO) di ProfileHeader benar-benar lewat fungsi ini.
- getAnimeTitle dipakai di Home, carousel, dan Detail. Tinggal tempat lain yang menampilkan judul AniList (MyList memakai anim_title dari server).
- AnimeDetail.jsx masih memiliki handleAddToList sendiri (kata-kata Indonesia, mengirim tier/score/notes null). Dialihkan ke useAddToList di D4.
- Error tak terduga (500) meneruskan err.message mentah ke klien (error.middleware dan controller katalog). Pertimbangkan pesan generik di produksi.
- Skor lencana carousel = averageScore / 10 (1 desimal). Samakan dengan CardImage bila formatnya berbeda.
- Dot indikator carousel selebar 24px x tinggi 44px (bukan 44x44) agar delapan titik muat di 375px.
- Cache useFeatured hanya di memori modul (hilang saat reload); TTL 5 menit, dibersihkan saat Try again.
- `pnpm catalog:refresh` adalah skrip pemeliharaan sekali pakai (T1) untuk judul lama yang masih english. Setelah dijalankan di kedua perangkat, skrip, fungsi refreshCatalog, getAnimeBatches, dan tes-nya boleh dihapus.
- Wajib dilakukan sendiri: backup, lalu pnpm catalog:refresh --dry-run dan pnpm catalog:refresh di tiap perangkat.
- Galat id tidak valid (400) pada GET /catalog/anime/:id ditampilkan sama dengan 404 ("Anime not found").
- ErrorApiPage masih memakai warna mentah (red-600, #666); dirapikan di D8.
- Sidebar Detail membaca season, seasonYear, popularity, favourites, source, studios, externalLinks dari GET /catalog/anime/:id (dikirim sejak D4B-1); "-" hanya bila AniList mengirim null.
- Relations di Detail hanya kerangka ("Coming soon"). Characters berdata sejak D4B-1 (10 item, halaman 1).
- MyList: judul dan tanggal ditambahkan perlu helper tanggal untuk string ISO (formatDate hanya menerima { year, month, day }) (selesai); ditangani di D5.
- anim_rewatches dikirim dan ditampilkan di modal edit (D5A); tampil di tabel MyList di D5B.
- Tes watchlist tidak mengecek baris lama yang sudah ada sebelum migrasi 006 (otomatis 0 lewat DEFAULT); cukup dicek manual di tiap perangkat setelah pnpm migrate.
- Menutup modal edit (Esc, klik latar, Cancel) tidak meminta konfirmasi bila ada perubahan yang belum disimpan (D8).

## 6. Rencana Lama (arsip)

1. Hapus 3 file Jikan dan baris comment-nya di `app.mjs`. Cari kata `jikan` di seluruh kode.(selesai)
2. Phase 0 #1 dan #2 (AuthProvider ganda, `VITE_API_URL`). Isi `frontend/.env.example`.(selesai)
3. Phase 0 #5 (DOMPurify) dan #7 (timeout + cache AniList).(selesai)
4. Phase 0 #4 (Zod): auth dan watchlist selesai.(selesai)
5. Perbaikan bug kecil backend (nama ganda register, 2 bug model).(selesai)
6. Phase 0 #6 (migrasi SQL, pisah anime_catalog dan user_anime). (selesai)
7. Frontend UX (chat terpisah): login langsung menampilkan navbar dan tab MyList; kata kunci pencarian di URL agar Back mengembalikan hasil.(selesai)
8. Pagination katalog. (selesai)
9. Filter kategori di Home (10 tab). (selesai)
10. Phase 0 #8 (test runner). Bagian A: selesai (28 tes auth lolos). Bagian B: tes watchlist + katalog (AniList di-mock).(selesai)
11. Backend cleanup kecil, bagian A dan B. (selesai)
12. C1, C2, C3 (selesai).
13. Phase 0 #3: 13A backend (selesai); 13B frontend (selesai); 13C backend (hapus Bearer dan token di body login).(selesai)
14. Rate limiter (login, katalog, POST /anime).(selesai)
15. Hapus tabel animes lama dan 2 stored procedure, rapikan project_akhir_blk.sql, cek db-project-test.sql (tugas terpisah).(selesai)
16. Refactor backend ke modules/ (16A sampai 16D). (selesai)
17. Phase 2 (profil dan follow): 2A, 2B, 2C, dan 2D. (selesai)
18. Fase desain: D1, D2, D3 (D3A sampai D3D) selesai; 18: D4 Detail selesai; berikutnya D5 MyList; D6 Profil + aksen (plus backend migrasi 006); D7 Login dan Register; D8 poles.
    18a. T1: judul anime romaji di katalog server dan skrip catalog:refresh. (selesai)
    18b. L1: terjemahan frontend (header, laci, footer, tema, Modal, halaman galat). (selesai, kecuali MainLayout.jsx)
    18c. L2A: terjemahan pesan server. (selesai) L2B: perbarui tes dan koleksi Bruno ke pesan Inggris. (selesai)
    18d. L3: pesan 500 generik di produksi (log lengkap tetap di server).
19. Phase 3 (posts, comments, likes, upload gambar, avatar dan banner).
20. W1 (rewatches, selesai); D5A (selesai), D5B, D5C, D5D (MyList), F1 (favorites).

## 7. Log Lengkap

### Ringkasan riwayat (lengkap: docs/PROGRESS-ARSIP.md)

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

- **2026-12-16** — P3A (post dan like, backend)
  - Selesai: butir 1 sampai 10 selesai penuh. (1) Migrasi 010: posts dan post_likes. (2) Post teks 1-1000 karakter, tautan anime opsional lewat animeExternalId (ensureCatalogEntry). (3) POST /posts, DELETE /posts/:id (hanya pemilik), POST dan DELETE /posts/:id/like (idempotent). (4) GET /posts (tamu boleh), GET /posts/following (login). (5) GET /users/:username/posts (403 untuk profil privat, lewat findViewableProfile). (6) Paginasi page/limit (default 20, maks 50, terbaru dulu, meta.hasNextPage) dan bentuk Post. (7) Post yang tidak boleh dilihat: like, unlike, dan delete = 404. (8) Pembatas laju createPost 10/15 menit dan postLike 60/15 menit. (9) Body JSON rusak tadinya mengirim status angka 400; kini selalu "error" dengan pesan generik. (10) Tes posts.test.mjs dan invalidJson.test.mjs, API.md diperbarui.
  - File baru: backend/src/db/migrations/010_create_posts_and_post_likes.sql, backend/src/modules/posts/{index,posts.model,posts.service,posts.controller,posts.routes,posts.validator}.mjs, backend/tests/{posts,invalidJson}.test.mjs
  - File diubah: backend/src/config/{env,rateLimit}.mjs, backend/src/app.mjs, backend/src/middlewares/error.middleware.mjs, backend/src/modules/users/{users.service,users.controller,users.routes}.mjs, backend/tests/support/db.mjs, docs/API.md, docs/PROGRESS.md
  - Keputusan baru: privasi post = privasi penulis, ditegakkan di SQL (penulis publik atau penulis = pemanggil); post penulis privat tidak tampil di feed siapa pun kecuali penulisnya, termasuk tab Following; menjadi privat langsung menyembunyikan post lama. Like dan unlike idempotent (POST/DELETE), bukan toggle PRD. Kolom is_spoiler PRD tidak dibuat (di luar P3A). Kolom user di post_likes memakai us_id (sama dengan favorit), bukan user_id seperti draf PRD. DELETE post: 404 bila tidak ada atau tidak boleh dilihat, 403 bila terlihat tetapi bukan milik. Paginasi OFFSET (maks page 1000); LIMIT dan OFFSET disisipkan ke teks SQL setelah dicek bilangan bulat, bukan lewat tanda tanya. users.service memanggil listPostsByAuthor dari posts/index.mjs, dan skema query dibagi lewat posts/index.mjs. Query daftar post strict (parameter asing 400). error.middleware: status selalu "error"; JSON rusak = "Request body is not valid JSON".
  - Utang: panjang post dihitung dalam unit UTF-16 (emoji = 2), jadi batas efektif bisa sedikit lebih kecil dari 1000 karakter. Feed OFFSET bisa menggeser item bila ada post baru; pertimbangkan kursor di fase optimasi (Phase 5). Query feed memakai subquery COUNT per baris; cukup untuk skala sekarang, perlu diukur bila ramai. Pesan 413 (body terlalu besar) dari body-parser belum dipetakan dan belum ada di daftar status API.md. Avatar belum ada di author (menyusul P3E).
  - Berikutnya: P3B (komentar + satu tingkat balasan).
- **2026-12-17** — P3B (komentar dan satu tingkat balasan, backend)
  - Selesai: butir 1 sampai 8 selesai penuh. (1) Migrasi 011: tabel post_comments (parent_comment_id, FK CASCADE). (2) GET /posts/:id/comments (tamu boleh): komentar utama terlama dulu dengan paginasi page/limit (default 20, maks 50), tiap komentar memuat replies. (3) POST /posts/:id/comments: content 1-500 karakter plain text, parentCommentId opsional; induk dari post lain = 400, membalas balasan = 400, induk tidak ada atau tersembunyi = 404, balasan ke-51 = 409. (4) DELETE /posts/:id/comments/:commentId oleh penulis komentar atau pemilik post; balasan ikut terhapus. (5) Post tidak terlihat = 404; komentar penulis privat hanya terlihat olehnya dan balasan di bawahnya ikut tersembunyi. (6) Objek Post bertambah commentsCount (hanya yang terlihat pemanggil, termasuk balasan). (7) Pembatas laju createComment 20/15 menit per user. (8) Tes comments.test.mjs, API.md diperbarui.
  - File baru: backend/src/db/migrations/011_create_post_comments.sql, backend/src/modules/comments/{index,comments.model,comments.service,comments.controller,comments.routes,comments.validator}.mjs, backend/tests/comments.test.mjs
  - File diubah: backend/src/modules/posts/{index,posts.model,posts.service}.mjs, backend/src/app.mjs, backend/src/config/{env,rateLimit}.mjs, backend/tests/support/db.mjs, backend/tests/posts.test.mjs (daftar kunci Post), docs/API.md, docs/PROGRESS.md
  - File dihapus: -
  - Keputusan baru: modul terpisah modules/comments/ (sesuai PRD); rutenya dipasang di /api/posts sebelum router posts. comments hanya mengimpor posts/index.mjs (requireVisiblePost), tidak sebaliknya. Tabel post_comments memakai kolom user_id (seperti posts). Aturan visibilitas komentar = aturan post (penulis publik atau penulis = pemanggil), plus balasan hanya terlihat bila induknya terlihat; aturan yang sama ditulis di SQL commentsCount (posts.model) dan di comments.model, dijaga tes. Batas 50 balasan memakai transaksi dengan SELECT ... FOR UPDATE pada baris induk; semua balasan dihitung, termasuk yang tersembunyi. Induk tidak ada atau tersembunyi = 404, induk post lain = 400. Hapus: penulis komentar atau pemilik post (403 untuk lainnya), tidak idempotent (404 bila sudah hilang). Komentar memuat canDelete agar frontend tahu kapan tombol hapus tampil. Balasan memuat replies: [] supaya satu bentuk Comment. GET komentar hanya kena pembatas global. Asumsi: config/db.mjs adalah pool mysql2 (getConnection).
  - Utang: daftar balasan tidak dipaginasi (maks 50 per komentar, jadi satu halaman bisa memuat hingga 50 x limit balasan). commentsCount memakai subquery per baris di semua daftar post; perlu diukur bila ramai (Phase 5). Panjang komentar dihitung dalam unit UTF-16 (emoji = 2). Belum ada edit komentar dan belum ada commentsCount di respons POST komentar (frontend menghitung sendiri atau muat ulang). app.mjs memasang createFavoritesRoutes dua kali (tidak berbahaya, tetapi mubazir; rapikan di tugas lain).
  - Berikutnya: P3C.
- **2026-12-17** — P3C (feed komunitas, frontend)
  - Selesai: butir 1 sampai 10 selesai penuh. (1) Halaman /community, tautan "Community" di header (lg) dan laci; ForumPanel diubah dari placeholder menjadi kartu dengan tautan ke /community. (2) Tab All dan Following (?tab=, replace; Following hanya bila login). (3) PostCard: penulis, tanggal, teks biasa (baris baru terjaga), anime tertaut, like, jumlah komentar (tampilan saja). (4) PostComposer: maks 1000 dengan penghitung, AnimePicker lewat GET /catalog/anime?q=, tamu melihat ajakan login. (5) Like dan unlike optimistis dengan rollback, cegah klik ganda. (6) Hapus post sendiri lewat ConfirmDialog. (7) Load more dengan dedupe id. (8) Keadaan loading, kosong, error, 429 lewat StateBlocks. (9) Bahasa Inggris, token warna, aksesibel. (10) DESIGN.md diperbarui (bagian 7, 9, 10, 17).
  - File baru: frontend/src/pages/Community.jsx, frontend/src/features/community/{usePostFeed.js,PostCard.jsx,PostComposer.jsx,AnimePicker.jsx,LikeButton.jsx}
  - File diubah: frontend/src/App.jsx, frontend/src/components/common/{Header,NavDrawer}.jsx, frontend/src/features/community/ForumPanel.jsx, docs/DESIGN.md, docs/PROGRESS.md
  - File dihapus: -
  - Keputusan baru: tab disimpan di URL (?tab=following); tamu hanya melihat feed All tanpa tab. Like memakai update optimistis lalu disamakan dengan respons server; tombol memakai aria-disabled saat pending agar fokus tidak hilang. Post baru dari form langsung ditaruh paling atas feed aktif (dedupe id). CommunityFeed di-remount (key) saat status login berubah agar likedByMe dan isOwner selalu segar. Pencarian anime di form memakai debounce 400 ms dan batas laju katalog yang sama (60/menit per IP). ForumPanel tidak lagi menerima prop posts. Tidak ada library baru dan tidak ada perubahan backend atau API.md.
  - Utang: paginasi offset bisa menggeser item bila ada post baru saat menggulir (id ganda dibuang, tetapi satu item bisa terlewat; kursor dipertimbangkan di Phase 5). Pesan 500 production ("Internal server error") ditampilkan apa adanya pada aksi like, hapus, dan buat post. Setelah "Load more" halaman terakhir, tombol hilang dan fokus kembali ke body. Avatar penulis masih inisial (menunggu P3E). Judul tab browser untuk /community belum diatur.
  - Berikutnya: P3D (komentar, frontend).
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
- **2026-12-19** — R1 (data Relations untuk Detail, backend)
  - Selesai: (1) Query detail AniList kini meminta relations (relationType + node: id, type, format, title, coverImage.large, status, seasonYear). (2) toRelationItems di anilist.format.mjs: hanya node ANIME, urut PREQUEL, SEQUEL, PARENT, SIDE_STORY, SPIN_OFF, ALTERNATIVE, lalu lainnya (stabil), maks 20 (pemotongan setelah filter dan urut). (3) GET /catalog/anime/:id menambah field relations (selalu array, [] bila kosong). (4) Tes baru di catalog.test.mjs (AniList di-mock): kosong, field hilang, null, bentuk item, null field, fallback judul, manga dibuang, urutan, batas 20, field lain tak berubah. (5) API.md diperbarui.
  - File diubah: backend/src/integrations/anilist/{anilist.client,anilist.format}.mjs, backend/tests/catalog.test.mjs, docs/API.md, docs/PROGRESS.md
  - File baru/dihapus: -
  - Keputusan baru: relations ditaruh di respons detail yang sudah ada, bukan endpoint terpisah (tidak menambah request ke batas katalog 60/menit, ikut cache detail 5 menit, ukuran kecil). Transformasi dilakukan sebelum cache, jadi controller tidak berubah dan ensureCatalogEntry tidak terpengaruh. relationType dikirim sebagai kode mentah (label diterjemahkan di frontend). Tes lama "detail diteruskan apa adanya" disesuaikan menjadi { ...detail, relations: [] }. Tanpa migrasi (terbaru tetap 011).
  - Utang: relationType memakai versi default AniList (argumen version: 2 tidak dipakai); bila AniList menghapus versi lama, perlu ditinjau. Relasi ganda ke anime yang sama dengan jenis berbeda tidak di-dedupe. Belum diuji dengan AniList sungguhan selain curl manual.
  - Berikutnya: R2 (frontend: kartu Relations di Detail, ganti placeholder).
- **2026-12-20** — R2 (kartu Relations di Detail, frontend)
  - Selesai: (1) AnimeRelations memakai data `relations` dari respons detail (tanpa request baru); kosong = seluruh bagian disembunyikan. (2) Kartu: sampul (alt kosong), Badge label relasi, judul romaji sebagai satu tautan ke /anime/:externalId, baris format · seasonYear · status. (3) Peta label relasi dan helper httpsUrl di utils/animeLabels.js. (4) 6 item pertama, tombol "Show all (N)" / "Show less" dengan aria-expanded dan aria-controls. (5) Sampul divalidasi https; gagal validasi atau gagal dimuat tampil "No image". (6) Pindah antar Detail: key={anime.id} mereset "Show all", scrollTo(0, 0) tiap id berubah. (7) Skeleton Detail memuat kartu Relations. (8) DESIGN.md diperbarui (bagian 9 dan 19).
  - File diubah: frontend/src/utils/animeLabels.js, frontend/src/features/anime/AnimeRelations.jsx, frontend/src/features/anime/AnimeDetailSkeleton.jsx, frontend/src/pages/AnimeDetail.jsx, docs/DESIGN.md, docs/PROGRESS.md
  - File baru/dihapus: -
  - Keputusan baru: Relations dirender hanya bila ada isi, termasuk pembungkus grid-nya (baris Characters bergeser ke lg:row-start-2). Tombol Show all ada di kanan heading agar posisinya tetap saat daftar berubah tinggi. Kunci item = externalId + relationType (relasi ganda ke anime yang sama dengan jenis berbeda tetap tampil, sesuai catatan R1). Tanpa library baru, tanpa perubahan backend atau API.md.
  - Utang: Sampul cadangan "No image" dibuat lokal di AnimeRelations (belum ada komponen bersama; ProfileFavorites memakai pola yang sama). Pemanggilan scrollTo di AnimeDetail bisa tumpang tindih bila router sudah punya ScrollToTop (tidak berbahaya). Belum diuji di browser dengan kontras poster nyata.
  - Berikutnya: U1
- **2026-12-20** — R3 (Relations mencakup manga dan light novel, backend)
  - Selesai: (1) Query detail AniList meminta startDate { year } pada node relasi. (2) toRelationItems menerima node ANIME dan MANGA (light novel = MANGA berformat NOVEL); tipe lain dibuang sebelum batas. (3) Item Relation bertambah type ("ANIME"|"MANGA") dan startYear (number|null); format tetap kode mentah, seasonYear tidak berubah (null untuk manga). (4) Urutan: PREQUEL, SEQUEL, PARENT, ADAPTATION, SIDE_STORY, SPIN_OFF, ALTERNATIVE, lainnya; dalam satu kelompok ANIME dulu, lalu MANGA, selebihnya urutan AniList. Batas 20 menjadi 30. (5) Tes catalog.test.mjs diperbarui (manga, NOVEL, ONE_SHOT, urutan, ANIME sebelum MANGA, batas 30, tipe tak dikenal). (6) API.md diperbarui.
  - File diubah: backend/src/integrations/anilist/{anilist.client,anilist.format}.mjs, backend/tests/catalog.test.mjs, docs/API.md, docs/PROGRESS.md
  - File baru/dihapus: -
  - Keputusan baru: tambah field, tidak ada field lama yang diubah. externalId MANGA = ID manga AniList (ruang ID terpisah dari anime, bisa sama dengan ID anime). Filter memakai daftar putih ANIME dan MANGA. Controller, service, cache, dan ensureCatalogEntry tidak berubah. Tanpa migrasi (terbaru tetap 011), tanpa endpoint baru.
  - Utang: Ketidakcocokan R2 dengan data manga (tautan salah dan key bentrok) sudah diselesaikan di R4. Relasi ganda ke node yang sama dengan jenis berbeda tetap tidak di-dedupe. Manga di relasi tanpa batas khusus (manga bisa memenuhi jatah 30 bila anime sedikit). Belum diuji dengan AniList sungguhan selain curl manual.
  - Berikutnya: R4 (frontend: kartu manga dan light novel tidak bisa diklik, hover atau fokus menampilkan "Coming soon"; key item = type + externalId + relationType; tampilkan startYear bila seasonYear null).
- **2026-12-20** — R4 (kartu Relations untuk manga dan light novel, frontend)
  - Selesai: (1) Item type ANIME (atau tanpa type) tetap satu tautan ke /anime/:externalId. (2) Item MANGA dirender sebagai <button type="button" aria-disabled="true"> tanpa tautan, tetap bisa difokus. (3) "Coming soon" di atas sampul (scrim bg-black/70, teks putih) saat hover, fokus keyboard, dan ketuk; ketuk lagi, blur, atau ketuk di luar menyembunyikan; teks selalu di DOM (aria-hidden) dan dihubungkan lewat aria-describedby; tanpa animasi. (4) relationFormatLabel: Manga, Light novel, One-shot, format lain huruf judul; baris info jenis · tahun (seasonYear atau startYear) · status. (5) Label ADAPTATION "Adaptation". (6) Kunci item = type + externalId + relationType. (7) Perilaku R2 tidak berubah. (8) DESIGN.md bagian 19 dan 9 diperbarui.
  - File diubah: frontend/src/utils/animeLabels.js, frontend/src/features/anime/AnimeRelations.jsx, docs/DESIGN.md, docs/PROGRESS.md
  - File baru/dihapus: -
  - Keputusan baru: item tanpa field type dianggap ANIME supaya kompatibel dengan backend sebelum R3. Hanya ANIME yang boleh ditautkan. formatStatus.js tidak dipakai Relations dan tidak diubah; statusLabel sudah mencakup lima status. Hover dikandalkan pada perilaku Tailwind 4 (hover hanya di perangkat berhover). Tanpa library baru, tanpa perubahan backend atau API.md.
  - Utang: Belum diuji di perangkat sentuh sungguhan (Safari iOS tidak memfokus tombol saat ketuk; ditangani lewat pointerdown di luar kartu). Kontras scrim belum diukur di browser pada poster nyata.
  - Berikutnya: U1
- **2026-12-20** — U1 (daftar pengguna dengan pencarian, backend)
  - Selesai: (1) GET /users?q=&page=&limit= (tamu boleh, tanpa auth). (2) Hanya profil publik (tanpa baris profil = publik); profil privat tidak muncul, termasuk bagi pemiliknya. (3) q dipangkas, maks 30 karakter, cocok sebagian pada username ATAU displayName, tanpa membedakan huruf besar kecil (LOWER di kedua sisi, jadi tidak bergantung collation); %, \_, dan \ diperlakukan sebagai teks biasa (ESCAPE '!'). (4) Urutan tetap: followersCount DESC, us_created_at DESC, us_name ASC. (5) page 1-1000, limit 1-48 (default 24), meta { page, limit, hasNextPage } lewat teknik limit+1. (6) Item: username, displayName, avatarUrl, followersCount. (7) Pembatas laju userLists (60 per menit per IP). (8) Tes user-search.test.mjs dan API.md diperbarui.
  - File diubah: backend/src/modules/users/{users.validator,users.model,users.service,users.controller,users.routes}.mjs, docs/API.md, docs/PROGRESS.md
  - File baru/dihapus: backend/tests/user-search.test.mjs
  - Keputusan baru: memakai limiter userLists (bukan limiter katalog) agar tidak berbagi hitungan dengan katalog dan tanpa mengubah env; sekarang dibagi lima endpoint. Query strict seperti daftar post. Tanpa migrasi (terbaru tetap 011) dan tanpa total. Profil privat hilang dari daftar tetapi tetap bisa dibuka lewat URL langsung /users/:username (follow ke profil privat tetap diizinkan).
  - Utang: pencarian LIKE '%q%' dan pengurutan memakai COUNT per baris, cukup untuk skala sekarang; bila pengguna ribuan, pertimbangkan kolom followers_count atau FULLTEXT. Paginasi offset bisa menggeser item bila ada pengguna baru. Frontend sebaiknya menunda (debounce) kotak cari agar tidak menghabiskan 60 permintaan per menit.
  - Berikutnya: U2
- **2026-12-21** — U2 (halaman /users, frontend)
  - Selesai: daftar pengguna publik dengan pencarian (debounce 400 ms, Enter langsung), keadaan di URL (?q, ?page), Previous/Next, pembatalan request basi, keadaan loading/kosong/error, tautan di header dan laci.
  - File diubah: frontend/src/App.jsx, components/common/{Header,NavDrawer,icons}.jsx, docs/DESIGN.md, docs/PROGRESS.md
  - File baru: frontend/src/pages/Users.jsx, frontend/src/features/users/{useUserList.js,UserSearchBox.jsx,UserCard.jsx}
  - Keputusan baru: q memakai replace, page memakai entri riwayat; 24 per halaman; tautan Community ikut ditambahkan di header (sebelumnya hanya di laci), grid /users 2/3/4; kartu vertikal di bawah lg.
  - Berikutnya: A1
- **2026-12-21** — A1 (halaman /about, frontend)
  - Selesai: rute publik /about dengan isi sementara (hero, fitur, teknologi, data dan kredit, tentang proyek, tautan opsional); tautan di footer dan laci navigasi. Sudah diuji manual (2026-12-21).
  - File diubah: frontend/src/App.jsx, components/common/{Footer,NavDrawer,icons}.jsx, docs/DESIGN.md, docs/PROGRESS.md
  - File baru: frontend/src/pages/About.jsx, frontend/src/features/about/{aboutContent.js,AboutParts.jsx}
  - Keputusan baru: semua isi halaman ada di aboutContent.js; About tidak masuk header utama; document.title tidak diatur.
  - Berikutnya: laci navigasi dan avatar di header
- **2026-12-21** — AV1 (avatarUrl di data sesi, backend)
  - Selesai: user pada respons login dan userInfo pada GET /auth/profile memuat avatarUrl (string|null); register menambah avatarUrl: null; tes session-avatar.test.mjs; API.md diperbarui.
  - File diubah: backend/src/modules/users/{users.model,users.service,index}.mjs, backend/src/modules/auth/{auth.service,auth.controller}.mjs, docs/API.md, docs/PROGRESS.md
  - File baru: backend/tests/session-avatar.test.mjs
  - Keputusan baru: avatarUrl tidak masuk JWT; GET /auth/profile membacanya dari database. Tanpa migrasi dan tanpa pembatas laju baru.
  - Berikutnya: N1
- **2026-12-22** — N1 (avatar header dan Recent updates, frontend)
  - Selesai: avatarUrl di objek user (login dan cek sesi), updateUser di AuthProvider, avatar header, "Recent updates" di laci. Juga: scrollbar kustom di CSS global (DESIGN.md bagian 23). Sudah diuji manual (2026-12-22).
  - File diubah: frontend/src/context/AuthProvider.jsx, components/common/{Header,NavDrawer,StateBlocks}.jsx, features/profile/{ProfileImages.jsx,useProfileAnimeList.js,LastUpdateItem.jsx}, docs/DESIGN.md, docs/PROGRESS.md, frontend/src/assets/styles/index.css
  - File baru: frontend/src/features/profile/RecentUpdates.jsx
  - Keputusan baru: cache 60 detik di memori lewat opsi maxAge pada useProfileAnimeList; API tidak berubah.
  - Berikutnya: publikasi (H1)
  - Lisensi: MIT (file LICENSE). Tugas kecil: samakan license di backend/package.json, engines.node frontend ke 24.x, hapus VITE_API_URL aktif di frontend/.env.example.
