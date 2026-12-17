# PROGRESS.md — AniSphere (ringkas)

> Baca di awal setiap chat. Berisi kondisi sekarang, keputusan, rencana, dan pengingat penting.
> Struktur kode, database, utang teknis lengkap, dan riwayat penuh ada di `docs/PROGRESS-DETAIL.md` (repo saja; lampirkan ke chat hanya bila tugasnya membutuhkan).
> Dokumen lain: `API.md` (kontrak API), `DESIGN.md` (desain), PRD (target). Ringkas ini diperbarui 2026-12-17.

## 1. Posisi Saat Ini

- **Phase aktif:** Phase 2 selesai. Fase desain: D0 sampai D5D selesai. L1 selesai (kerangka). F1A dan F1B selesai, D6A, D6B-1, D6B-2, D6B-3, D4B-1, D4B-2, D4B-3, F2A, F2B, D6C-1, D6C-2, D6C-3, D7, D8A, D8B, D8C-1, D8C-1b, D8C-2, DB1, L3, P3A, P3B, P3C.
- **Sedang dikerjakan:** -
- **Berikutnya:** Phase 3 (P3D, P3E)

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
- Lingkup Phase 3 (2026-12-16): irisan pertama post teks + like + komentar (satu tingkat balasan); post boleh menautkan anime; visibilitas ikut privasi profil, plus tab "Following". Upload gambar (avatar, banner) menyusul.
- Gambar Phase 3 memakai Cloudinary (paket Free). Privasi post mengikuti privasi penulis (rinci di API.md).

## 4. Rencana Berikutnya

Selesai: Phase 0 (keamanan, migrasi, test runner, cookie + CSRF, rate limiter), refactor modules/, Phase 2 (profil dan follow), desain D0 sampai D4, T1 (judul romaji), L1 dan L2 (terjemahan), W1 (Total Rewatches), D5A (modal edit baru), D5B (MyList: tabel gabungan), D5C, D5D, F1A, F1B, D6A, D6B-1, D6B-2, D6B-3, D4B-1, batas displayName 20, D4B-2, D4B-3, F2A, F2B, D6C-1, D6C-2, D6C-3, D7, D8A, D8B, D8C-1, D8C-1b, D8C-2, DB1, L3, P3A, P3B, P3C.

Urutan yang tersisa:

1. P3D (Frontend): komentar
2. P3E: upload avatar dan banner (Cloudinary).
3. Relations di Detail (tugas kecil, belum dijadwalkan).
4. Laci navigasi: sidebar kiri di header, di bawah list menu yang ada, tampilkan 3 anime terakhir diperbarui lewat ?limit=3 (tugas FE terpisah, belum dijadwalkan).
5. Email transaksional: verifikasi email lalu welcome email (modul integrations/mail, penyedia email, domain dengan SPF/DKIM/DMARC; belum dijadwalkan).
6. Login dengan Google ("Continue with Google"): migrasi identitas, password boleh kosong untuk akun Google, pilih username, penautan akun hanya bila email terverifikasi (belum dijadwalkan; setelah email).

## 5. Pengingat dan Utang Penting

- Dua perangkat (Windows dan Linux): setelah `git pull` jalankan `pnpm install` bila perlu dan `pnpm migrate` (backup dulu). Migrasi terbaru: 011. `.env`, `.env.test`, dan isi database per perangkat; wajib ada CORS_ORIGINS, COOKIE_SECURE, COOKIE_SAMESITE.
- Skrip sekali pakai `pnpm catalog:refresh` (T1): jalankan `--dry-run` lalu sungguhan di tiap perangkat (backup dulu). Setelah itu skrip, fungsi refreshCatalog dan getAnimeBatches, serta tesnya boleh dihapus.
- Sebelum produksi: COOKIE_SECURE=true, HTTPS, CORS_ORIGINS produksi, frontend dan backend satu domain induk, NODE_ENV=production, TRUST_PROXY sesuai jumlah proxy, pembatas laju di memori (Redis bila multi-instance), dan pengumpulan log server; bila memasang CSP, izinkan frame-src https://www.youtube-nocookie.com https://www.dailymotion.com dan img-src untuk host thumbnail trailer (i.ytimg.com).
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
- Terjemahan: T1 (judul romaji), L1 (frontend), L2 (pesan server), L3 (pesan 500 generik di produksi).
- Watchlist: W1 (Total Rewatches, migrasi 006).
- Desain lanjutan: D5A (modal edit baru), D5B (MyList: tabel gabungan, filter, urut, kartu), D5C (Currently Watching diperkaya), D5D (WatchlistProvider, "In your list" di Detail, hati placeholder), D6B-1 (Profil: kerangka, aksen, status, terjemahan, picker aksen), D6B-2 (Profil: statistik dan distribusi skor), D6B-3 (Profil: favorit anime, Characters placeholder), D4B-1 (Detail: sidebar, Characters, Trailer), D4B-2 (halaman All characters), D4B-3 (modal trailer di Detail), D6C-2 (halaman list publik read-only dan tombol Anime list), D6C-3 (frontend: kartu "Last anime updates"), D7 (frontend: tampilan Login dan Register), D8A (keadaan halaman konsisten), D8B (poles interaksi), D8C-1 (auth, aria toggle, target sentuh, pratinjau, audit), D8C-1b (pratinjau, audit kontras, cincin fokus di atas foto), D8C-2 (dedupe list, state sisa, audit kontras).
- Favorit dan profil, backend: F1A (favorit anime, migrasi 007), D6A (aksen profil migrasi 008, favorit dan list publik), F2A (karakter favorit, migrasi 009), D6C-1 (?limit= di daftar anime publik), batas displayName 20 (di service, bukan Zod). Frontend: F1B (hati berfungsi), F2B (karakter favorit di Detail dan profil).
- Database: DB1 (pensiun animes_legacy).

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
