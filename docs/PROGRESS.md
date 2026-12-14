# PROGRESS.md — AniSphere (ringkas)

> Baca di awal setiap chat. Berisi kondisi sekarang, keputusan, rencana, dan pengingat penting.
> Struktur kode, database, utang teknis lengkap, dan riwayat penuh ada di `docs/PROGRESS-DETAIL.md` (repo saja; lampirkan ke chat hanya bila tugasnya membutuhkan).
> Dokumen lain: `API.md` (kontrak API), `DESIGN.md` (desain), PRD (target). Ringkas ini diperbarui 2026-12-14.

## 1. Posisi Saat Ini

- **Phase aktif:** Phase 2 selesai. Fase desain: D0 sampai D5D selesai. L1 selesai (kerangka). F1A dan F1B selesai, D6A, D6B-1, D6B-2, D6B-3, D4B-1, D4B-2, D4B-3, F2A, F2B, D6C-1, D6C-2, D6C-3, D7, D8A, D8B.
- **Sedang dikerjakan:** -
- **Berikutnya:** D8C, L3, Phase 3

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

## 4. Rencana Berikutnya

Selesai: Phase 0 (keamanan, migrasi, test runner, cookie + CSRF, rate limiter), refactor modules/, Phase 2 (profil dan follow), desain D0 sampai D4, T1 (judul romaji), L1 dan L2 (terjemahan), W1 (Total Rewatches), D5A (modal edit baru), D5B (MyList: tabel gabungan), D5C, D5D, F1A, F1B, D6A, D6B-1, D6B-2, D6B-3, D4B-1, batas displayName 20, D4B-2, D4B-3, F2A, F2B, D6C-1, D6C-2, D6C-3, D7, D8A, D8B.

Urutan yang tersisa:

1. D8C-1: halaman auth (tautan ke Home, alihkan pengguna yang sudah login, offset tombol mata), pola aria tombol toggle (label tetap + aria-pressed: FavoriteButton, CharacterFavoriteButton, tombol mata, dll.), target sentuh 44px untuk aksi poster tabel MyList, pratinjau /design diperbarui, audit kontras dan fokus.
2. D8C-2: duplikasi tabel/kartu list publik vs MyList, ProfileError ke ErrorState, skeleton halaman edit profil berbentuk form, kosong list publik ke EmptyState, tinggi skeleton Characters.
3. L3: pesan 500 generik di produksi.
4. Phase 3: posts, comments, likes, upload gambar, avatar dan banner.
5. Relations di Detail (tugas kecil, belum dijadwalkan).
6. Laci navigasi: sidebar kiri di header lokasinya di bagian bawah list menu yang ada, tampilkan 3 anime terakhir diperbarui lewat ?limit=3 (tugas FE terpisah, belum dijadwalkan).
7. Email transaksional: verifikasi email lalu welcome email (modul integrations/mail, penyedia email, domain dengan SPF/DKIM/DMARC; belum dijadwalkan).
8. Login dengan Google ("Continue with Google"): migrasi identitas, password boleh kosong untuk akun Google, pilih username, penautan akun hanya bila email terverifikasi (belum dijadwalkan; setelah email).

## 5. Pengingat dan Utang Penting

- DROP manual `animes_legacy` pada atau setelah 2026-12-16, setelah backup, di luar runner migrasi. Lalu hapus tests/base-legacy-animes.sql, rapikan project_akhir_blk.sql dan migrasi 001/002, dan catat di sini.
- Dua perangkat (Windows dan Linux): setelah `git pull` jalankan `pnpm install` bila perlu dan `pnpm migrate` (backup dulu). Migrasi terbaru: 009. `.env`, `.env.test`, dan isi database per perangkat; wajib ada CORS_ORIGINS, COOKIE_SECURE, COOKIE_SAMESITE.
- Skrip sekali pakai `pnpm catalog:refresh` (T1): jalankan `--dry-run` lalu sungguhan di tiap perangkat (backup dulu). Setelah itu skrip, fungsi refreshCatalog dan getAnimeBatches, serta tesnya boleh dihapus.
- Sebelum produksi: COOKIE_SECURE=true, HTTPS, CORS_ORIGINS produksi, frontend dan backend satu domain induk, NODE_ENV=production, TRUST_PROXY sesuai jumlah proxy, pembatas laju di memori (Redis bila multi-instance), dan L3 (500 generik); bila memasang CSP, izinkan frame-src https://www.youtube-nocookie.com https://www.dailymotion.com dan img-src untuk host thumbnail trailer (i.ytimg.com).
- Detail: sidebar, Characters (10 item), dan Trailer sudah berdata (D4B-1); Relations masih placeholder.
- Frontend belum punya test runner (UI diuji manual). Pratinjau /design belum memuat komponen baru D5A dan FavoriteButton.
- Daftar lengkap utang teknis dan riwayat: `docs/PROGRESS-DETAIL.md`.
- Daftar watchlist di-cache selama sesi (perubahan dari perangkat lain baru terlihat setelah muat ulang).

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
- Refactor: pensiun tabel animes (animes_legacy), modules/ (16A sampai 16D). Phase 2: profil dan follow (2A sampai 2D).
- Desain: DESIGN.md (D0), fondasi (D1), kerangka (D2), Home (D3A sampai D3D), Detail (D4, D4b, D4c).
- Terjemahan: T1 (judul romaji), L1 (frontend), L2 (pesan server).
- Watchlist: W1 (Total Rewatches, migrasi 006).
- Desain lanjutan: D5A (modal edit baru), D5B (MyList: tabel gabungan, filter, urut, kartu), D5C (Currently Watching diperkaya), D5D (WatchlistProvider, "In your list" di Detail, hati placeholder), D6B-1 (Profil: kerangka, aksen, status, terjemahan, picker aksen), D6B-2 (Profil: statistik dan distribusi skor), D6B-3 (Profil: favorit anime, Characters placeholder), D4B-1 (Detail: sidebar, Characters, Trailer), D4B-2 (halaman All characters), D4B-3 (modal trailer di Detail), D6C-2 (halaman list publik read-only dan tombol Anime list), D6C-3 (frontend: kartu "Last anime updates"), D7 (frontend: tampilan Login dan Register).
- Favorit dan profil, backend: F1A (favorit anime, migrasi 007), D6A (aksen profil migrasi 008, favorit dan list publik), F2A (karakter favorit, migrasi 009), D6C-1 (?limit= di daftar anime publik), batas displayName 20 (di service, bukan Zod). Frontend: F1B (hati berfungsi), F2B (karakter favorit di Detail dan profil).

- **2026-12-12** — D8A (keadaan halaman konsisten)
  - Selesai: komponen state bersama LoadingState, EmptyState, ErrorState, dan PosterRowSkeleton di components/common/StateBlocks.jsx. ErrorState satu API untuk semua varian (403 tanpa Retry, 429 pesan server + Retry, jaringan dan error umum + Retry, varian inline dan card, prop message untuk error berupa string). Satu pemeta toLoadError di profileErrors.js dipakai empat hook profil. Pemakai dipindah: kartu favorit anime, favorit karakter, Last updates, state list publik (loading dan error), Characters di Detail dan halaman All characters (loading, error, kosong), AnimeDetailSkeleton. Pola aksesibilitas seragam: loading role="status" aria-busy + sr-only "Loading…", error role="alert", kosong tanpa role, Retry memakai Button "Retry".
  - File diubah: frontend/src/features/profile/{profileErrors.js,useProfile.js,useProfileFavorites.js,useProfileCharacterFavorites.js,useProfileAnimeList.js,ProfileFavorites.jsx,FavoriteCharactersCard.jsx,LastUpdatesCard.jsx,ProfileStatus.jsx}, frontend/src/pages/ProfileAnimeList.jsx, frontend/src/features/anime/{AnimeCharacters.jsx,AllCharactersSection.jsx,AnimeDetailSkeleton.jsx}, frontend/src/components/common/ErrorApiPage.jsx (hanya role="alert"), docs/DESIGN.md
  - File baru: frontend/src/components/common/StateBlocks.jsx, frontend/src/features/anime/CharactersSkeleton.jsx
  - File dihapus: tidak ada file. Komponen dihapus: FavoriteError, CharactersSkeleton dan CharactersError (kartu favorit), UpdatesError, ListError, dua CharactersSkeleton lokal di fitur anime, ProfileEditSkeleton (tidak punya pemakai), toProfileError, toFavoritesError (dua), toListError.
  - Keputusan baru: state level kartu dan daftar memakai StateBlocks; halaman penuh (ProfileError, ErrorApiPage, ProfilePrivatePanel, kosong list publik berbentuk Card) tetap terpisah karena desainnya berbeda. Characters memakai gaya profil (teks muted, Retry primary). Error Characters tetap berupa string dari useAnimeCharacters (hook tidak diubah) dan masuk lewat prop message. Tanpa perubahan backend, API.md, atau library.
  - Utang: ProfileError (ProfileStatus) belum memakai ErrorState (memakai H1 dan Card). ErrorApiPage masih memakai warna mentah (text-red-600, text-[#666]) dan dipakai Home, jadi dirapikan di D8B. Halaman edit profil memakai ProfileSkeleton, bukan skeleton bentuk formulir. Kondisi kosong list publik masih Card tersendiri. Skeleton Characters berukuran tetap h-20 (tinggi kartu asli bisa lebih besar). PublicListTable dan PublicListCard masih menduplikasi sebagian MyList.
  - Berikutnya: D8B, D8C, L3 (pesan 500 generik), Relations di Detail, laci navigasi (?limit=3). Pengingat tetap: DROP manual animes_legacy pada atau setelah 2026-12-16, setelah backup.
- **2026-12-14** — D8B (poles interaksi)
  - Selesai: butir 1 sampai 6 selesai penuh, tidak ada yang ditunda. (1) Modal edit menghitung dirty secara numerik terhadap snapshot awal (episode, skor, status, tier, rewatches, catatan) dan membuka ConfirmDialog "Discard changes?" saat ditutup lewat X, Escape, klik latar, atau Cancel; dialog tidak muncul setelah Save, Delete, atau perubahan hati favorit. (2) window.alert pada +1 episode diganti pesan inline role="alert" di AnimeCard (hilang setelah sekitar 6 detik atau pada aksi berikutnya); git grep tidak menemukan alert, confirm, atau prompt lain. (3) ErrorApiPage memakai token text-danger dan text-muted. (4) FeaturedSlide memakai WatchlistProvider (findByExternalId) dan menampilkan "In your list: <status>" sebagai ganti dua tombol tambah. (5) Aksi poster tabel MyList selalu terlihat di perangkat tanpa hover (scrim dihilangkan); mouse tetap hover atau fokus. (6) Balon error hati karakter ditutup saat scroll dan resize; aria-live tidak berubah.
  - File diubah: frontend/src/components/common/Modal.jsx, frontend/src/components/common/ErrorApiPage.jsx, frontend/src/components/features/anime/{EditAnimeModal,AnimeList,AnimeCard}.jsx, frontend/src/features/anime/{FeaturedSlide,CharacterFavoriteButton}.jsx, frontend/src/features/watchlist/MyListTable.jsx, docs/DESIGN.md
  - File baru: -
  - File dihapus: -
  - Keputusan baru: Modal memakai tumpukan modal tingkat modul (openModals); hanya modal teratas yang menangani Escape dan Tab, dan kunci gulir body dilepas saat modal terakhir tertutup. Tidak ada prop baru di Modal atau ConfirmDialog. Menutup modal edit saat Save atau Delete berjalan diabaikan. Pesan +1 episode memakai <p role="alert" text-danger> seperti startError, bukan ErrorState (teks ErrorState berwarna muted). Pengganti alert tanpa toast global. Slide carousel menampilkan penanda status saja, tanpa tombol edit. Tanpa perubahan backend, API.md, atau library.
  - Utang: Tombol aksi poster di tabel MyList berukuran 32px (size sm) di layar sentuh lebar 1024px ke atas; kartu di bawah lg sudah 44px. Kegagalan +1 episode hanya tampil di kartu Currently Watching. Balon hati karakter ditutup oleh scroll apa pun, termasuk scroll yang tidak terkait. Frontend belum punya test runner (semua diuji manual).
  - Berikutnya: D8C, L3 (pesan 500 generik), Relations di Detail, laci navigasi (?limit=3, tugas FE terpisah), Phase 3. DROP manual animes_legacy pada atau setelah 2026-12-16, setelah backup, di luar runner migrasi.
- **2026-12-14** — D8C-1 (auth, aria toggle, target sentuh, pratinjau, audit)
  - Selesai: butir 1, 2, 3, 4, 5, 7, 8 selesai penuh. (1) GuestRoute mengalihkan pengguna yang sudah login dari /login dan /register ke "/" (replace); keputusan diambil sekali saat status auth selesai dimuat, jadi login di halaman itu tetap ke state.from. (2) AuthCard punya tautan "Back to home". (3) Tombol mata diposisikan di pembungkus relative yang hanya membungkus input (Input menerima endAdornment). (4) Aturan toggle: nama tetap + aria-pressed, atau nama berganti tanpa aria-pressed. FavoriteButton, CharacterFavoriteButton, dan tombol mata memakai nama tetap; FollowButton tanpa aria-pressed. (5) Aksi poster tabel MyList 44x44 di perangkat tanpa hover. (7) Keempat outline-none punya pengganti fokus atau bukan kontrol interaktif; dua pelanggaran kontras kecil diperbaiki. (8) DESIGN.md diperbarui. Butir 6 sebagian: StateBlocks, ConfirmDialog, AuthCard, dan PasswordInput masuk pratinjau /design; FavoriteButton dan modal edit ditunda ke D8C-1b.
  - File diubah: frontend/src/App.jsx, frontend/src/components/common/{Input,Button}.jsx, frontend/src/components/features/auth/{AuthCard,PasswordInput}.jsx, frontend/src/components/features/anime/EditAnimeModal.jsx, frontend/src/features/favorites/FavoriteButton.jsx, frontend/src/features/anime/{AnimeHero,CharacterFavoriteButton}.jsx, frontend/src/features/profile/FollowButton.jsx, frontend/src/features/watchlist/{MyListParts,MyListTable}.jsx, frontend/src/pages/{DesignPreview,NotFound}.jsx, docs/DESIGN.md
  - File baru: frontend/src/components/common/GuestRoute.jsx
  - File dihapus: -
  - Keputusan baru: GuestRoute memutuskan sekali (state wasAuthenticated) dan tidak bereaksi pada perubahan auth berikutnya, karena login() dan navigate(from) berjalan bersamaan dan urutan render tidak dijamin. Pengunjung dengan cookie csrf sisa melihat layar kosong singkat sampai cek sesi selesai. FavoriteButton menerima prop name. Input menerima endAdornment. AuthCard menerima fullScreen (false hanya di /design). IconAction punya ukuran "poster" (32px, 44px di perangkat tanpa hover). Poster tabel MyList melebar ke 64px di perangkat tanpa hover. NotFound memakai text-muted; kotak error modal edit memakai bg-subtle; hover tombol danger memakai bg-danger/5. Tanpa perubahan backend, API.md, atau library.
  - Utang: Pratinjau /design belum memuat FavoriteButton dan EditAnimeModal (butuh konteks palsu: FavoritesContext.js dan useFavorites.js belum diperiksa). Cincin fokus accent pada kontrol di header modal edit berlatar foto dapat di bawah 3:1 pada poster terang. IconAction memakai outline putih; pada perangkat sentuh tanpa scrim kontrasnya bergantung pada poster. FeaturedSlide (text-white/85 di atas scrim), Select, Textarea, Badge, Header, dan NavDrawer belum diaudit kontrasnya karena berkasnya belum diperiksa. Baris tabel MyList di perangkat sentuh lebar 1024px ke atas lebih tinggi (poster 96px). Halaman NotFound belum diaudit selain baris 8.
  - Berikutnya: D8C-1b (pratinjau FavoriteButton dan EditAnimeModal), D8C-2, L3 (pesan 500 generik), Relations di Detail, laci navigasi (?limit=3, tugas FE terpisah), Phase 3. DROP manual animes_legacy pada atau setelah 2026-12-16, setelah backup, di luar runner migrasi.
