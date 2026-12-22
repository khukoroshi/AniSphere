# DESIGN.md — AniSphere

> Baca di awal setiap chat desain, bersama PROGRESS.md dan API.md. Perombakan ini HANYA mengubah tampilan:
> jangan mengubah logika, parameter URL (?q, ?page, ?filter), alur login, atau kontrak API. Konten pengguna tetap dirender sebagai teks biasa (PRD aturan 11).
> Dibuat 2026-11-21 (D0). Nilai warna adalah titik awal terinspirasi palet GitHub; D1 wajib memverifikasi kontras.

## 1. Arah

Bersih dan lega, terinspirasi GitHub. Sampul anime adalah pusat perhatian, jadi antarmuka netral dan aksen global tenang. Ponsel dulu: tulis gaya untuk layar kecil, lalu tambahkan variasi lebar dengan `lg:`.

## 2. Keputusan

| Hal                | Keputusan                                                                                                                                                                                                                                                                       |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Tema               | Terang, gelap, ikut sistem (default sistem)                                                                                                                                                                                                                                     |
| Aksen global       | Biru ala GitHub, sama untuk semua pengguna                                                                                                                                                                                                                                      |
| Aksen profil       | Pilihan terbatas (6 opsi, lihat bagian 5), hanya di halaman profil                                                                                                                                                                                                              |
| Huruf              | Tumpukan font sistem: `-apple-system, BlinkMacSystemFont, "Segoe UI", "Noto Sans", Helvetica, Arial, sans-serif`                                                                                                                                                                |
| Ikon               | Satu pustaka (lucide-react), semua impor lewat satu berkas `components/common/icons.jsx` agar mudah diganti SVG kustom                                                                                                                                                          |
| Navigasi ponsel    | Header atas: menu (hamburger) di kiri membuka laci dari kiri; logo; ikon cari dan avatar atau tombol Masuk di kanan. Tanpa bilah bawah                                                                                                                                          |
| Navigasi laptop    | Header lengket (latar subtle, garis bawah border): hamburger di kiri membuka laci yang sama dengan ponsel (Beranda, MyList saat login), logo, lalu di kanan kolom cari, pengalih tema, dan avatar (menu: Profil saya, Edit profil, MyList, Keluar) atau tombol Masuk dan Daftar |
| Sudut dan bayangan | `rounded-md` (6px), bayangan minimal, garis tipis sebagai pemisah                                                                                                                                                                                                               |
| Bahasa antarmuka   | Inggris penuh (label, tombol, placeholder, aria-label, pesan, alt, judul tab). Setiap chat desain menerjemahkan semua teks di berkas yang disentuhnya. `<html lang="en">`. Dokumen kerja tetap Indonesia                                                                        |
| Judul anime        | Selalu romaji (fallback english, lalu native). Satu helper getAnimeTitle di utils/animeLabels.js untuk data AniList; judul watchlist (anim_title) tersimpan romaji di server                                                                                                    |

## 3. Tema

- Atribut `data-theme="light|dark"` pada `<html>`. Mode pilihan disimpan di `localStorage` kunci `anisphere-theme` (`system|light|dark`; nilai lain diabaikan, bungkus try/catch).
- Skrip kecil di `index.html` memasang tema sebelum React dimuat (tanpa berkedip). Mode `system` mengikuti `prefers-color-scheme` dan memperbarui diri saat berubah.
- Tailwind 4: warna didefinisikan sebagai variabel CSS lalu dipetakan lewat `@theme`; varian gelap lewat `@custom-variant dark` berbasis `data-theme`. Komponen memakai kelas token (`bg-canvas`, `text-fg`), bukan warna mentah.
- Varian dark: berbasis data-theme (varian theme-dark sementara dihapus karena identik). Kelas yang memakai token tidak butuh dark:. DEFAULT_MODE ada di utils/theme.js.

## 4. Token

| Token           | Terang  | Gelap   | Pakai untuk                                 |
| --------------- | ------- | ------- | ------------------------------------------- |
| canvas          | #ffffff | #0d1117 | latar halaman                               |
| subtle          | #f6f8fa | #151b23 | kartu, header, panel                        |
| border          | #d0d7de | #3d444d | pemisah, tepi kartu                         |
| border-strong   | #818b98 | #656c76 | tepi input dan kontrol, kontras minimal 3:1 |
| fg              | #1f2328 | #f0f6fc | teks utama                                  |
| muted           | #59636e | #9198a1 | teks sekunder                               |
| accent          | #0969da | #4493f8 | tautan, ikon aktif, tab aktif               |
| accent-emphasis | #0969da | #1f6feb | isi tombol utama                            |
| on-accent       | #ffffff | #ffffff | teks di atas accent-emphasis                |
| success         | #1a7f37 | #3fb950 | completed                                   |
| attention       | #9a6700 | #d29922 | plan to watch                               |
| danger          | #d1242f | #f85149 | dropped, error, hapus                       |
| done            | #8250df | #ab7df8 | lencana khusus                              |

Kontras terukur (teks pada canvas): fg 15,8 / 17,4; muted 6,1 / 6,5; accent 5,2 / 6,1; success 5,1 / 7,5; attention 4,9 / 7,5; danger 5,2 / 5,7. Semua di atas 4,5:1 pada canvas dan subtle. Tepi tombol utama gelap (#1f6feb di atas canvas) hanya 4,1:1, cukup untuk komponen (minimal 3:1).

Kontras teks pada `subtle` (terang / gelap): muted 5,7 / 6,0; accent 4,9 / 5,6; success 4,8 / 6,9; attention 4,6 / 6,9; danger 4,9 / 5,2. Teks di atas foto: putih penuh dengan scrim minimal 60% di area teks (terburuk: foto putih murni = 5,7:1). Cincin fokus di atas foto memakai utilitas `focus-ring-on-image` (putih + gelap), bukan accent.

Tombol danger memakai teks dan garis danger di atas canvas, tanpa isian (teks putih di atas danger gelap #f85149 hanya 3,35:1).

Status watchlist: watching = accent, completed = success, dropped = danger, plan to watch = attention. Selalu disertai label teks atau ikon, jangan warna saja. Hati favorit terisi memakai token danger (pengecualian semantik; danger juga menandai dropped).

## 5. Aksen profil

- Server hanya menyimpan KUNCI dari daftar tetap (kolom baru di user_profiles, kolom aksen sudah ada (migrasi 008), dipakai untuk banner dan swatch). Nilai warna tidak pernah datang dari pengguna.
- Di halaman profil, wadah diberi `data-accent="<kunci>"`; CSS menetapkan `--profile-accent` dan `--profile-on-accent` per kunci dan tema. Tanpa pilihan (`default`) memakai aksen global.
- Dipakai untuk elemen dekoratif (garis header, batang statistik, tombol di halaman itu). Bukan untuk teks panjang.

| Kunci  | Terang (isi) | Gelap (isi) | Teks di atas    | Kontras isi vs canvas (terang / gelap) |
| ------ | ------------ | ----------- | --------------- | -------------------------------------- |
| violet | #8250df      | #ab7df8     | putih / #0d1117 | 5,1 / 6,3                              |
| teal   | #0f766e      | #39c5cf     | putih / #0d1117 | 5,5 / 9,1                              |
| orange | #bc4c00      | #f0883e     | putih / #0d1117 | 5,0 / 7,5                              |
| pink   | #bf3989      | #f778ba     | putih / #0d1117 | 5,1 / 7,5                              |
| green  | #1a7f37      | #3fb950     | putih / #0d1117 | 5,1 / 7,5                              |

Teks putih di atas isi terang bernilai minimal 5,0:1; teks gelap di atas isi gelap minimal 6,3:1.

## 6. Responsif

| Lebar                               | Layout                                                                          |
| ----------------------------------- | ------------------------------------------------------------------------------- |
| di bawah 1024px (ponsel dan tablet) | tata letak ponsel; tablet memakai wadah lebih lebar dan kolom grid lebih banyak |
| 1024px ke atas (laptop dan desktop) | tata letak laptop; desktop besar dibatasi `max-w-7xl` (1280px) dan dipusatkan   |

- Grid katalog: 2 kolom (default), 3 (`sm`), 4 (`md`), 6 (`lg`). Semua membagi 48 (jumlah per halaman).
- Target sentuh minimal 44px. Tidak ada fungsi yang hanya muncul saat hover. Tab filter bisa digulir horizontal. Tabel MyList menjadi daftar kartu di ponsel.
- Uji pada 375px, 768px, 1366px, 1920px: tidak ada gulir horizontal pada halaman.

## 7. Aturan komponen

- Komponen dasar di `components/common`: Button, Card, Input, Modal, Badge, Avatar, Skeleton, plus `icons.jsx`.
- Cincin fokus terlihat (accent) pada semua kontrol. Hormati `prefers-reduced-motion`.
- Pindahkan komponen lama ke `features/` hanya saat file itu memang disentuh oleh chat desain.
- Mengubah API komponen bersama (nama atau jenis prop) wajib disertai pencarian semua pemakainya dan migrasi di tugas yang sama.
- Select, Textarea, NumberStepper, ConfirmDialog. Perbarui juga butir Modal di bagian 11: Modal: prop open; opsional size, header, footer, sheetOnMobile.
- Avatar xl: 120px (ponsel), 144px (tablet), 224px (laptop)
- State bersama (`components/common/StateBlocks.jsx`): LoadingState (role="status" aria-busy + teks sr-only "Loading…"), EmptyState (tanpa role; pemilik vs pengunjung dari pemanggil), ErrorState (role="alert"; 403 tanpa Retry, 429 pesan server + Retry, jaringan dan lainnya + Retry; varian inline atau card), PosterRowSkeleton. Error muat profil lewat `toLoadError` (profileErrors.js). Halaman penuh (ProfileError, ErrorApiPage) tetap terpisah.
- Modal bertumpuk: hanya modal paling atas yang menangani Escape dan Tab; kunci gulir body dilepas saat modal terakhir tertutup. Prop Modal tidak berubah.
- Tombol toggle: nama aksesibel TETAP + aria-pressed (FavoriteButton 'Favorite <judul>', CharacterFavoriteButton 'Favorite <nama>', tombol mata 'Show password', ThemeToggle, ViewToggle, jeda carousel), ATAU nama berganti TANPA aria-pressed (FollowButton: 'Follow'/'Following'). Tidak boleh keduanya. title boleh informatif.
- Input menerima endAdornment (elemen di dalam pembungkus relative yang hanya membungkus <input>; label, hint, dan error di luar).
- AuthCard menerima fullScreen (default true; false hanya untuk /design).
- Pratinjau /design memakai konteks palsu lokal (AuthContext dan FavoritesContext lewat pages/DesignPreviewFakes.jsx). Provider produksi tidak diubah demi pratinjau.
- Kontrol interaktif di atas foto memakai kelas `focus-ring-on-image` (cincin gelap + putih), bukan cincin accent.
- List bersama (D8C-2): features/watchlist/ListShared.jsx memuat SortHeader, ListTable (Card + caption + header terurut; baris sebagai children), StatusIndexCell, TitleCell (children = catatan MyList), StatCells, CardBadges, CardFooter. MyListTable/MyListCardRow dan PublicListTable/PublicListCard memakainya; sel poster, aksi, dan tombol catatan tetap di masing-masing. Perubahan tampilan tabel atau kartu list cukup di satu tempat.
- Error halaman profil: ProfileError = Card + H1 + ErrorState inline (404/400 memakai prop message dan tautan Home; selain itu mapping ErrorState; 429 punya Retry). ProfileEditSkeleton (kotak yang sama dengan ProfileEditForm) dipakai halaman edit profil; ProfileSkeleton untuk halaman profil.
- Audit kontras NumberStepper dan Pagination (D8C-2): lulus dari token (tepi border-strong 3,3 sampai 3,6; teks dan ikon di atas 4,5; fokus accent di atas 4,8). Disabled dikecualikan.
- Tombol like (P3C, LikeButton): nama aksesibel TETAP "Like post by <displayName>" + aria-pressed; jumlah like ikut dibaca lewat teks sr-only. Saat request berjalan memakai aria-disabled (bukan disabled) agar fokus keyboard tidak hilang. Hati terisi memakai token danger (pengecualian semantik yang sama dengan favorit). Pembaruan optimistis, dikembalikan bila gagal.
- Tombol komentar (P3D, PostCard): nama aksesibel TETAP "Comments on post by <displayName>" + aria-expanded (disclosure, bukan aria-pressed); jumlah dibaca lewat aria-describedby. Tombol "Reply" di komentar memakai pola sama ("Reply to <displayName>"). Panel komentar hanya dirender (dan diambil) saat terbuka.

## 8. Uji manual (ulang di akhir tiap chat desain)

1. Login, refresh (tetap login), logout.
2. Home: filter dan pagination di URL, cari, Back mempertahankan keadaan.
3. Detail anime, tambah ke list (termasuk saat belum login).
4. MyList: ubah, +1 episode, hapus.
5. /u/<username>, follow dan unfollow, edit profil.
6. Tema terang, gelap, sistem; refresh tanpa berkedip.
7. Lebar 375px dan 1366px tanpa gulir horizontal; keyboard Tab menunjukkan fokus.

## 9. Status chat desain

| Chat   | Isi                                                                                                                                                                                                                                                                                                               | Status                                   |
| ------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------- |
| D0     | DESIGN.md                                                                                                                                                                                                                                                                                                         | selesai                                  |
| D1     | Fondasi: tema, token, komponen dasar, ikon                                                                                                                                                                                                                                                                        | selesai                                  |
| D2     | Kerangka: header, navigasi ponsel, footer, wadah halaman                                                                                                                                                                                                                                                          | selesai                                  |
| D3     | Home dan katalog                                                                                                                                                                                                                                                                                                  | selesai (D3A sampai D3D)                 |
| D4     | Detail anime                                                                                                                                                                                                                                                                                                      | selesai                                  |
| W1     | Backend: Total Rewatches (migrasi, model, validator, tes, API.md)                                                                                                                                                                                                                                                 | selesai                                  |
| D5A    | Modal diperluas, modal edit baru (termasuk Rewatches dan hati placeholder), konfirmasi hapus                                                                                                                                                                                                                      | selesai                                  |
| D5B    | MyList: tabel gabungan, select status, urut lewat header, kartu baris di ponsel                                                                                                                                                                                                                                   | selesai                                  |
| D5C    | Currently Watching: kartu diperkaya, 2 kolom di laptop                                                                                                                                                                                                                                                            | selesai                                  |
| D5D    | WatchlistProvider, "In your list" di Detail, ikon hati (placeholder)                                                                                                                                                                                                                                              | selesai                                  |
| D4B-1  | Detail: sidebar berdata, Characters (10 item), Trailer                                                                                                                                                                                                                                                            | selesai                                  |
| D4B-2  | halaman All characters                                                                                                                                                                                                                                                                                            | selesai                                  |
| D4B-3  | modal trailer                                                                                                                                                                                                                                                                                                     | selesai                                  |
| F1A    | backend favorit anime                                                                                                                                                                                                                                                                                             | selesai                                  |
| F1B    | hati berfungsi di Detail dan modal edit                                                                                                                                                                                                                                                                           | selesai                                  |
| D6A    | Backend profil: aksen (migrasi 008), favorit dan list publik sesuai privasi                                                                                                                                                                                                                                       | selesai                                  |
| D6B-1  | kerangka, aksen, status, terjemahan, picker aksen                                                                                                                                                                                                                                                                 | selesai                                  |
| D6B-2  | statistik dan distribusi skor                                                                                                                                                                                                                                                                                     | selesai                                  |
| D6B-3  | favorit di profil (anime; karakter placeholder)                                                                                                                                                                                                                                                                   | selesai                                  |
| D6C-1  | ?limit= pada GET /users/:username/anime dan memastikan datanya cukup.                                                                                                                                                                                                                                             | selesai                                  |
| D6C-2  | halaman list publik read-only (/u/:username/list) dan tombol "Anime list" (ganti ComingSoonButton).                                                                                                                                                                                                               | selesai                                  |
| D6C-3  | kartu "Last anime updates" (5 entri, ?limit=5) di profil, ganti ComingSoonListCard.                                                                                                                                                                                                                               | selesai                                  |
| F2     | Karakter favorit (maks 20): F2A backend, F2B frontend                                                                                                                                                                                                                                                             | selesai                                  |
| D7     | Login dan Register                                                                                                                                                                                                                                                                                                | selesai                                  |
| D8A    | Keadaan halaman konsisten: StateBlocks bersama (loading, kosong, error), toLoadError                                                                                                                                                                                                                              | selesai                                  |
| D8B    | konfirmasi perubahan belum disimpan (modal edit), alert +1 episode jadi pesan inline, ErrorApiPage (token warna), FeaturedSlide memakai WatchlistProvider, aksi hover MyList di layar sentuh, balon error hati karakter.                                                                                          | selesai                                  |
| D8C-1  | halaman auth (tautan ke Home, alihkan pengguna yang sudah login, offset tombol mata), pola aria tombol toggle (label tetap + aria-pressed: FavoriteButton, CharacterFavoriteButton, tombol mata, dll.), target sentuh 44px untuk aksi poster tabel MyList, pratinjau /design diperbarui, audit kontras dan fokus. | selesai                                  |
| D8C-1b | Pratinjau /design memuat FavoriteButton dan EditAnimeModal (konteks palsu lokal), audit kontras (FeaturedSlide, Select, Textarea, Badge, Header, NavDrawer, NotFound), cincin fokus di atas foto (`focus-ring-on-image`), perapian DESIGN.md.                                                                     | selesai                                  |
| D8C-2  | duplikasi tabel/kartu list publik vs MyList, ProfileError ke ErrorState, skeleton halaman edit profil berbentuk form, kosong list publik ke EmptyState, tinggi skeleton Characters.                                                                                                                               | selesai                                  |
| T1     | Judul romaji di server (skrip catalog:refresh)                                                                                                                                                                                                                                                                    | selesai                                  |
| L1     | Terjemahan frontend: header, laci, footer, tema, Modal, halaman galat                                                                                                                                                                                                                                             | selesai (kerangka; MainLayout menyusul). |
| L2     | Terjemahan pesan server ke bahasa Inggris                                                                                                                                                                                                                                                                         | selesai                                  |
| P3C    | Feed komunitas: /community, tab All dan Following, kartu post, form buat post, like, hapus post, Load more                                                                                                                                                                                                        | selesai                                  |
| P3D    | Komentar di feed: tombol buka/tutup di PostCard, daftar + balasan satu tingkat, form, hapus, Load more                                                                                                                                                                                                            | selesai                                  |
| R2     | Kartu Relations di Detail: data nyata dari `relations`, tampil 6 lalu "Show all"                                                                                                                                                                                                                                  | selesai                                  |
| R4     | Relations: kartu manga dan light novel (tanpa tautan, "Coming soon")                                                                                                                                                                                                                                              | selesai                                  |
| U2     | Halaman /users: daftar pengguna, pencarian, Previous/Next                                                                                                                                                                                                                                                         | selesai                                  |
| A1     | Halaman /about (isi sementara)                                                                                                                                                                                                                                                                                    | selesai                                  |
| N1     | Avatar di header dan "Recent updates" di laci navigasi                                                                                                                                                                                                                                                            | selesai                                  |

## 10. Halaman Home (D3)

Urutan: baris unggulan (carousel + panel forum), hero, kotak hasil, isi.

- Baris unggulan: grid 3 kolom di lg (carousel lg:col-span-2, panel forum 1 kolom); di bawah lg satu kolom (carousel dulu, panel forum ringkas di bawahnya).
- Carousel: slide dari GET /catalog/anime/featured (maks 8). Gambar banner (fallback sampul besar), lencana skor dan format di kiri atas, judul, tombol (Details, + Watchlist, + Plan to Watch), titik indikator. Scroll-snap dan geser di ponsel, panah di laptop. role="region" aria-roledescription="carousel", slide diberi "n of total". Autoplay maks 6 detik per slide, berhenti saat hover, fokus, atau sentuh, ada tombol jeda, mati bila prefers-reduced-motion. Gambar slide pertama dimuat prioritas, sisanya lazy; rasio tetap agar tidak bergeser. Teks di atas gambar memakai putih dengan scrim gelap (pengecualian token). Item yang sudah ada di list pengguna menampilkan penanda "In your list: <status>" (dari WatchlistProvider) sebagai ganti dua tombol tambah.
- Panel komunitas (ForumPanel): kartu "Community" berisi satu kalimat ajakan dan tautan "Open community" ke /community. Tidak memuat daftar post.
- Hero: wadah bg-subtle, border, tanpa kolom cari; teks, tab kategori di dalam wadah, dan chip "Results for ..." (dengan tombol hapus) saat ada ?q=.
- Kotak hasil: bilah bg-subtle berisi ikon, label kecil, judul bagian, kontrol halaman (ikon panah, "Page N", label aksesibel), dan tombol tampilan grid/daftar. Kontrol halaman juga di bawah isi.
- Grid kartu: 2 (default), 3 (sm), 4 (md), 6 (lg) kolom. Daftar: 1 (default), 2 (md), 3 (lg) kolom. Parameter URL: ?view=list (grid default) di samping ?q, ?page, ?filter.
- Kartu daftar: poster di kiri; kanan: judul, lalu rows Format and Episodes, Status and season/year, Score, dan lencana genre.

## 11. Halaman MyList (D5)

Urutan: judul dan jumlah, Currently Watching, tabel gabungan.

- Currently Watching: kartu (poster kiri, info kanan). Hanya status watching. Isi: judul (tautan ke /anime/<external_id>), tipe dan tanggal ditambahkan, My Score dan Tier di kanan atas, progres (bar, persen, sisa episode), lencana status dan tier, pratinjau catatan (2 baris) atau tautan "Add a note", tombol +1, Edit, Delete. Grid 1 kolom (di bawah lg), 2 kolom (lg).
- Tabel gabungan: semua status; `<select>` status di kanan atas bagian (All, Watching, Completed, Plan to Watch, Dropped), URL ?status=... (default all, replace). Kolom (lg ke atas): #, poster, judul (tautan, catatan 2 baris di bawahnya), skor, tipe, progres, tier, rewatches, added. Tanpa kolom Status dan Actions: status ditandai garis kiri berwarna token (watching = accent, completed = success, plan to watch = attention, dropped = danger) dan teks sr-only. Aksi berupa ikon di atas poster saat hover atau fokus: Pensil (modal edit) dan, khusus Plan to Watch, Play "Start watching" (status langsung watching). Delete hanya di modal edit. Di bawah lg: kartu poster bergaya katalog Home (skor, tier, rewatches, tipe di atas poster; "x/y eps" dan teks status di bawah; ikon aksi di pojok kanan bawah poster; catatan lewat tombol di kiri judul). Keadaan kosong: belum ada anime (ajakan menjelajah) dan filter tanpa hasil. Urut seperti file explorer: klik nama kolom (header "#" = Status, Title, Score, Type, Progress, Tier, Rewatches, Added) bergantian asc dan desc, aria-sort pada kolom aktif; ?sort=...&dir=... (default added, desc, parameter dihilangkan). Kolom kosong selalu di akhir. Di bawah lg: select "Sort by" dan tombol arah di samping select status.
- Modal edit: header berlatar poster diburamkan dan digelapkan (teks putih dengan scrim, pengecualian token), poster menjorok, judul, tombol Save. Isian: Status, Score (1-10, langkah 0,5), Episode Progress (stepper, maks = total), Tier, Notes (maks 2000, penghitung), Total Rewatches (bilangan bulat 0-999), hati placeholder (Coming soon) di samping Save, aktif di F1. Delete di kanan bawah dengan konfirmasi. Di bawah lg: lembar penuh dengan footer lengket.
- Modal bersama: tetap prop open; tambah prop opsional (size, header) tanpa memutus pemakai lama.
- Backend: W1 selesai (anim_rewatches). Start/Finish Date, Private, dan Custom Lists tidak dibuat. Favorites: F1.
- Favorites (F1): hati di Detail dan modal edit; backend user_favorites dan /api/favorites; tampil di profil (D6).
- Aksi poster di tabel MyList: di perangkat tanpa hover (@media (hover: none)) aksi selalu terlihat, scrim dihilangkan, tombol 44x44 dan poster melebar 48 menjadi 64px agar dua tombol muat; dengan mouse tampilan tidak berubah (tombol 32px, muncul saat hover atau fokus).
- Modal edit: menutup (X, Escape, klik latar, Cancel) saat ada perubahan yang belum disimpan membuka ConfirmDialog "Discard changes?" (fokus awal "Keep editing"). Perubahan dihitung numerik terhadap snapshot awal. Hati favorit tidak memengaruhi. Kegagalan +1 episode tampil sebagai pesan inline role="alert" di kartu Currently Watching dan hilang setelah sekitar 6 detik atau pada aksi berikutnya (tanpa toast global).

## 12. Halaman Profil

Satu elemen banner di DOM; posisi elemen diatur CSS grid (bukan duplikasi hidden/lg:hidden).

### Tata letak

- **<640px:** bertumpuk. Banner penuh, avatar (120px) menjorok ke bawah banner, identitas (nama, @username) di kanan avatar, lalu aksi (Edit profile atau Follow, dan Anime List) berdampingan, lalu detail, lalu konten.
- **640-1023px:** pengecualian dari "tablet mengikuti ponsel", hanya untuk header profil. Avatar 144px menjorok ke bawah banner, identitas di kanan, aksi bertumpuk di kolom kanan, konten satu kolom.
- **>=1024px:** dua kolom gaya GitHub. Sidebar 18rem (avatar 224px, identitas, aksi bertumpuk, followers/following, joined). Kolom kanan: banner, lalu konten.
- Urutan DOM: identitas dulu, lalu konten. Satu H1 (displayName), H2 per bagian, H3 per kartu. Teks panjang memakai break-words; tidak ada scroll horizontal sampai 320px.

### Banner dan aksen

- Banner placeholder: gradien dari warna aksen profil, dekoratif (aria-hidden). Gambar banner dan avatar datang di Phase 3.
- Aksen lewat `data-accent` di akar ProfileLayout saja (`--profile-accent`, `--profile-on-accent`). Dipakai untuk banner, swatch, dan bar distribusi skor. Bar status memakai warna status (sama dengan MyList), bukan aksen.

### Aksi

- Pemilik: "Edit profile". Pengunjung: Follow. "Anime List": pemilik menaut ke /myList; pengunjung ke /u/:username/list.

### Konten utama

- **Statistics (H2):** kartu "Anime stats" (bar status bertumpuk dekoratif, legenda dengan jumlah, tiga angka: Total entries, Episodes watched, Mean score) dan kartu "Last anime updates" (D6C-3): 5 entri terakhir diperbarui lewat GET /users/:username/anime?limit=5. Satu kolom, tiap item satu tautan ke /anime/<externalId> (poster 48x72, judul 1 baris, label status berwarna, "n/total eps" ("?" bila total 0), "Score: x" bila ada, "Updated <tanggal>"). "View all" ke /u/:username/list hanya bila total > 5. Skeleton, kosong (pemilik: tautan "Browse anime"), error dengan Retry (403 tanpa Retry). Profil privat milik orang lain: kartu tidak dirender dan tanpa request. Di xl kedua kartu statistik sama tinggi. Dari xl dua kolom; di bawah xl bertumpuk. Lebar segmen bar = proporsional terhadap jumlah empat status; Total entries = `stats.total`.
- **Score distribution (H2):** tabel skor 10 sampai 1 (bar, jumlah, persen), lalu Mean score dan Total scores, dan catatan bahwa skor desimal dihitung ke bagian bulatnya. Panjang bar relatif ke jumlah terbesar; persen = round(jumlah / total skor).
- **Favorites (H2):** "Anime (n/limit)": satu tautan per item ke `/anime/<externalId>`, poster 48x72 (alt kosong, lazy, fallback "No image"), judul lewat getAnimeTitle (maks 2 baris), keterangan "<tipe> · <n> eps"; 1 kolom di ponsel, 2 kolom dari sm. "Characters (n/limit)": satu item per karakter (poster 48x72, alt kosong, lazy, fallback "No image", nama maks 2 baris, tanpa tautan), 1 kolom di ponsel, 2 kolom dari sm. Keadaan sama dengan kartu Anime (skeleton, kosong, error dengan Retry; 403 tanpa Retry). Profil privat milik orang lain: kartu tidak dirender dan tanpa request.

### Keadaan

- Skeleton berbentuk sama dengan tata letak; 404 "User not found"; 429 dan kegagalan jaringan dengan Retry.
- Profil privat dan pemanggil bukan pemilik: sidebar tampil, konten diganti panel "This profile is private", tanpa memanggil endpoint list.

## 13. Halaman All characters (D4B-2)

- Rute `/anime/:id/characters` (publik). ID bukan bilangan bulat positif (maks 2147483647) = NotFound; 404 anime = keadaan error yang sama seperti Detail.
- Kerangka bersama `AnimeDetailFrame` (layout, loading/error/404, Back, AnimeHero) dipakai Detail dan halaman ini. Kolom: sidebar Information kiri (17rem), kolom utama kanan (Back to details, H2 Characters, grid, paginasi). Di bawah lg: karakter dulu, Information di bawahnya. Tanpa Synopsis, Relations, External links.
- Grid kartu: 1 kolom (ponsel), 2 kolom dari sm, tidak lebih (kolom utama sempit). 24 per halaman, `?page=` di URL (tidak valid = halaman 1 lewat replace); ganti halaman = entri riwayat baru, gulir ke bagian Characters, fokus ke H2.
- Paginasi `CharactersPager` (fitur, bukan Pagination bersama): ponsel "Page N of M", dari sm nomor halaman dengan `aria-current`. Bila `meta.total` null: Previous/Next berdasarkan `hasNextPage`.
- CharacterCard menampilkan SEMUA pengisi suara Jepang (bertumpuk, foto kecil, label "Japanese"). Di halaman penuh dengan prop `compactOnPhone`: di bawah sm hanya satu baris "Voice: nama" tanpa foto.
- Tombol hati karakter (F2B): lingkaran bg-canvas berisi hati; hover = hati terisi danger; favorit = merah terisi. Nama aksesibel tetap "Favorite <nama>" dengan aria-pressed (aturan toggle, bagian 7). Tersimpan lewat CharacterFavoritesProvider (satu state untuk Detail dan halaman All characters). Tamu diarahkan ke /login. Pesan error berupa balon fixed dekat tombol (kartu memakai overflow-hidden), diumumkan lewat aria-live, ditutup saat halaman digulir atau ukuran jendela berubah.

### 14. Modal trailer (D4B-3)

- Tombol Trailer di bawah poster (AnimeHero) membuka Modal bersama (size xl, judul "Trailer"). Thumbnail hover tetap, teksnya "Click to play the trailer".
- Isi: bingkai `aspect-video` berisi iframe embed (youtube-nocookie.com atau dailymotion.com), tanpa autoplay. Iframe hanya ada saat modal terbuka; menutup modal menghentikan video.
- Footer: tombol "Watch on YouTube/Dailymotion" (tab baru). Di bawah video: "If the video doesn't play, open it on <sumber>."
- Fokus kembali ke tombol Trailer saat modal ditutup. Di ponsel Modal tampil sebagai lembar bawah dengan margin px-4 di sekitar video.

## 15. Halaman list publik (D6C-2)

- Rute publik `/u/:username/list`, bisa dibuka siapa saja termasuk pemilik (read-only, tanpa edit/hapus/tambah/catatan/pencarian). Tautan "Back to profile" di atas H1 "<displayName>'s anime list".
- Tab status (All + 4 status, jumlah di label; role="tablist", panah/Home/End) dan urut memakai parameter URL yang sama dengan MyList (?status, ?sort, ?dir lewat useMyListView). Dari lg: tabel (PublicListTable); di bawah lg: kartu poster (PublicListCard) dan select "Sort by".
- Data lewat GET /users/:username/anime tanpa limit; PublicAnime diubah ke bentuk anim\_\* oleh publicAnimeAdapter. Judul = `title` dari server (sudah romaji).
- State: skeleton, 429 (pesan server) dan error umum dengan Retry, 403 tanpa Retry, kosong "No anime in this list yet.". Profil privat milik orang lain: panel privat tanpa request.

## 16. Halaman Login dan Register (D7)

- Rute publik `/login` dan `/register`, halaman penuh tanpa MainLayout: `AuthCard` (Card, max-w-sm, dipusatkan, H1) dengan tautan silang di bawah. Komponen di `components/features/auth/` (AuthCard, PasswordInput, authValidation.js).
- Form `noValidate`; validasi klien hanya aturan yang terdokumentasi di API.md (name regex, email maks 100, password 8-72 dengan huruf dan angka). "Confirm password" hanya di klien dan tidak dikirim.
- Error per kolom lewat Input (aria-invalid, aria-describedby); fokus pindah ke kolom pertama yang salah. Error server (400/409/429) tampil apa adanya di region role="alert" di atas form. Pesan duplikat register tidak dipetakan ke kolom (frontend tidak boleh membandingkan teks pesan).
- PasswordInput: tombol mata (type="button", aria-label "Show password", aria-pressed).
- Ruang untuk "Continue with Google" nanti: pemisah dan tombol masuk sebagai anak AuthCard di bawah form. Belum dirender.
- Perilaku lama tidak berubah: login ke `state.from` (path internal) atau `/`, register ke `/login`.
- Pengguna yang sudah login dan membuka /login atau /register dialihkan ke / (replace) oleh GuestRoute; keputusan diambil sekali saat status auth selesai dimuat, sehingga login di halaman itu tetap menuju state.from. AuthCard punya tautan 'Back to home'.

## 17. Halaman Community (P3C)

- Rute publik `/community` (satu kolom, `max-w-3xl`, dipusatkan). Tautan "Community" di header (mulai lg) dan di laci navigasi (semua ukuran), di bawah Home. Urutan: hero (H1), form buat post (tamu: kartu ajakan Log in / Sign up), H2 "Posts", tab, daftar.
- Tab "All" dan "Following" berupa tautan (aria-current) di URL `?tab=following` (default `all`, memakai replace). Tab hanya tampil bagi yang login; tamu dengan ?tab=following dianggap `all`. CommunityFeed di-remount (key) saat status login berubah.
- Kartu post (PostCard, `<article>` dalam `<ul>`): penulis (avatar dekoratif + displayName + @username, satu tautan ke /u/<username>), tanggal (`<time>`), teks (`whitespace-pre-wrap break-words`, teks biasa), anime tertaut (poster 48x72, judul romaji dari server, tautan ke /anime/<externalId>), like, tombol jumlah komentar (aria-expanded, membuka panel komentar), "Delete" bila `isOwner` (ConfirmDialog; fokus pindah ke H2 "Posts" setelah berhasil).
- Form (PostComposer): Textarea maks 1000 dengan penghitung (readOnly saat mengirim, draf tetap bila gagal), AnimePicker opsional (pencarian katalog GET /catalog/anime?q=, debounce 400 ms, minimal 2 huruf, maks 6 hasil, chip dengan tombol hapus). Pesan error dari server tampil di role="alert"; sukses lewat role="status".
- Daftar: GET /posts atau /posts/following dengan page/limit=20; "Load more" menambah halaman berikutnya dan membuang id ganda; error halaman berikutnya tampil inline dengan tombol "Try again". Post baru masuk paling atas. Keadaan loading, kosong, dan error memakai StateBlocks (429 = pesan server + Retry).
- Komentar (P3D): CommentSection di dalam PostCard (di bawah baris aksi, H3 "Comments", fokus pindah ke H3 setelah hapus). Urutan: form (tamu: ajakan Log in), daftar komentar utama TERLAMA dulu (`<ul>`, `limit=20`, "Load more comments", id ganda dibuang), tiap komentar memuat balasannya (indent dengan garis kiri border). Balasan satu tingkat: tombol "Reply" (hanya komentar utama, hanya bila login) membuka CommentForm inline dan fokus kembali ke tombol Reply setelah selesai. Form: Textarea maks 500 dengan penghitung, draf tetap bila gagal, role="alert" untuk error (404 = "no longer available", 409 = pesan server, 429 = pesan server), role="status" untuk sukses. Komentar utama baru TIDAK disisipkan bila masih ada halaman berikutnya (urutan terlama dulu); form menampilkan pemberitahuan. Hapus lewat ConfirmDialog bila `canDelete`; 404 saat hapus dianggap sudah terhapus. commentsCount di feed diubah +1 setelah tambah dan -(1 + jumlah balasan) setelah hapus komentar utama. Keadaan loading, kosong, error memakai StateBlocks (404 post = pesan tanpa Retry). Komentar dimuat ulang tiap panel dibuka.

### 18 Gambar profil (P3E-2)

- Bagian "Profile images" di halaman edit profil (`ProfileImages.jsx`): satu grup per gambar (Avatar, Banner) dengan Choose file, pratinjau lokal, Upload, Cancel, Remove (ConfirmDialog, danger).
- Cek klien: JPG/PNG/WebP, avatar maks 2 MB, banner maks 4 MB. Pesan error `role="alert"`; status "Uploading…" / "Removing…" di `role="status"` yang selalu ada di DOM.
- Draf pilihan bertahan bila upload gagal; hanya hilang saat sukses atau Cancel. Layar diperbarui dari respons server tanpa muat ulang.
- `Avatar`: prop `src` dengan cadangan inisial bila null atau gagal dimuat; prop `decorative` (alt kosong, aria-hidden) dipakai di profil, PostCard, CommentItem karena nama sudah tampil di sebelahnya.
- `ProfileBanner`: gradien selalu jadi dasar, foto `absolute inset-0 object-cover` di atasnya (tinggi bawaan foto tidak boleh meregangkan baris grid). Tidak ada teks di atas banner; bila nanti ada, tambahkan scrim gelap.
- Warna hanya lewat token (text-muted, text-success, text-danger, border-border).

## 19. Kartu Relations di Detail (R2, R4)

- `AnimeRelations` menerima prop `relations` (dari `GET /catalog/anime/:id`, tanpa request baru). Kosong atau bukan array: komponen mengembalikan null, dan AnimeDetail tidak merender pembungkus grid-nya (tanpa heading, tanpa celah). Baris grid Characters bergeser ke `lg:row-start-2` saat Relations tidak ada.
- Grid: 2 kolom (default), 3 (`sm`), 4 (`md`). Satu `<li>` per relasi (kartu `bg-canvas` di dalam Card `bg-subtle`): sampul 2:3 (alt kosong, lazy), Badge label relasi di kiri atas sampul, judul romaji dari server (H3, maks 2 baris), baris `jenis/format · tahun · status` bila ada.
- Item `type` ANIME (atau `type` tidak ada): SATU tautan ke `/anime/<externalId>`. Item `type` MANGA (manga dan light novel): tombol `type="button"` dengan `aria-disabled="true"` (bukan `<a>`, tanpa tautan karena ID manga bukan ID anime), tetap bisa difokus. Tampilan kartu sama.
- "Coming soon" (R4): teks di atas sampul dengan scrim `bg-black/70` dan teks putih (pengecualian token untuk teks di atas foto). Muncul saat hover, fokus keyboard, dan ketuk di layar sentuh (ketuk lagi, blur, atau ketuk di luar kartu menyembunyikan). Teks selalu ada di DOM, `aria-hidden`, dan dihubungkan lewat `aria-describedby` pada tombol. Tanpa animasi (aman untuk `prefers-reduced-motion`).
- Label jenis (`relationFormatLabel`): ANIME memakai `formatLabel`; MANGA "Manga", format NOVEL "Light novel", ONE_SHOT "One-shot", format lain diubah ke huruf judul. Tahun: `seasonYear` (anime) atau `startYear` (manga). Status lewat `statusLabel`.
- Label relasi lewat `relationLabel()` di utils/animeLabels.js (PREQUEL "Prequel", SEQUEL "Sequel", PARENT "Parent story", SIDE_STORY "Side story", SPIN_OFF "Spin-off", ADAPTATION "Adaptation", ALTERNATIVE "Alternative"; OTHER dan kode tak dikenal "Other").
- Sampul: URL divalidasi `httpsUrl()` (https saja). Gagal validasi atau gagal dimuat: kotak "No image" (teks `text-muted`).
- Tampil 6 item pertama. Bila lebih dari 6, tombol di kanan heading: "Show all (N)" / "Show less" dengan `aria-expanded` dan `aria-controls` ke daftar (teks tombol berganti, tanpa aria-pressed).
- Kunci item = `type` + `externalId` + `relationType` (ID anime dan manga bisa sama). Pindah Detail lewat kartu ini: `key={anime.id}` mereset "Show all", dan AnimeDetail memanggil `window.scrollTo(0, 0)` tiap `id` berubah.
- AnimeDetailSkeleton memuat kartu skeleton Relations (4 kotak) di kolom utama.

## 20. Halaman Users (U2)

- Rute publik `/users`. Tautan "Users" di header (mulai lg) dan laci navigasi, di samping Community.
- Kolom cari berlabel "Search users" (maks 30 karakter, tombol hapus), debounce 400 ms, Enter langsung mencari.
- URL: `?q=` (replace) dan `?page=` (entri riwayat baru). q berubah = halaman 1; page tidak valid = 1.
- Grid 2 kolom, 3 (sm), 4 (lg), 24 per halaman. Satu kartu = satu tautan ke /u/<username>: Avatar lg, displayName, @username, jumlah follower. Di bawah lg isi kartu vertikal dan rata tengah; mulai lg menyamping.
- Hanya Previous/Next, tanpa nomor halaman atau total. Ganti halaman menggulir ke atas.
- Keadaan: skeleton, kosong (belum ada pengguna, tanpa hasil + "Clear search", halaman kosong + "Back to first page"), ErrorState dengan Retry (429 = pesan server).

## 21. Halaman About (A1)

- Rute publik `/about`. Tautan "About" di footer dan laci navigasi, tidak di header utama.
- Isi (teks dan tautan) diubah lewat `features/about/aboutContent.js`, tanpa menyentuh komponen. Label "About" di footer dan laci ada di komponennya.
- Satu kolom `max-w-2xl`: hero (H1 + satu kalimat), lalu Card per bagian dengan H2. Hanya token warna, tanpa gambar.
- Bagian "Links" hanya muncul bila minimal satu `href` terisi. Tautan eksternal membuka tab baru dengan keterangan sr-only.

## 22. Avatar header dan Recent updates (N1)

- Tombol akun di header memakai `Avatar` (src = avatarUrl, cadangan inisial, decorative karena tombol sudah bernama). Target minimal 44x44 di semua lebar. Avatar berubah tanpa muat ulang lewat `updateUser`.
- Laci navigasi (hanya pengguna login, semua lebar): bagian "Recent updates" (H2) di bawah menu utama, 3 anime terakhir diperbarui memakai `LastUpdateItem` varian `compact` (poster, judul, status, n/total eps), lalu "View all" ke /u/<username>/list.
- Data diambil hanya saat laci dibuka dan disimpan di memori 60 detik.
- Keadaan: skeleton, kosong ("No updates yet." + "Browse anime"), error dengan Retry (429 = pesan server). Semua tautan menutup laci.

## 23. Scrollbar kustom

- Global di CSS dasar, tanpa kelas per komponen. Tipis (batang 6px, area 12px), track transparan, thumb `border-strong`, hover/drag `muted`. Hanya token, jadi ikut tema.
- Chrome/Edge/Safari lewat `::-webkit-scrollbar`; Firefox lewat `scrollbar-width: thin` + `scrollbar-color` di dalam `@supports (-moz-appearance: none)`. Jangan memasang `scrollbar-color` di luar blok itu (Chrome 121+ akan mengabaikan aturan webkit).
- Ponsel memakai scrollbar sistem.
