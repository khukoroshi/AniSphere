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
- Tes backend: `backend/vitest.config.mjs`, `backend/tests/` (base-schema.sql, base-legacy-animes.sql, global-setup.mjs, setup.mjs, support/, {auth,auth-cookie,watchlist,catalog,catalog-featured,rateLimit,db,architecture,users,follow}.test.mjs).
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

- Database `AniWatchList`. Tabel: `users`, `anime_catalog`, `user_anime` (kolom rewatches INT UNSIGNED NOT NULL DEFAULT 0 sejak migrasi 006), `schema_migrations`, `animes_legacy` (cadangan hasil rename migrasi 004, tidak dipakai kode), `user_profiles` dan `follows` (migrasi 005; follows dipakai sejak 2B), `user_favorite_anime` (migrasi 007; FK ke users dan anime_catalog, ON DELETE CASCADE).
- Stored procedure: hanya `sp_insert_user` (dipakai auth).
- Migrasi: 001 sampai 008. Berikutnya 009.
- DROP MANUAL animes_legacy pada atau setelah 2026-12-16, setelah backup, di luar runner migrasi, lalu catat di sini.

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
- tests/base-schema.sql dan tests/base-legacy-animes.sql menyalin skema users dan animes. Hapus base-legacy-animes.sql saat animes_legacy di-drop; rapikan project_akhir_blk.sql dan migrasi 001/002 jika sudah tidak dibutuhkan.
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
- Refactor: pensiun tabel animes (animes_legacy), modules/ (16A sampai 16D). Phase 2: profil dan follow (2A sampai 2D).
- Desain: DESIGN.md (D0), fondasi (D1), kerangka (D2), Home (D3A sampai D3D), Detail (D4, D4b, D4c).
- Terjemahan: T1 (judul romaji), L1 (frontend), L2 (pesan server).
- Watchlist: W1 (Total Rewatches, migrasi 006).
- Desain lanjutan: D5A (modal edit baru), D5B (MyList: tabel gabungan, filter, urut, kartu), D5C (Currently Watching diperkaya), D5D (WatchlistProvider, "In your list" di Detail, hati placeholder), D6B-1 (Profil: kerangka, aksen, status, terjemahan, picker aksen), D6B-2 (Profil: statistik dan distribusi skor), D6B-3 (Profil: favorit anime, Characters placeholder), D4B-1 (Detail: sidebar, Characters, Trailer), D4B-2 (halaman All characters), D4B-3 (modal trailer di Detail), D6C-2 (halaman list publik read-only dan tombol Anime list), D6C-3 (frontend: kartu "Last anime updates"), D7 (frontend: tampilan Login dan Register).
- Favorit dan profil, backend: F1A (favorit anime, migrasi 007), D6A (aksen profil migrasi 008, favorit dan list publik), F2A (karakter favorit, migrasi 009), D6C-1 (?limit= di daftar anime publik), batas displayName 20 (di service, bukan Zod). Frontend: F1B (hati berfungsi), F2B (karakter favorit di Detail dan profil).

- **2026-12-07** — D6B-1 (Profil: kerangka, aksen, status, terjemahan, picker aksen)
  - Selesai: ProfileLayout (satu grid CSS: banner, avatar, identitas, detail, konten; tiga tata letak: <640 bertumpuk, sm avatar menjorok di atas banner dengan identitas di kanan, lg dua kolom gaya GitHub dengan sidebar 18rem). Banner placeholder gradien dari aksen profil (dekoratif, gambar di Phase 3). data-accent hanya di akar ProfileLayout. Tombol Anime List: pemilik menaut ke /myList, pengunjung ComingSoonButton. Status halaman: skeleton memakai ProfileLayout yang sama, 404 "User not found" + tautan Home, 429 pesan server, jaringan + Retry, panel "This profile is private" di slot konten. Form edit: ProfileAccentPicker (fieldset + legend "Accent color", radio asli, swatch + nama + cincin + centang), payload PUT memuat accent. Terjemahan Inggris: halaman profil, form edit, profileErrors.js. FollowButton dan ProfileEditForm dipindah ke token dan komponen Button/Input/Textarea.
  - File diubah: frontend/src/pages/Profile.jsx, frontend/src/pages/ProfileEdit.jsx, frontend/src/features/profile/{ProfileStatus.jsx, FollowButton.jsx, ProfileEditForm.jsx, profileErrors.js, profileApi.js}, frontend/src/components/common/Avatar.jsx (ukuran xl)
  - File baru: frontend/src/features/profile/{ProfileLayout, ProfileBanner, ProfileIdentity, ProfileDetails, ProfileAccentPicker}.jsx, frontend/src/features/profile/profileAccents.js
  - File dihapus: frontend/src/features/profile/ProfileHeader.jsx
  - Keputusan baru: sidebar dipecah jadi ProfileIdentity dan ProfileDetails (bukan satu ProfileSidebar) karena di tablet avatar harus berada di antara identitas dan detail. CSS aksen untuk 5 kunci sudah ada sejak D1 (index.css), nilainya sama dengan DESIGN.md bagian 5, jadi tidak ada perubahan CSS. Nilai yang dipakai: violet #8250df/#ab7df8, teal #0f766e/#39c5cf, orange #bc4c00/#f0883e, pink #bf3989/#f778ba, green #1a7f37/#3fb950 (terang/gelap); teks di atasnya putih/#0d1117. Pada D6B-1 aksen profil hanya mewarnai banner dan swatch; tombol dan cincin fokus tetap aksen global. Swatch "Default" memakai bg-accent-emphasis, bukan --profile-accent, agar tidak ikut berubah mengikuti pilihan. Lencana "Private" tampil untuk siapa saja yang melihat profil privat. Textarea bio memakai maxLength (teks tempelan dipotong di 500). Pemilik tidak melihat ProfileStats baru sampai D6B-2; ProfileStats dan ScoreDistribution masih Indonesia dan berwarna mentah (slate/indigo), tidak disentuh. Tidak ada perubahan backend, API.md, rute, atau library.
  - Berikutnya: D6B-2 (ProfileStats dan ScoreDistribution ditulis ulang dengan token + terjemahan, batang memakai bg-profile-accent), lalu D6B-3 (favorit dan tombol Anime List berfungsi; GET /users/:username/favorites/anime dan /anime, tangani 403 privat dan 429). Setelah itu D4B (opsional), F2, D7, D8. Pengingat tetap: DROP manual animes_legacy pada atau setelah 2026-12-16, setelah backup.
  - Revisi 2026-12-07 (setelah tinjau tampilan): ProfileActions baru (Edit profile/Follow + Anime List) menjadi sel grid sendiri: ponsel dua tombol berdampingan di bawah baris avatar + identitas; tablet bertumpuk di kolom kanan kosong; laptop bertumpuk di bawah identitas (Anime List naik dari paling bawah sidebar). Avatar xl: 120px (ponsel), 144px (tablet), 224px (laptop). Identitas di kanan avatar sejak ponsel. ProfileIdentity tidak lagi memuat tombol; ProfileDetails tidak lagi memuat Anime List. Batas display name di form edit 30 karakter (maxLength + validasi klien).
- **2026-12-07** — Batas displayName 20 karakter
  - Selesai: batas displayName 1-20 diterapkan di users.service.updateOwnProfile. Nilai >20 hanya diterima bila sama persis dengan display_name tersimpan (profil lama), jadi mengganti aksen atau bio tidak gagal. Zod tetap max 100 sebagai pagar kasar. Form edit: batas 20 (bug konstanta ganda diperbaiki), nilai awal dikosongkan bila username >20 (fallback), validasi klien membandingkan dengan savedName. Tes batas (20 lolos, 21 dan 101 ditolak, profil lama lolos saat tidak diubah).
  - File diubah: backend/src/modules/users/{users.validator,users.service}.mjs (validator hanya komentar), backend/tests/users.test.mjs, frontend/src/features/profile/ProfileEditForm.jsx, API.md
  - Keputusan baru: batas 20 hidup di service, bukan Zod, karena bergantung pada nilai tersimpan. Profil lama tidak dimigrasi atau dipotong.
  - Berikutnya: D6B-3. Pengingat tetap: DROP manual animes_legacy pada atau setelah 2026-12-16, setelah backup.
- **2026-12-07** — D6B-2 (Profil: statistik dan distribusi skor)
  - Selesai: ProfileStats ditulis ulang: H2 "Statistics" berisi kartu "Anime stats" (bar status bertumpuk dekoratif, legenda berisi jumlah, tiga angka: Total entries, Episodes watched, Mean score) dan kartu "Last anime updates" (placeholder Coming soon, tanpa request). Xl dua kolom, di bawah xl bertumpuk. ScoreDistribution ditulis ulang sebagai H2 "Score distribution": tabel skor 10 sampai 1 (caption sr-only, header baris dan kolom), bar bg-profile-accent, jumlah, persen, lalu Mean score, Total scores, dan catatan skor desimal. Keadaan kosong: bar kosong dengan pesan sesuai isSelf, "No scored anime yet.", tanpa NaN. Semua teks stats berbahasa Inggris.
  - File diubah: frontend/src/pages/Profile.jsx (kirim isSelf ke ProfileStats), frontend/src/utils/animeLabels.js (field fill di WATCH_STATUS), frontend/src/features/profile/{ProfileStats,ScoreDistribution}.jsx (ditulis ulang)
  - File baru: frontend/src/features/profile/{AnimeStatsCard,LastAnimeUpdatesCard}.jsx, frontend/src/utils/formatNumber.js (formatNumber, formatMeanScore)
  - Keputusan baru: lebar segmen bar status = flex proporsional terhadap jumlah empat status (bukan stats.total, karena total bisa memuat status lain di luar empat); angka Total entries tetap stats.total. Panjang bar distribusi = jumlah / jumlah terbesar; persen = round(jumlah / total skor). Total scores dihitung di klien dari jumlah 10 kunci scoreDistribution. Distribusi memakai <table> agar tiap angka punya konteks (skor, Entries, Share). Warna isian status lewat field fill di watchStatus() (bg-accent, bg-success, bg-attention, bg-danger). Tanpa perubahan backend, API.md, rute, atau library. Bila layout xl terasa sempit, ganti xl:grid-cols-2 menjadi 2xl:grid-cols-2 di ProfileStats.
  - Berikutnya: D6B-3 (favorit dan tombol Anime List berfungsi; GET /users/:username/favorites/anime dan /anime, tangani 403 profil privat dan 429). Lalu F2, D4B (opsional), D7, D8. DROP manual animes_legacy pada atau setelah 2026-12-16 setelah backup.
- **2026-12-07** — D6B-3 (Profil: favorit anime, Characters placeholder)
  - Selesai: bagian "Favorites" (H2) di bawah Score distribution, berisi kartu "Anime (n/limit)" dan kartu "Characters" (placeholder Coming soon). Kartu anime: satu tautan per item ke /anime/<externalId>, poster 48x72 (alt kosong, lazy, fallback "No image"), judul lewat getAnimeTitle (maks 2 baris), keterangan "<tipe> · <n> eps" ("? eps" bila total 0 atau kosong); 1 kolom di ponsel, 2 kolom dari sm. State: skeleton setinggi kartu asli, kosong (pemilik: pesan + tautan "Browse anime"; pengunjung: "No favorite anime yet."), error umum, 429 (pesan server), 403 (pesan privat, tanpa Retry), 404 sebagai error umum, semua dengan Retry kecuali 403. Profil privat milik orang lain: bagian tidak dirender dan tidak ada request.
  - File diubah: frontend/src/pages/Profile.jsx, frontend/src/features/profile/{profileApi.js, ProfileStats.jsx}
  - File baru: frontend/src/features/profile/{useProfileFavorites.js, ProfileFavorites.jsx, FavoriteAnimeItem.jsx, ComingSoonListCard.jsx}
  - File dihapus: frontend/src/features/profile/LastAnimeUpdatesCard.jsx (digantikan ComingSoonListCard)
  - Keputusan baru: hook dipanggil di Profile.jsx dengan enabled = profil dimuat dan (isSelf atau tidak privat); request berjalan sekali tiap halaman profil dibuka, jadi pemilik selalu melihat favorit terbaru (tanpa cache bersama, tanpa FavoritesProvider). Kunci hasil = percobaan:userId:username (lebih ketat dari username saja, mengikuti useProfile). Judul "Anime (n/limit)" hanya menampilkan angka setelah data siap, selain itu "Anime". Placeholder "Last anime updates" dan "Characters" memakai satu komponen ComingSoonListCard (headingId wajib unik). Tidak ada perubahan backend, API.md, rute, atau library.
  - Berikutnya: D4B (opsional, field tambahan GET /catalog/anime/:id termasuk Characters; prasyarat F2), lalu F2 (karakter favorit, maks 20), D6C (halaman list publik read-only dan ?limit= untuk "Last anime updates"), D7, D8. Pengingat tetap: DROP manual animes_legacy pada atau setelah 2026-12-16, setelah backup.
- **2026-12-08** — D4B-1 (Detail: sidebar, Characters, Trailer)
  - Selesai: penyebab "-" di sidebar = ANIME_DETAIL_QUERY tidak meminta season, seasonYear, source, studios, popularity, favourites, externalLinks, trailer (format.mjs tidak terlibat); semuanya ditambah, plus coverImage.color (dibaca AnimeHero untuk gradien tapi tidak pernah dikirim). Endpoint baru GET /catalog/anime/:id/characters (page, perPage 1-25, default 10; pengisi suara Jepang dari AniList dengan penyaringan languageV2 di server; cache 5 menit per id:page:perPage). Frontend: useAnimeCharacters (terpisah dari useAnimeDetail), AnimeCharacters dan CharacterCard (skeleton, kosong, error + Retry, termasuk 429), TrailerButton (youtube/dailymotion saja, tab baru, thumbnail muncul saat hover/fokus). Sidebar: Source dirapikan (title case), Popularity dan Favorites lewat formatNumber, "-" hanya bila null. API.md diperbarui (bentuk Media, endpoint characters, perbaikan a/b/c).
  - File diubah: backend/src/integrations/anilist/{anilist.client,anilist.format,index}.mjs, backend/src/modules/anime/{anime.controller,anime.routes,anime.validator}.mjs, frontend/src/features/anime/{AnimeCharacters,AnimeHero,AnimeInfoSidebar}.jsx, frontend/src/pages/AnimeDetail.jsx, frontend/src/utils/animeLabels.js, API.md
  - File baru: backend/tests/catalog-characters.test.mjs, frontend/src/features/anime/{useAnimeCharacters.js,CharacterCard.jsx,TrailerButton.jsx,CharacterFavoriteButton.jsx}
  - Keputusan baru: id karakter AniList dipertahankan apa adanya (kunci F2). Halaman Detail kini memicu 2 request katalog (detail + karakter) dan tetap di bawah batas 60 per menit; tanpa pembatas baru. getAnimeCharacters memakai requestAniList dan pemetaan error yang sama dengan detail (helper toAnimeId dipakai bersama). Hanya pengisi suara Jepang pertama yang ditampilkan di kartu. Trailer tanpa embed; thumbnail hanya https. Kartu karakter belum bisa diklik dan tidak ada tautan "All characters".
  - Utang: ComingSoonButton.jsx tidak dipakai lagi di AnimeHero; cari pemakai lain (grep), jika tidak ada hapus. TrailerButton memakai kelas manual karena Button tidak merender anchor; bisa disatukan lewat linkButtonClasses.js nanti (D8). Characters hanya halaman 1 (10 item). Thumbnail trailer dimuat dari host pihak ketiga (lazy) saat Detail dibuka. Relations masih placeholder; features/anime/CharacterFavoriteButton.jsx adalah placeholder dan akan diganti versi features/favorites/ di F2.
  - Berikutnya: D4B-2 (halaman All characters), F2 (karakter favorit, maks 20), D6C, D7, D8, L3. Pengingat tetap: DROP manual animes_legacy pada atau setelah 2026-12-16, setelah backup.
- **2026-12-08** — D4B-2 (halaman All characters)
  - Selesai: rute /anime/:id/characters dengan paginasi 24 per halaman (?page=), semua pengisi suara Jepang di kartu, tautan "All characters" di Detail (hanya bila hasNextPage). Kerangka Detail dipakai bersama lewat AnimeDetailFrame. Hati karakter diubah jadi hati putih, hover merah, klik tetap merah (state lokal).
  - File diubah: frontend/src/App.jsx, frontend/src/pages/AnimeDetail.jsx, frontend/src/features/anime/{useAnimeCharacters.js, CharacterCard.jsx, CharacterFavoriteButton.jsx, AnimeCharacters.jsx}, docs/DESIGN.md
  - File baru: frontend/src/pages/AnimeCharactersPage.jsx, frontend/src/features/anime/{AnimeDetailFrame.jsx, AllCharactersSection.jsx, CharactersPager.jsx}
  - Keputusan baru: Pagination bersama tidak dipakai (tanpa "of N" dan aria-current); CharactersPager di folder fitur. Grid maks 2 kolom. Di ponsel, halaman penuh memakai prop compactOnPhone: satu baris "Voice: nama", tanpa foto. Di bawah lg urutan DOM: karakter dulu, Information di bawah. ID tidak valid = NotFound; 404 anime = error Detail. Tooltip "Coming soon" di hati karakter dihapus; status merah hanya di memori sampai F2. Tanpa perubahan backend, API.md, migrasi, atau library.
  - Utang/ditunda: tombol Back di kerangka memakai navigate(-1), jadi setelah ganti halaman Back kembali ke halaman karakter sebelumnya (bukan ke Detail; tautan "Back to details" tersedia). Skeleton loading awal masih bentuk Detail (Synopsis) di halaman ini. document.title belum memuat kata "Characters".
  - Berikutnya: D4B-3 (modal trailer), F2 (karakter favorit, maks 20; ganti CharacterFavoriteButton), D6C, D7, D8, L3. Pengingat tetap: DROP manual animes_legacy pada atau setelah 2026-12-16, setelah backup.
- **2026-12-09** — D4B-3 (modal trailer di Detail)
  - Selesai: tombol Trailer kini membuka Modal bersama berisi iframe embed 16:9 (YouTube via youtube-nocookie.com, Dailymotion via dailymotion.com), tanpa autoplay; iframe hanya dibuat saat modal terbuka. Footer: "Watch on YouTube/Dailymotion" (tab baru) dan teks bantu di bawah video. Fokus kembali ke tombol saat ditutup. Thumbnail hover dipertahankan. Berlaku di Detail dan /anime/:id/characters (lewat AnimeHero). Membalik keputusan D4B-1 "trailer tanpa embed".
  - File diubah: frontend/src/features/anime/{TrailerButton.jsx, AnimeHero.jsx}, docs/DESIGN.md
  - File baru: frontend/src/features/anime/trailerSource.js
  - Keputusan baru: validasi site dan id dipindah ke trailerSource.js (getTrailerSource); TrailerButton menerima site, videoId, thumbnail, title (bukan url dan siteLabel). API Modal tidak diubah. Tanpa atribut sandbox pada iframe (tidak bisa diuji; opsi tercatat di bawah). Tombol sumber memakai LINK_BUTTON_SECONDARY (utang "kelas manual TrailerButton" dari D4B-1 selesai).
  - Utang: getTrailer di utils/animeLabels.js masih mengembalikan url dan siteLabel yang kini tidak dipakai (sederhanakan di D8). Coba sandbox="allow-scripts allow-same-origin allow-presentation allow-popups allow-popups-to-escape-sandbox" setelah embed terverifikasi. Embed bisa diblokir pemilik video dan tidak terdeteksi (hanya ada teks bantu). Thumbnail hover tetap tidak muncul di ponsel (sentuh langsung membuka modal). Modal di ponsel berupa lembar bawah, bukan layar penuh.
  - Pengingat "Sebelum produksi": index.html dan vite.config.js tidak punya Content-Security-Policy (sudah diperiksa 2026-12-09), jadi embed tidak terblokir saat ini. Jika nanti memasang CSP (header di server produksi, bukan di Vite), izinkan frame-src https://www.youtube-nocookie.com https://www.dailymotion.com dan img-src untuk host thumbnail trailer (AniList mengirim thumbnail dari i.ytimg.com untuk YouTube).
  - Berikutnya: F2 (karakter favorit, maks 20), D6C, D7, D8, L3, tugas kecil Relations di Detail. Pengingat tetap: DROP manual animes_legacy pada atau setelah 2026-12-16, setelah backup.
- **2026-12-09** — F2A (karakter favorit, backend)
  - Selesai: migrasi 009 (character_catalog dan user_favorite_characters). getCharacterById di integrations/anilist (query Character(id), cache 5 menit, 404 jadi "Character not found on AniList", 429/502/504 sama seperti detail anime). ensureCharacterEntry di modules/anime (AniList dipanggil hanya bila karakter belum ada di katalog; tanpa penyegaran). Endpoint GET, POST /favorites/characters dan DELETE /favorites/characters/:externalId (auth + CSRF, idempotent, maks 20, 409 bila penuh, transaksi dengan kunci per user). GET /users/:username/favorites/characters (privasi sama dengan favorit anime). Limiter baru favoriteCharacter (60/15 menit per user, bersama untuk POST dan DELETE). Tes favorite-characters.test.mjs lolos.
  - File diubah: backend/src/integrations/anilist/{anilist.client,anilist.format,index}.mjs, backend/src/modules/anime/index.mjs, backend/src/modules/favorites/{favorites.controller,favorites.routes,favorites.validator,index}.mjs, backend/src/modules/users/{users.service,users.controller,users.routes}.mjs, backend/src/config/{env,rateLimit}.mjs, backend/tests/support/{db,anilist}.mjs, API.md, PRD bagian 5
  - File baru: backend/src/db/migrations/009_create_character_catalog_and_favorite_characters.sql, backend/src/modules/anime/character.catalog.service.mjs, backend/src/modules/favorites/{favorites.characters.model,favorites.characters.service}.mjs, backend/tests/favorite-characters.test.mjs
  - Keputusan baru: POST selalu 200 (baru atau duplikat), respons daftar memakai results dan limit (20) di level atas seperti F1A. Katalog karakter disimpan dengan kunci unik external_id (ID AniList) dan hanya menyimpan name.full, name.native, image.large. Nama: full, lalu native, lalu "Unknown". Metadata katalog tidak pernah disegarkan (di luar lingkup). GET publik berbagi limiter userLists dengan dua endpoint daftar profil lain. Variabel env opsional baru: RATE_LIMIT_FAVORITE_CHARACTER_MAX dan RATE_LIMIT_FAVORITE_CHARACTER_WINDOW_MIN (default 60 per 15 menit). Tes body: externalId teks seperti "5" ditolak (wajib number).
  - Utang: model dan service favorit karakter menduplikasi pola favorit anime (addWithLimit, cek batas); bisa disatukan jadi pembuat generik bila ada jenis favorit ketiga. Baris katalog karakter tidak pernah diperbarui (nama atau gambar lama bisa basi). Karakter hanya bisa difavoritkan lewat ID, belum ada pengecekan bahwa karakter berasal dari anime tertentu.
  - Berikutnya: F2B (hati di kartu karakter, kartu Characters di profil; ganti CharacterFavoriteButton placeholder), D6C, D7, D8, L3, Relations. Pengingat tetap: DROP manual animes_legacy pada atau setelah 2026-12-16, setelah backup.
- **2026-12-10** — F2B (karakter favorit, frontend)
  - Selesai: provider terpisah untuk karakter favorit (dimuat sekali per user.id, kosong saat logout, tanpa request saat anonim, pending per karakter, anti klik ganda). CharacterFavoriteButton kini nyata: aria-pressed, label "Add/Remove <nama> to/from favorites", tamu ke /login dengan state.from, error 409/404/429/502/504/jaringan/403 ditampilkan; sinkron antara Detail dan All characters. Profil: kartu "Characters (n/20)" menggantikan placeholder (skeleton, kosong untuk pemilik dan pengunjung, error dengan Retry kecuali 403, 429 memakai pesan server); profil privat milik orang lain tanpa kartu dan tanpa request.
  - File diubah: frontend/src/main.jsx, frontend/src/features/anime/{CharacterFavoriteButton,CharacterCard,AnimeHero}.jsx, frontend/src/features/profile/{profileApi.js,ProfileFavorites.jsx}, frontend/src/pages/Profile.jsx, docs/DESIGN.md
  - File baru: frontend/src/features/favorites/{CharacterFavoritesContext.js,CharacterFavoritesProvider.jsx,useCharacterFavorites.js}, frontend/src/features/profile/{useProfileCharacterFavorites.js,FavoriteCharacterItem.jsx,FavoriteCharactersCard.jsx}
  - File dihapus: tidak ada. Kode berkomentar di AnimeHero.jsx (import ComingSoonButton dan blok tombol add lama) dibuang.
  - Keputusan baru: FavoritesProvider (anime) tidak diubah; karakter punya provider sendiri (bentuk data dan batas berbeda, error muat terpisah). State berubah hanya setelah server sukses (tanpa update optimistis), jadi gagal = hati tetap seperti semula. Pesan error hati karakter berupa balon position:fixed (kartu overflow-hidden) plus region aria-live. Bookmark: git grep tidak menemukan apa pun (sudah hilang). ComingSoonButton.jsx DIPERTAHANKAN karena dipakai ProfileActions.jsx (tombol "Anime list", sampai D6C).
  - Utang: Profil memuat ulang daftar karakter hanya saat dibuka (tidak ikut berubah bila hati diubah di tab lain). Balon pesan fixed tidak mengikuti scroll (hilang sendiri setelah 6 detik). Karakter tanpa tautan (halaman karakter di luar lingkup). Baris katalog karakter tidak disegarkan (utang F2A).
  - Berikutnya: D6C, D7, D8, L3, Relations. Pengingat tetap: DROP manual animes_legacy pada atau setelah 2026-12-16, setelah backup.
- **2026-12-10** — D6C-1 (backend: ?limit= pada daftar anime publik)
  - Selesai: GET /users/:username/anime menerima ?limit= (1-50, 400 "Limit must be a whole number from 1 to 50" untuk 0, 51, negatif, desimal, kosong, teks, atau diulang). Dengan limit: urutan terakhir diperbarui dulu (updated_at DESC, id DESC) dan respons menambah total (jumlah semua entri). Tanpa limit: urutan id DESC dan bentuk respons sama seperti sebelumnya. Semua item menambah updatedAt (ISO 8601). Tanpa migrasi: user_anime.updated_at sudah ada sejak migrasi 001 (ON UPDATE CURRENT_TIMESTAMP).
  - File diubah: backend/src/modules/users/{users.validator,users.routes,users.controller,users.service}.mjs, backend/src/modules/watchlist/{watchlist.service,watchlist.model}.mjs, backend/tests/profile-lists.test.mjs, API.md
  - File baru: -
  - Keputusan baru: urutan "terakhir diperbarui" hanya berlaku saat limit ada, supaya kontrak lama aman; total hanya ada saat limit ada. Query limit tidak strict (parameter asing tetap diabaikan). listAnimeByUser sekarang mengembalikan { data, total }. LIMIT ditulis langsung ke SQL setelah dipastikan bilangan bulat 1-50.
  - Utang: baris lama dari migrasi 001 punya updated_at = waktu migrasi (sama semua), jadi "terakhir diperbarui" untuk data lama jatuh ke urutan id sampai diubah pengguna. Dengan limit ada satu query COUNT tambahan. updated_at berubah hanya bila nilai kolom benar-benar berubah.
  - Berikutnya: D6C-2 (kartu "Last anime updates", halaman list publik read-only, tombol "Anime list" pengunjung; sidebar laci bisa memakai ?limit=3 yang sama, tugas FE terpisah), D7, D8, L3, Relations. Pengingat tetap: DROP manual animes_legacy pada atau setelah 2026-12-16, setelah backup.
- **2026-12-11** — D6C-2 (frontend: halaman list publik dan tombol "Anime list")
  - Selesai: halaman read-only /u/:username/list (rute publik): H1 "<nama>'s anime list", tautan "Back to profile", tab status (role="tablist", panah/Home/End, jumlah per status), urut lewat header (lg ke atas) atau select "Sort by" (di bawah lg), tabel dan kartu poster tanpa kontrol edit/hapus/catatan. State: skeleton, 429 (pesan server) dan error umum dengan Retry, 403 tanpa Retry, kosong "No anime in this list yet.". Profil privat milik orang lain: panel privat tanpa request. Tombol "Anime List" di ProfileActions kini tautan nyata (pemilik ke /myList, lainnya ke halaman publik).
  - File diubah: frontend/src/App.jsx, frontend/src/features/profile/{profileApi.js,ProfileActions.jsx}, frontend/src/features/watchlist/MyListTable.jsx (hanya `export` pada SortHeader), docs/DESIGN.md
  - File baru: frontend/src/pages/ProfileAnimeList.jsx, frontend/src/features/profile/{useProfileAnimeList.js,publicAnimeAdapter.js,PublicListTabs.jsx,PublicListTable.jsx,PublicListCard.jsx}
  - File dihapus: features/anime/ComingSoonButton.jsx
  - Keputusan baru: PublicAnime diadaptasi ke bentuk anim\_\* di lapisan data (publicAnimeAdapter) agar sortAnime, Progress, dan statusFilters dipakai ulang tanpa mengubah MyList; anim_personal_notes selalu null. Judul memakai `title` dari server apa adanya (sudah romaji), bukan getAnimeTitle (yang menerima objek). useMyListView dipakai ulang (?status, ?sort, ?dir, replace). useProfileAnimeList menerima opsi { limit } agar kartu D6C-3 memakai hook yang sama. Tanpa perubahan backend, API.md, atau library.
  - Utang: Halaman memuat seluruh entri tanpa paginasi (sesuai kontrak). Data lama migrasi 001 punya updatedAt sama (bukan bug).
  - Berikutnya: D6C-3 (kartu "Last anime updates": 5 entri lewat useProfileAnimeList(..., { limit: 5 }), tautan "View all" bila total > 5, ganti ComingSoonListCard di ProfileStats, lalu hapus ComingSoonListCard.jsx), D7, D8, L3, Relations. Sidebar laci ?limit=3 tetap tugas FE terpisah. Pengingat tetap: DROP manual animes_legacy pada atau setelah 2026-12-16, setelah backup.
- **2026-12-11** — D6C-3 (frontend: kartu "Last anime updates")
  - Selesai: kartu "Last anime updates" di profil memakai data nyata: GET /users/:username/anime?limit=5 lewat useProfileAnimeList(username, canShowFavorites, { limit: 5 }), dipanggil sekali di Profile.jsx. Item: seluruh baris tautan ke /anime/<externalId>, poster 48x72 (alt kosong, lazy, fallback "No image"), judul, label status berwarna (watchStatus), "n/total eps" ("?" bila total 0), "Score: x" bila ada, "Updated <tanggal>" (formatIsoDate). "View all" ke /u/:username/list hanya bila total > 5. State: skeleton, kosong (pemilik: pesan + "Browse anime"; pengunjung: "No anime updates yet."), error umum, 429 (pesan server), 403 tanpa Retry, 404 sebagai error umum. Profil privat milik orang lain: kartu tidak dirender dan tanpa request. ComingSoonListCard.jsx terhapus (git grep tidak menemukan pemakai lain).
  - File diubah: frontend/src/pages/Profile.jsx, frontend/src/features/profile/ProfileStats.jsx, docs/DESIGN.md
  - File baru: frontend/src/features/profile/{LastUpdatesCard.jsx,LastUpdateItem.jsx}
  - File dihapus: frontend/src/features/profile/ComingSoonListCard.jsx
  - Keputusan baru: tidak ada perubahan hook, profileApi, backend, API.md, atau library. Kartu memakai bentuk anim\_\* dari publicAnimeAdapter. Tanggal lewat formatIsoDate karena updatedAt berupa string ISO. xl:items-start dihapus dari grid statistik supaya kedua kartu sama tinggi di xl (kartu Anime stats mendapat ruang kosong di bawah).
  - Utang: Konstanta LIMIT = 5 ada di LastUpdatesCard dan Profile.jsx, jaga tetap sama. Data lama migrasi 001 punya updatedAt sama, jadi urutannya jatuh ke id sampai diubah pengguna (bukan bug). Profil memuat daftar ini hanya saat dibuka (tidak ikut berubah bila MyList diubah di tab lain).
  - Berikutnya: D7 (Login dan Register), D8 (poles), L3 (pesan 500 generik), Relations di Detail. Sidebar laci ?limit=3 tetap tugas FE terpisah. Pengingat tetap: DROP manual animes_legacy pada atau setelah 2026-12-16, setelah backup.
- **2026-12-11** — D7 (frontend: tampilan Login dan Register)
  - Selesai: halaman /login dan /register memakai AuthCard (Card, token warna, max-w-sm, ponsel dulu), H1 "Log in" / "Create account", tautan silang. Form noValidate dengan validasi klien sesuai API.md (nama: regex dan 3-50; email: format, maks 100; password baru: 8-72, huruf dan angka; login: email valid dan password terisi). Kolom "Confirm password" hanya di klien (tidak dikirim). Tombol lihat/sembunyikan password di semua kolom password (aria-label, aria-pressed). Teks bantu aturan nama dan password terhubung lewat aria-describedby. Error per kolom (aria-invalid), fokus ke kolom pertama yang salah, error server di region role="alert", tombol "Logging in..." / "Creating account...", atribut autocomplete (email, new-password, current-password; username). Perilaku lama dipertahankan: login ke state.from (path internal) atau "/", register ke /login tanpa auto-login, pengguna yang sudah login tidak dialihkan.
  - File diubah: frontend/src/components/features/auth/{LoginForm,RegisterForm}.jsx, frontend/src/components/common/icons.jsx (Eye, EyeOff), docs/DESIGN.md
  - File baru: frontend/src/components/features/auth/{AuthCard.jsx,PasswordInput.jsx,authValidation.js}
  - File dihapus: -
  - Keputusan baru: pesan server (400/409/429) tampil apa adanya di region role="alert"; pesan duplikat register tidak dipetakan ke kolom karena frontend tidak boleh membandingkan teks pesan. Login tidak menambah aturan panjang password (tidak terdokumentasi). Ruang untuk pemisah dan tombol "Continue with Google" disiapkan sebagai anak AuthCard di bawah form, belum dirender. Tanpa perubahan backend, API.md, migrasi, atau library.
  - Utang: Aturan regex nama, maks email 100, dan batas 72 password diduplikasi di authValidation.js dan validator server, jaga tetap sama. Halaman auth tidak punya Header/Footer (tanpa MainLayout) dan tidak mengalihkan pengguna yang sudah login. Posisi tombol mata di PasswordInput memakai offset tetap (top-[1.75rem]) yang bergantung tinggi label; tinjau di D8.
  - Berikutnya: D8 (poles), L3 (pesan 500 generik), Relations di Detail, laci navigasi (?limit=3, tugas FE terpisah). Pengingat tetap: DROP manual animes_legacy pada atau setelah 2026-12-16, setelah backup.
- **2026-12-12** — D8A (keadaan halaman konsisten)
  - Selesai: komponen state bersama LoadingState, EmptyState, ErrorState, dan PosterRowSkeleton di components/common/StateBlocks.jsx. ErrorState satu API untuk semua varian (403 tanpa Retry, 429 pesan server + Retry, jaringan dan error umum + Retry, varian inline dan card, prop message untuk error berupa string). Satu pemeta toLoadError di profileErrors.js dipakai empat hook profil. Pemakai dipindah: kartu favorit anime, favorit karakter, Last updates, state list publik (loading dan error), Characters di Detail dan halaman All characters (loading, error, kosong), AnimeDetailSkeleton. Pola aksesibilitas seragam: loading role="status" aria-busy + sr-only "Loading…", error role="alert", kosong tanpa role, Retry memakai Button "Retry".
  - File diubah: frontend/src/features/profile/{profileErrors.js,useProfile.js,useProfileFavorites.js,useProfileCharacterFavorites.js,useProfileAnimeList.js,ProfileFavorites.jsx,FavoriteCharactersCard.jsx,LastUpdatesCard.jsx,ProfileStatus.jsx}, frontend/src/pages/ProfileAnimeList.jsx, frontend/src/features/anime/{AnimeCharacters.jsx,AllCharactersSection.jsx,AnimeDetailSkeleton.jsx}, frontend/src/components/common/ErrorApiPage.jsx (hanya role="alert"), docs/DESIGN.md
  - File baru: frontend/src/components/common/StateBlocks.jsx, frontend/src/features/anime/CharactersSkeleton.jsx
  - File dihapus: tidak ada file. Komponen dihapus: FavoriteError, CharactersSkeleton dan CharactersError (kartu favorit), UpdatesError, ListError, dua CharactersSkeleton lokal di fitur anime, ProfileEditSkeleton (tidak punya pemakai), toProfileError, toFavoritesError (dua), toListError.
  - Keputusan baru: state level kartu dan daftar memakai StateBlocks; halaman penuh (ProfileError, ErrorApiPage, ProfilePrivatePanel, kosong list publik berbentuk Card) tetap terpisah karena desainnya berbeda. Characters memakai gaya profil (teks muted, Retry primary). Error Characters tetap berupa string dari useAnimeCharacters (hook tidak diubah) dan masuk lewat prop message. Tanpa perubahan backend, API.md, atau library.
  - Berikutnya: D8B, D8C, L3 (pesan 500 generik), Relations di Detail, laci navigasi (?limit=3). Pengingat tetap: DROP manual animes_legacy pada atau setelah 2026-12-16, setelah backup.
- **2026-12-14** — D8B (poles interaksi)
  - Selesai: butir 1 sampai 6 selesai penuh, tidak ada yang ditunda. (1) Modal edit menghitung dirty secara numerik terhadap snapshot awal (episode, skor, status, tier, rewatches, catatan) dan membuka ConfirmDialog "Discard changes?" saat ditutup lewat X, Escape, klik latar, atau Cancel; dialog tidak muncul setelah Save, Delete, atau perubahan hati favorit. (2) window.alert pada +1 episode diganti pesan inline role="alert" di AnimeCard (hilang setelah sekitar 6 detik atau pada aksi berikutnya); git grep tidak menemukan alert, confirm, atau prompt lain. (3) ErrorApiPage memakai token text-danger dan text-muted. (4) FeaturedSlide memakai WatchlistProvider (findByExternalId) dan menampilkan "In your list: <status>" sebagai ganti dua tombol tambah. (5) Aksi poster tabel MyList selalu terlihat di perangkat tanpa hover (scrim dihilangkan); mouse tetap hover atau fokus. (6) Balon error hati karakter ditutup saat scroll dan resize; aria-live tidak berubah.
  - File diubah: frontend/src/components/common/Modal.jsx, frontend/src/components/common/ErrorApiPage.jsx, frontend/src/components/features/anime/{EditAnimeModal,AnimeList,AnimeCard}.jsx, frontend/src/features/anime/{FeaturedSlide,CharacterFavoriteButton}.jsx, frontend/src/features/watchlist/MyListTable.jsx, docs/DESIGN.md
  - File baru: -
  - File dihapus: -
  - Keputusan baru: Modal memakai tumpukan modal tingkat modul (openModals); hanya modal teratas yang menangani Escape dan Tab, dan kunci gulir body dilepas saat modal terakhir tertutup. Tidak ada prop baru di Modal atau ConfirmDialog. Menutup modal edit saat Save atau Delete berjalan diabaikan. Pesan +1 episode memakai <p role="alert" text-danger> seperti startError, bukan ErrorState (teks ErrorState berwarna muted). Pengganti alert tanpa toast global. Slide carousel menampilkan penanda status saja, tanpa tombol edit. Tanpa perubahan backend, API.md, atau library.
  - Utang: Tombol aksi poster di tabel MyList berukuran 32px (size sm) di layar sentuh lebar 1024px ke atas; kartu di bawah lg sudah 44px. Kegagalan +1 episode hanya tampil di kartu Currently Watching. Balon hati karakter ditutup oleh scroll apa pun, termasuk scroll yang tidak terkait. Frontend belum punya test runner (semua diuji manual).
  - Berikutnya: D8C, L3 (pesan 500 generik), Relations di Detail, laci navigasi (?limit=3, tugas FE terpisah), Phase 3. DROP manual animes_legacy pada atau setelah 2026-12-16, setelah backup, di luar runner migrasi.
