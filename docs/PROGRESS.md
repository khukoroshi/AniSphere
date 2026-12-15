# PROGRESS.md — AniSphere (ringkas)

> Baca di awal setiap chat. Berisi kondisi sekarang, keputusan, rencana, dan pengingat penting.
> Struktur kode, database, utang teknis lengkap, dan riwayat penuh ada di `docs/PROGRESS-DETAIL.md` (repo saja; lampirkan ke chat hanya bila tugasnya membutuhkan).
> Dokumen lain: `API.md` (kontrak API), `DESIGN.md` (desain), PRD (target). Ringkas ini diperbarui 2026-12-15.

## 1. Posisi Saat Ini

- **Phase aktif:** Phase 2 selesai. Fase desain: D0 sampai D5D selesai. L1 selesai (kerangka). F1A dan F1B selesai, D6A, D6B-1, D6B-2, D6B-3, D4B-1, D4B-2, D4B-3, F2A, F2B, D6C-1, D6C-2, D6C-3, D7, D8A, D8B, D8C-1, D8C-1b, D8C-2.
- **Sedang dikerjakan:** -
- **Berikutnya:** DB1, L3, Phase 3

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

Selesai: Phase 0 (keamanan, migrasi, test runner, cookie + CSRF, rate limiter), refactor modules/, Phase 2 (profil dan follow), desain D0 sampai D4, T1 (judul romaji), L1 dan L2 (terjemahan), W1 (Total Rewatches), D5A (modal edit baru), D5B (MyList: tabel gabungan), D5C, D5D, F1A, F1B, D6A, D6B-1, D6B-2, D6B-3, D4B-1, batas displayName 20, D4B-2, D4B-3, F2A, F2B, D6C-1, D6C-2, D6C-3, D7, D8A, D8B, D8C-1, D8C-1b, D8C-2.

Urutan yang tersisa:

1. DB1: pensiun animes_legacy. DROP manual di kedua perangkat (setelah backup) pada atau setelah 2026-12-16, lalu rapikan kode (tests/base-legacy-animes.sql, project_akhir_blk.sql, migrasi 001/002/004).
2. L3: pesan 500 generik di produksi.
3. Phase 3: posts, comments, likes, upload gambar, avatar dan banner.
4. Relations di Detail (tugas kecil, belum dijadwalkan).
5. Laci navigasi: sidebar kiri di header lokasinya di bagian bawah list menu yang ada, tampilkan 3 anime terakhir diperbarui lewat ?limit=3 (tugas FE terpisah, belum dijadwalkan).
6. Email transaksional: verifikasi email lalu welcome email (modul integrations/mail, penyedia email, domain dengan SPF/DKIM/DMARC; belum dijadwalkan).
7. Login dengan Google ("Continue with Google"): migrasi identitas, password boleh kosong untuk akun Google, pilih username, penautan akun hanya bila email terverifikasi (belum dijadwalkan; setelah email).

## 5. Pengingat dan Utang Penting

- DROP manual `animes_legacy` pada atau setelah 2026-12-16, setelah backup, di luar runner migrasi. Lalu hapus tests/base-legacy-animes.sql, rapikan project_akhir_blk.sql dan migrasi 001/002, dan catat di sini.
- Dua perangkat (Windows dan Linux): setelah `git pull` jalankan `pnpm install` bila perlu dan `pnpm migrate` (backup dulu). Migrasi terbaru: 009. `.env`, `.env.test`, dan isi database per perangkat; wajib ada CORS_ORIGINS, COOKIE_SECURE, COOKIE_SAMESITE.
- Skrip sekali pakai `pnpm catalog:refresh` (T1): jalankan `--dry-run` lalu sungguhan di tiap perangkat (backup dulu). Setelah itu skrip, fungsi refreshCatalog dan getAnimeBatches, serta tesnya boleh dihapus.
- Sebelum produksi: COOKIE_SECURE=true, HTTPS, CORS_ORIGINS produksi, frontend dan backend satu domain induk, NODE_ENV=production, TRUST_PROXY sesuai jumlah proxy, pembatas laju di memori (Redis bila multi-instance), dan L3 (500 generik); bila memasang CSP, izinkan frame-src https://www.youtube-nocookie.com https://www.dailymotion.com dan img-src untuk host thumbnail trailer (i.ytimg.com).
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
- Refactor: pensiun tabel animes (animes_legacy), modules/ (16A sampai 16D). Phase 2: profil dan follow (2A sampai 2D).
- Desain: DESIGN.md (D0), fondasi (D1), kerangka (D2), Home (D3A sampai D3D), Detail (D4, D4b, D4c).
- Terjemahan: T1 (judul romaji), L1 (frontend), L2 (pesan server).
- Watchlist: W1 (Total Rewatches, migrasi 006).
- Desain lanjutan: D5A (modal edit baru), D5B (MyList: tabel gabungan, filter, urut, kartu), D5C (Currently Watching diperkaya), D5D (WatchlistProvider, "In your list" di Detail, hati placeholder), D6B-1 (Profil: kerangka, aksen, status, terjemahan, picker aksen), D6B-2 (Profil: statistik dan distribusi skor), D6B-3 (Profil: favorit anime, Characters placeholder), D4B-1 (Detail: sidebar, Characters, Trailer), D4B-2 (halaman All characters), D4B-3 (modal trailer di Detail), D6C-2 (halaman list publik read-only dan tombol Anime list), D6C-3 (frontend: kartu "Last anime updates"), D7 (frontend: tampilan Login dan Register), D8A (keadaan halaman konsisten), D8B (poles interaksi).
- Favorit dan profil, backend: F1A (favorit anime, migrasi 007), D6A (aksen profil migrasi 008, favorit dan list publik), F2A (karakter favorit, migrasi 009), D6C-1 (?limit= di daftar anime publik), batas displayName 20 (di service, bukan Zod). Frontend: F1B (hati berfungsi), F2B (karakter favorit di Detail dan profil).

- **2026-12-14** — D8C-1 (auth, aria toggle, target sentuh, pratinjau, audit)
  - Selesai: butir 1, 2, 3, 4, 5, 7, 8 selesai penuh. (1) GuestRoute mengalihkan pengguna yang sudah login dari /login dan /register ke "/" (replace); keputusan diambil sekali saat status auth selesai dimuat, jadi login di halaman itu tetap ke state.from. (2) AuthCard punya tautan "Back to home". (3) Tombol mata diposisikan di pembungkus relative yang hanya membungkus input (Input menerima endAdornment). (4) Aturan toggle: nama tetap + aria-pressed, atau nama berganti tanpa aria-pressed. FavoriteButton, CharacterFavoriteButton, dan tombol mata memakai nama tetap; FollowButton tanpa aria-pressed. (5) Aksi poster tabel MyList 44x44 di perangkat tanpa hover. (7) Keempat outline-none punya pengganti fokus atau bukan kontrol interaktif; dua pelanggaran kontras kecil diperbaiki. (8) DESIGN.md diperbarui. Butir 6 sebagian: StateBlocks, ConfirmDialog, AuthCard, dan PasswordInput masuk pratinjau /design; FavoriteButton dan modal edit ditunda ke D8C-1b.
  - File diubah: frontend/src/App.jsx, frontend/src/components/common/{Input,Button}.jsx, frontend/src/components/features/auth/{AuthCard,PasswordInput}.jsx, frontend/src/components/features/anime/EditAnimeModal.jsx, frontend/src/features/favorites/FavoriteButton.jsx, frontend/src/features/anime/{AnimeHero,CharacterFavoriteButton}.jsx, frontend/src/features/profile/FollowButton.jsx, frontend/src/features/watchlist/{MyListParts,MyListTable}.jsx, frontend/src/pages/{DesignPreview,NotFound}.jsx, docs/DESIGN.md
  - File baru: frontend/src/components/common/GuestRoute.jsx
  - File dihapus: -
  - Keputusan baru: GuestRoute memutuskan sekali (state wasAuthenticated) dan tidak bereaksi pada perubahan auth berikutnya, karena login() dan navigate(from) berjalan bersamaan dan urutan render tidak dijamin. Pengunjung dengan cookie csrf sisa melihat layar kosong singkat sampai cek sesi selesai. FavoriteButton menerima prop name. Input menerima endAdornment. AuthCard menerima fullScreen (false hanya di /design). IconAction punya ukuran "poster" (32px, 44px di perangkat tanpa hover). Poster tabel MyList melebar ke 64px di perangkat tanpa hover. NotFound memakai text-muted; kotak error modal edit memakai bg-subtle; hover tombol danger memakai bg-danger/5. Tanpa perubahan backend, API.md, atau library.
  - Utang: Pratinjau /design belum memuat FavoriteButton dan EditAnimeModal (butuh konteks palsu: FavoritesContext.js dan useFavorites.js belum diperiksa). Cincin fokus accent pada kontrol di header modal edit berlatar foto dapat di bawah 3:1 pada poster terang. IconAction memakai outline putih; pada perangkat sentuh tanpa scrim kontrasnya bergantung pada poster. FeaturedSlide (text-white/85 di atas scrim), Select, Textarea, Badge, Header, dan NavDrawer belum diaudit kontrasnya karena berkasnya belum diperiksa. Baris tabel MyList di perangkat sentuh lebar 1024px ke atas lebih tinggi (poster 96px). Halaman NotFound belum diaudit selain baris 8.
  - Berikutnya: D8C-1b (pratinjau FavoriteButton dan EditAnimeModal), D8C-2, L3 (pesan 500 generik), Relations di Detail, laci navigasi (?limit=3, tugas FE terpisah), Phase 3. DROP manual animes_legacy pada atau setelah 2026-12-16, setelah backup, di luar runner migrasi.
- **2026-12-14** — D8C-1b (pratinjau, audit kontras, cincin fokus di atas foto)
  - Selesai: butir 1 sampai 5 selesai penuh. (1) Pratinjau FavoriteButton di /design: bentuk button (bukan favorit, favorit, pending) dan icon (tanpa foto, di foto terang, di foto gelap), dengan FavoritesContext dan AuthContext palsu lokal dan pilihan kegagalan 409/429/jaringan. (2) Pratinjau EditAnimeModal: tiga tombol (poster terang, poster gelap, tanpa poster) dengan data contoh, onSave dan onDelete palsu. (3) Audit kontras FeaturedSlide, Select, Textarea, Badge, Header, NavDrawer, NotFound di tema terang dan gelap; pelanggaran diperbaiki: teks FeaturedSlide text-white/85 menjadi text-white dan scrim via-black/60, hover Log out di Header dan NavDrawer hover:bg-danger/5, tautan NotFound text-accent. (4) Utilitas focus-ring-on-image (cincin gelap + putih) dipasang di IconAction, tombol Save dan Close di header modal edit, FavoriteButton onImage, serta tombol Details dan tambah di FeaturedSlide. (5) DESIGN.md dirapikan (kutip pembungkus, butir hover MyList, butir hati karakter, butir auth, baris tabel D8C-1 dan D8C-1b, bagian 4 dan 7).
  - File diubah: frontend/src/assets/styles/index.css, frontend/src/pages/{DesignPreview,NotFound}.jsx, frontend/src/components/common/{Header,NavDrawer}.jsx, frontend/src/components/features/anime/EditAnimeModal.jsx, frontend/src/features/favorites/FavoriteButton.jsx, frontend/src/features/anime/FeaturedSlide.jsx, frontend/src/features/watchlist/MyListParts.jsx, docs/DESIGN.md
  - File baru: frontend/src/pages/DesignPreviewFakes.jsx
  - File dihapus: -
  - Keputusan baru: pratinjau memakai provider palsu lokal di DesignPreviewFakes.jsx; provider produksi dan komponen produksi tidak diubah demi pratinjau. Kontrol interaktif di atas foto memakai focus-ring-on-image, bukan cincin accent. Utilitas memakai !important karena Button membawa kelas outline accent sendiri. Kontras IconAction tidak bergantung pada poster karena tombol punya latar bg-black/75. Tanpa perubahan backend, API.md, atau library.
  - Utang: AuthContext palsu hanya memuat field yang dibaca FavoriteButton (user, isAuthenticated, loading, login, logout). Mode gagal pratinjau berlaku terus sampai dikembalikan ke "Berhasil". Kontras dihitung dari token dan kelas, belum diukur di browser pada poster nyata. focus-ring-on-image memakai warna mentah (pengecualian foto).
  - Berikutnya: D8C-2, tugas DROP manual animes_legacy pada atau setelah 2026-12-16 (setelah backup, di luar runner migrasi), L3 (pesan 500 generik), Relations di Detail, laci navigasi (?limit=3, tugas FE terpisah), Phase 3.
- **2026-12-15** — D8C-2 (dedupe list, state sisa, audit kontras)
  - Selesai: butir 1 sampai 7 selesai penuh, tidak ada yang ditunda. (1) Kosong list publik memakai EmptyState di dalam Card. (2) Skeleton Characters berbentuk kartu CharacterCard (potret, dua baris teks, satu baris pengisi suara, min-h-20), jumlah placeholder sama. (3) ProfileEditSkeleton berbentuk formulir dipakai halaman edit profil; ProfileSkeleton tetap untuk halaman profil. (4) ProfileError tetap Card + H1, isi pesan memakai ErrorState; 404 dan 400 memakai prop message dan tautan Home; 429 kini punya Retry. (5) Audit kontras NumberStepper dan Pagination: tidak ada pelanggaran (tepi border-strong 3,3 sampai 3,6; teks dan ikon di atas 4,5; fokus accent di atas 4,8; disabled dikecualikan). (6) Dedupe: ListShared.jsx dipakai MyList dan list publik. (7) DESIGN.md diperbarui.
  - File diubah: frontend/src/pages/{ProfileAnimeList,ProfileEdit}.jsx, frontend/src/features/profile/{ProfileStatus,PublicListTable,PublicListCard}.jsx, frontend/src/features/anime/CharactersSkeleton.jsx, frontend/src/features/watchlist/{MyListTable,MyListCardRow}.jsx, docs/DESIGN.md
  - File baru: frontend/src/features/watchlist/ListShared.jsx
  - File dihapus: tidak ada. Kode duplikat dihapus dari MyListTable.jsx (SortHeader dan pembungkus tabel, dipindah ke ListShared.jsx), PublicListTable.jsx, MyListCardRow.jsx, dan PublicListCard.jsx (sel, badge, dan footer yang sama).
  - Keputusan baru: ListShared.jsx memuat SortHeader, ListTable, StatusIndexCell, TitleCell, StatCells, CardBadges, CardFooter. Sel poster tabel, tautan poster kartu, h3 judul kartu, aksi, dan catatan tetap terpisah karena berbeda. ProfileError dipertahankan sebagai halaman Card dengan H1; 404 tetap "User not found". Kosong list publik tetap di dalam Card (ukuran teks 14px). Tanpa perubahan backend, API.md, atau library.
  - Utang: Tinggi ProfileEditSkeleton adalah perkiraan (Input, Textarea, ProfileAccentPicker tidak diperiksa), perlu diukur di browser. Role alert ProfileError kini hanya pada pesan, judul H1 tidak ikut diumumkan. Skeleton Characters hanya memuat satu baris pengisi suara; kartu dengan banyak pengisi suara tetap lebih tinggi. Kontras dihitung dari token, belum diukur di browser. Pagination: hover:bg-subtle tidak terlihat bila dipasang di atas bilah bg-subtle. Frontend belum punya test runner.
  - Berikutnya: tugas DROP manual animes_legacy pada atau setelah 2026-12-16 (setelah backup, di luar runner migrasi), L3 (pesan 500 generik), Relations di Detail, laci navigasi (?limit=3, tugas FE terpisah), Phase 3.
