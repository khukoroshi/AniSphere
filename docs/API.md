# API.md — AniSphere

> Kontrak API antara frontend dan backend. Satu-satunya sumber kebenaran untuk endpoint.
> Tugas frontend cukup membaca file ini, tidak perlu membaca kode backend (dan sebaliknya).
> **Aturan:** setiap menambah atau mengubah endpoint, perbarui file ini di tugas yang sama.
> Terakhir diperbarui: 2026-12-23.

## 1. Konvensi Umum

- **Base URL:** `/api` (dev: proxy Vite ke `http://localhost:3000`; produksi: rewrite Vercel). `VITE_API_URL` opsional untuk override.
- **Format body:** JSON (`Content-Type: application/json`)
- **Auth:** cookie HttpOnly `access_token` yang diatur oleh `POST /auth/login`. Header `Authorization` diabaikan total (request ber-Bearer tanpa cookie: 401).
- **CSRF:** semua POST/PUT/PATCH/DELETE yang terautentikasi wajib header `X-CSRF-Token` berisi nilai cookie `csrf_token` (cookie ini bisa dibaca JavaScript). Tidak cocok atau hilang: 403 "Invalid CSRF token". Dikecualikan: GET dan endpoint tanpa sesi (register, login, logout).
- **CORS:** hanya origin di `CORS_ORIGINS` yang diizinkan (dengan credentials). Frontend wajib mengirim request dengan `withCredentials: true`. Header yang diizinkan: Content-Type, X-CSRF-Token.
- **Validasi saat ini:** Zod (strict) di endpoint auth, watchlist, katalog (query), dan users.
- "Semua message (sukses dan error) berbahasa Inggris sejak L2A. Frontend tidak boleh membandingkan teks pesan; gunakan kode status."
- **401:** tanpa cookie: "Authentication required"; cookie tidak valid atau kedaluwarsa: "Session is invalid or has expired".

**Response sukses**

```json
{ "status": "success", "message": "opsional", "data": {} }
```

Endpoint daftar menambah `"results": <jumlah>`.

**Response error**

```json
{ "status": "error", "message": "pesan error" }
```

Saat `NODE_ENV=development`, response error juga memuat `stack`.

Saat `NODE_ENV=production`, error tak terduga (status 500) selalu memakai `message` "Internal server error", tanpa `stack` atau detail lain; detailnya hanya ada di log server. Pesan 4xx, 502, dan 504 tidak berubah. Frontend tidak boleh bergantung pada teks pesan 500.

Body JSON yang rusak di request mana pun: 400, `status` "error", `message` "Request body is not valid JSON".

**Kode status yang dipakai:** 200, 201, 400, 401, 403, 404, 409, 413, 429, 500, 502, 503, 504.

**Pembatasan laju (rate limit)**

Server membatasi jumlah request. Jika terlampaui: **429**, `body { "status": "error", "message": "Too many ... Try again in N minutes." }`. Bila sisa waktu kurang dari 60 detik, pesan memakai detik (mis. 'Try again in 30 seconds'). Header `Retry-After` (detik) selalu ikut, begitu juga header standar `RateLimit-Limit`, `RateLimit-Remaining`, `RateLimit-Reset`. Batas dihitung per jendela waktu dan nilainya bisa diubah lewat env server (nilai di bawah adalah default).

| Endpoint                                                                                                           | Batas          | Kunci       | Catatan                                                                                 |
| ------------------------------------------------------------------------------------------------------------------ | -------------- | ----------- | --------------------------------------------------------------------------------------- |
| Semua `/api/*` kecuali `/health`                                                                                   | 600 / 15 menit | IP          | batas global                                                                            |
| `POST /auth/login`                                                                                                 | 5 / 15 menit   | IP + email  | hanya percobaan gagal dihitung                                                          |
| `POST /auth/login`                                                                                                 | 30 / 15 menit  | IP          | hanya percobaan gagal dihitung                                                          |
| `POST /auth/register`                                                                                              | 10 / 60 menit  | IP          | semua percobaan dihitung                                                                |
| `GET /catalog/anime`, `GET /catalog/anime/featured`, `GET /catalog/anime/:id`, `GET /catalog/anime/:id/characters` | 60 / 1 menit   | IP          | satu batas untuk keempat endpoint; halaman Detail memicu 2 request (detail + karakter)  |
| `POST /anime`                                                                                                      | 30 / 15 menit  | user (sesi) | semua request ber-sesi dihitung                                                         |
| `PUT /users/profile`                                                                                               | 30 / 15 menit  | user (sesi) | semua request ber-sesi dihitung                                                         |
| `POST` / `DELETE /users/:username/follow`                                                                          | 60 / 15 menit  | user (sesi) | satu batas untuk keduanya; semua request ber-sesi dihitung                              |
| `PUT` / `DELETE /favorites/anime/:externalId`                                                                      | 60 / 15 menit  | user (sesi) | satu batas untuk keduanya; semua request ber-sesi dihitung; GET hanya kena batas global |
| `POST` / `DELETE /favorites/characters` (`DELETE .../:externalId`)                                                 | 60 / 15 menit  | user (sesi) | satu batas untuk keduanya; semua request ber-sesi dihitung; GET hanya kena batas global |
| `GET /users`, `GET /users/:username/favorites/anime`, `.../favorites/characters`, `.../anime`, `.../posts`         | 60 / 1 menit   | IP          | satu batas untuk kelimanya; berlaku juga bagi pemanggil login                           |
| `POST /posts`                                                                                                      | 10 / 15 menit  | user (sesi) | semua request ber-sesi dihitung                                                         |
| `POST` / `DELETE /posts/:id/like`                                                                                  | 60 / 15 menit  | user (sesi) | satu batas untuk keduanya; semua request ber-sesi dihitung; GET hanya kena batas global |
| `POST /posts/:id/comments`                                                                                         | 20 / 15 menit  | user (sesi) | semua request ber-sesi dihitung; GET dan DELETE hanya kena batas global                 |
| `PUT` / `DELETE /users/profile/avatar`, `PUT` / `DELETE /users/profile/banner`                                     | 10 / 15 menit  | user (sesi) | satu batas untuk keempatnya; semua request ber-sesi dihitung                            |

Di login, batas dicek sebelum validasi dan pengecekan password: jika terkunci, password benar pun ditolak 429. Frontend sebaiknya menampilkan `message` dan jangan mengulang request sebelum `Retry-After` lewat.

## 2. Endpoint yang Sudah Ada

### Auth

#### `POST /auth/register`

- **Auth:** tidak
- **Body** (strict, field lain ditolak):

| Field      | Tipe   | Wajib | Aturan Zod                                                                                                              |
| ---------- | ------ | ----- | ----------------------------------------------------------------------------------------------------------------------- |
| `name`     | string | ya    | trim, 3-50 karakter, regex ^[A-Za-z0-9][A-Za-z0-9_.-]{2,49}$ (huruf, angka, ., \_, -; diawali huruf/angka; tanpa spasi) |
| `email`    | string | ya    | trim, huruf kecil, format email, maks 100                                                                               |
| `password` | string | ya    | 8-72 karakter, wajib ada huruf dan angka                                                                                |

- **Sukses 201:** `data: { us_id, us_name, us_email, avatarUrl: null }`
- **Error:** 400 validasi gagal (pesan error pertama), 400 "Name is already taken", 400 "Email is already registered", 400 "Name or email is already in use" (kunci tidak dikenali), 429 terlalu banyak percobaan (pembatas laju server)
- **Catatan:** email disimpan huruf kecil. Nama harus unik di database.

#### `POST /auth/login`

- **Auth:** tidak
- **Body:** `email` (format valid, trim, huruf kecil), `password` (wajib terisi). Field lain ditolak (strict).
- **Sukses 200:** `data: { user: { id, name, email, avatarUrl: string|null } }`. Token TIDAK dikembalikan di body.
- **Cookie:** respons mengatur dua cookie (Path=/, Max-Age = masa berlaku JWT, Secure dan SameSite dari env): `access_token` (JWT, HttpOnly) dan `csrf_token` (string acak 64 hex, TIDAK HttpOnly).
- **Error:** 400 validasi gagal, 401 email atau password salah, 429 terlalu banyak percobaan gagal (pembatas laju server; password benar pun ditolak selama terkunci)

#### `GET /auth/profile`

- **Auth:** ya
- **Sukses 200:** `data: { userInfo: { id, name, email, iat, exp, avatarUrl: string|null } }` (payload JWT, ditambah avatarUrl terbaru dari database)
- **Error:** 401 cookie `access_token` tidak ada atau tidak valid

#### `POST /auth/logout`

- **Auth:** tidak (token tidak diperiksa)
- **Body:** tidak ada
- **Sukses 200:** `message: "Logout successful"`. Menghapus cookie `access_token` dan `csrf_token`.
- **Error:** tidak ada (selalu 200)
- **Catatan:** tidak butuh CSRF. Hanya menghapus cookie di browser; JWT yang bocor tetap berlaku sampai kedaluwarsa (belum ada revokasi).

### Watchlist (semua endpoint di bawah wajib auth)

> Hanya mengakses data milik user yang sedang login (diambil dari JWT).
> Param `anim_id` wajib bilangan bulat positif (GET /:anim_id, PUT, PATCH, DELETE), kalau tidak 400. Field di luar tabel akan ditolak 400 (strict).
> Bentuk objek `Anime` (terverifikasi lewat alias SELECT dari `user_anime` + `anime_catalog`, sama untuk GET list, GET detail, POST, PUT, PATCH):
> `{ anim_id: number (= user_anime.id), us_id: number, external_id: number, external_source: "anilist", anim_title: string, anim_img_url: string|null, anim_current_episode: number, anim_total_episode: number, anim_type: "TV"|"Movie"|"OVA"|"ONA"|"Special"|"TV Short"|"Music", anim_status: "watching"|"completed"|"dropped"|"plan to watch", anim_tier: "S"|"A"|"B"|"C"|"D"|null, anim_score: number|null (boleh desimal, mis. 8.5), anim_personal_notes: string|null, anim_rewatches: number (bilangan bulat 0-999, default 0), anim_created_at: string (ISO 8601) }`
> Bentuk ini hanya boleh bertambah (field baru); field yang ada tidak boleh diubah namanya, tipenya, atau dihapus.

#### `GET /anime`

- **Sukses 200:** `results`, `data: [Anime]`

#### `GET /anime/:anim_id`

- **Sukses 200:** `data: Anime`
- **Error:** 400 `anim_id` tidak valid, 404 tidak ditemukan di watchlist

#### `POST /anime`

- **Body:**

| Field            | Tipe                                             | Wajib | Aturan Zod / Default                                   |
| ---------------- | ------------------------------------------------ | ----- | ------------------------------------------------------ |
| `externalId`     | number                                           | ya    | bilangan bulat positif, maks 2147483647                |
| `externalSource` | string                                           | tidak | hanya `"anilist"`, default `"anilist"`                 |
| `status`         | `watching` `completed` `dropped` `plan to watch` | tidak | default `watching`                                     |
| `tier`           | `S` `A` `B` `C` `D`                              | tidak | `S`-`D` atau null                                      |
| `score`          | number                                           | tidak | angka 1-10, maksimal 1 desimal (8 atau 8.5), atau null |
| `notes`          | string                                           | tidak | maks 2000 karakter atau null                           |

- **Sukses 201:** `data: Anime`
- **Error:** 429 pembatas laju server (30 per 15 menit per user), atau AniList membatasi, 502 / 504 AniList gagal atau timeout (AniList hanya jika baris katalog belum ada)
- **Catatan:** katalog (judul, gambar `coverImage.large`, total episode, tipe) diisi SERVER dari AniList berdasarkan `externalId`, bukan dari body. Cukup kirim `{ "externalId": 1535 }`. Format AniList dipetakan ke `type` (TV_SHORT -> TV Short, MOVIE -> Movie, format kosong -> TV). Total episode kosong menjadi 0. Baris katalog yang kosong atau lebih tua dari 7 hari disegarkan dari AniList saat ada yang menambahkan anime itu. Jika penyegaran gagal dan baris sudah ada, baris lama dipakai tanpa error. Status completed memakai total dari katalog sebagai episode. Field title, imgUrl, totalEps, dan type ditolak 400 ("Field 'title' is not recognized. The catalog is filled by the server from AniList"), Judul (`anim_title`) = romaji AniList; jika kosong memakai english, lalu native, lalu "Unknown". Aturan yang sama dipakai saat baris katalog disegarkan. Field rewatches ditolak 400 (strict); item baru selalu mulai dengan anim_rewatches = 0.

#### `PUT /anime/:anim_id`

- **Body:** `{ eps, status, tier, score, notes, rewatches? }`. `rewatches` OPSIONAL: bilangan bulat 0-999, selain itu 400 "Rewatches must be a whole number from 0 to 999" (termasuk `null`, desimal, string). `teps` dan field lain di luar daftar ditolak 400 (strict).
- **Aturan:** total episode diambil dari katalog (bukan dari klien). Jika total > 0 dan `eps` > total: 400 "Episodes (X) cannot exceed total episodes (Y)". Jika total > 0 dan `status` = `completed`: `eps` = total. Jika total > 0 dan `eps` >= total: status menjadi `completed`. Jika total = 0 (tidak diketahui): `eps` memakai nilai yang dikirim.
- **Sukses 200:** `data: Anime`
- **Error:** 400 validasi gagal atau eps melebihi total katalog, 404 tidak ditemukan
- **Catatan:** Field `eps`, `status`, `tier`, `score`, `notes` tetap dikirim sekaligus (bukan partial update): `tier`/`score`/`notes` yang tidak dikirim menjadi null. Pengecualian: `rewatches`. Jika tidak dikirim, nilai di database tidak berubah (tidak ditimpa 0). `PATCH .../increment` juga tidak mengubah `rewatches`.

#### `PATCH /anime/:anim_id/increment`

- **Body:** tidak ada
- **Sukses 200:** `data: Anime` (episode +1)
- **Error:** 400 anim_id tidak valid, 404 tidak ditemukan

#### `DELETE /anime/:anim_id`

- **Sukses 200:** `message` saja
- **Error:** 400 `anim_id` tidak valid, 404 tidak ditemukan di watchlist

### Profil Pengguna

> Username = `users.us_name`. Respons camelCase dan TIDAK PERNAH memuat email, hash password, atau us_id.
> Bentuk objek `Profile`:
> `{ username: string, displayName: string (default = username), bio: string|null, isPrivate: boolean, accent: "default"|"violet"|"teal"|"orange"|"pink"|"green" (selalu ada; "default" bila belum ada baris profil), joinedAt: string (ISO 8601), isSelf: boolean, followersCount: number, followingCount: number, isFollowing: boolean, stats: Stats|null, avatarUrl: string|null, bannerUrl: string|null (selalu ada; null bila belum diunggah) }`
> `Stats`: `{ total: number, byStatus: { "watching", "completed", "dropped", "plan to watch": number } (keempatnya selalu ada), episodesWatched: number, meanScore: number|null (1 desimal), scoreDistribution: { "1".."10": number } (selalu 10 kunci; kunci = bagian bulat skor, 8.5 masuk "8") }`

#### `GET /users`

- **Auth:** tidak (tamu boleh; cookie tidak dibaca)
- **Query** (strict, parameter lain atau berulang = 400):
  - `q` (opsional, dipangkas spasi, maks 30 karakter). Cocok sebagian pada `username` ATAU `displayName`, tanpa membedakan huruf besar kecil. `%`, `_`, dan `\` diperlakukan sebagai teks biasa. Kosong = semua pengguna publik.
  - `page` (opsional, bilangan bulat 1-1000, default 1)
  - `limit` (opsional, bilangan bulat 1-48, default 24)
- **Sukses 200:** `results`, `meta: { page, limit, hasNextPage }`, `data: [UserListItem]`
  `UserListItem`: `{ username: string, displayName: string (default = username), avatarUrl: string|null, followersCount: number }`
- **Error:** 400 "Page must be a whole number from 1 to 1000" / "Limit must be a whole number from 1 to 48" / "Search text must be at most 30 characters" / "Search text is not valid" (q berulang) / "Unknown parameter: ...", 429 pembatas laju (60 per menit per IP, dibagi dengan empat endpoint daftar profil lain)
- **Catatan:** hanya profil publik (pengguna tanpa baris profil dianggap publik). Profil privat tidak muncul sama sekali, termasuk bagi pemiliknya sendiri dan lewat pencarian; profilnya tetap bisa dibuka lewat `GET /users/:username`. Urutan tetap, tanpa parameter sort: `followersCount` terbanyak, lalu paling baru bergabung, lalu `username` A-Z. Paginasi memakai offset, jadi pengguna baru yang masuk saat menggulir bisa menggeser item antar halaman. Tidak ada `total`. Pengikut privat tetap dihitung di `followersCount`.

#### `GET /users/:username`

- **Auth:** opsional (cookie valid mengisi `isSelf`; tanpa cookie atau cookie tidak valid tetap 200 sebagai anonim)
- **Param:** `username` string, trim, 3-50 karakter (ter-encode di URL)
- **Sukses 200:** `data: Profile`
- **Error:** 400 username tidak valid, 404 "User not found", 429 pembatas laju global
- **Catatan:** `followersCount` dan `followingCount` selalu ada, juga untuk profil privat. `isFollowing` true hanya jika pemanggil login, bukan pemilik, dan mengikuti pengguna itu; false untuk anonim dan pemilik.

#### `PUT /users/profile`

- **Auth:** ya (CSRF wajib)
- **Body** (strict, semua field dikirim sekaligus):

| Field         | Tipe             | Wajib | Aturan Zod                                                                                                                                                                      |
| ------------- | ---------------- | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `displayName` | string atau null | ya    | trim, 1-20 karakter, atau null (null = pakai username). Pengecualian profil lama: nilai >20 (maks 100) diterima hanya bila sama persis dengan yang tersimpan                    |
| `bio`         | string atau null | ya    | maks 500 karakter, atau null                                                                                                                                                    |
| `isPrivate`   | boolean          | ya    | true atau false                                                                                                                                                                 |
| `accent`      | string           | tidak | salah satu: `default` `violet` `teal` `orange` `pink` `green` (hanya KUNCI; null dan nilai lain 400). Bila tidak dikirim, nilai tersimpan tidak berubah (baris baru: `default`) |

- **Sukses 200:** `data: Profile` (profil terbaru, `isSelf: true`)
- **Error:** 400 validasi gagal (termasuk `avatarUrl`/`bannerUrl`: ubah lewat endpoint gambar di bawah), 401 belum login, 403 Invalid CSRF token, 429 pembatas laju (30 per 15 menit per user), 400 accent tidak valid (Accent must be one of: ...), 400 "Display name must be at most 20 characters"
- **Catatan:** pemanggilan pertama membuat baris profil (upsert). Teks `displayName` dan `bio` harus dirender sebagai teks biasa di frontend, Field lain tetap wajib; form lama tanpa accent tetap berhasil.

#### `POST /users/:username/follow`

- **Auth:** ya (CSRF wajib)
- **Param:** `username` string, trim, 3-50 karakter (ter-encode di URL)
- **Body:** tidak ada
- **Sukses 200:** `data: { username, isFollowing: true, followersCount }`
- **Error:** 400 username tidak valid, 400 "You cannot follow yourself", 401 belum login, 403 Invalid CSRF token, 404 "User not found", 429 pembatas laju (60 per 15 menit per user, dibagi dengan DELETE)
- **Catatan:** idempotent, bukan toggle: mengikuti dua kali tetap satu relasi dan tetap 200. Berlaku juga untuk profil privat (tanpa persetujuan; statistik profil privat tetap tersembunyi). `username` pada respons memakai ejaan tersimpan di database.

#### `DELETE /users/:username/follow`

- **Auth:** ya (CSRF wajib)
- **Param:** sama seperti POST
- **Body:** tidak ada
- **Sukses 200:** `data: { username, isFollowing: false, followersCount }`
- **Error:** sama seperti POST (400 diri sendiri memakai pesan yang sama)
- **Catatan:** idempotent: berhenti mengikuti saat tidak mengikuti tetap 200.

#### `PUT /users/profile/avatar` dan `PUT /users/profile/banner`

- **Auth:** ya (CSRF wajib)
- **Body:** `multipart/form-data` dengan SATU file di field `file`. Jangan set header Content-Type secara manual (biarkan browser/Axios mengisi boundary). Field teks lain atau file kedua ditolak 400.
- **Aturan file:** hanya JPG, PNG, WebP, divalidasi dari isi file (bukan nama atau Content-Type). Avatar maks 2 MB, banner maks 4 MB. Server memperkecil gambar besar (avatar maks 512 px, banner maks 1600 px), tidak pernah memperbesar.
- **Sukses 200:** `data: Profile` (profil terbaru, `isSelf: true`)
- **Error:** 400 file tidak ada, field salah, atau isi bukan JPG/PNG/WebP ("Image must be a JPG, PNG, or WebP file"), 401 belum login, 403 Invalid CSRF token, 413 file terlalu besar ("Avatar must be at most 2 MB" / "Banner must be at most 4 MB"), 429 pembatas laju (10 per 15 menit per user, dibagi empat endpoint gambar) atau Cloudinary sibuk, 502 / 504 Cloudinary gagal atau timeout, 503 "Image uploads are not available right now" (server tanpa konfigurasi Cloudinary)
- **Catatan:** idempotent: mengunggah lagi menimpa gambar lama. URL berubah setiap unggahan (memuat versi), jadi cache tidak basi. Membuat baris profil bila belum ada (nilai lain tidak berubah). Gambar dirender lewat `<img>`; tetap perlakukan `avatarUrl`/`bannerUrl` sebagai URL dari server, bukan HTML.

#### `DELETE /users/profile/avatar` dan `DELETE /users/profile/banner`

- **Auth:** ya (CSRF wajib)
- **Body:** tidak ada
- **Sukses 200:** `data: Profile` (`avatarUrl` atau `bannerUrl` menjadi null)
- **Error:** 401 belum login, 403 Invalid CSRF token, 429 pembatas laju (dibagi dengan PUT), 502 / 504 Cloudinary gagal (URL tetap tersimpan, aman diulang), 503 bila ada gambar tetapi server tanpa konfigurasi Cloudinary
- **Catatan:** idempotent: tanpa gambar tetap 200 dan Cloudinary tidak dipanggil. Juga menghapus file di Cloudinary.

#### `GET /users/:username/favorites/anime`

- **Auth:** opsional (cookie valid mengenali pemilik; tanpa cookie atau cookie tidak valid = anonim)
- **Param:** `username` string, trim, 3-50 karakter (ter-encode di URL)
- **Sukses 200:** `results`, `limit` (selalu 10), `data: [FavoriteAnime]`, terbaru dulu (bentuk `FavoriteAnime` sama dengan `GET /favorites/anime`)
- **Error:** 400 username tidak valid, 403 "This profile is private", 404 "User not found", 429 pembatas laju (60 per menit per IP, dibagi dengan dua endpoint daftar profil lain)
- **Catatan:** profil publik: semua orang. Profil privat: hanya pemilik; anonim, pengguna lain, dan pengikut mendapat 403. Pemilik memakai `GET /favorites/anime` atau endpoint ini (hasil sama).

#### `GET /users/:username/favorites/characters`

- **Auth:** opsional (cookie valid mengenali pemilik; tanpa cookie atau cookie tidak valid = anonim)
- **Param:** `username` string, trim, 3-50 karakter (ter-encode di URL)
- **Sukses 200:** `results`, `limit` (selalu 20), `data: [FavoriteCharacter]`, terbaru dulu (bentuk `FavoriteCharacter` sama dengan `GET /favorites/characters`)
- **Error:** 400 username tidak valid, 403 "This profile is private", 404 "User not found", 429 pembatas laju (60 per menit per IP, dibagi dengan `GET /users/:username/favorites/anime` dan `GET /users/:username/anime`)
- **Catatan:** aturan privasi sama dengan favorit anime: profil publik terlihat semua orang; profil privat hanya pemilik (anonim, pengguna lain, dan pengikut mendapat 403).

#### `GET /users/:username/anime`

- **Auth:** opsional
- **Param:** `username` seperti di atas. Query opsional: `limit` (bilangan bulat 1-50, string angka murni; 0, 51, negatif, desimal, kosong, teks, atau diulang = 400 "Limit must be a whole number from 1 to 50"). Parameter lain diabaikan.
- **Sukses 200:** tanpa `limit`: `results`, `data: [PublicAnime]`, baris terbaru ditambahkan dulu (urutan sama dengan `GET /anime`), seluruh entri. Dengan `limit`: `results` (jumlah yang dikembalikan), `total` (jumlah SEMUA entri pengguna itu), `data` maks `limit` item, diurutkan terakhir DIPERBARUI dulu (`updatedAt DESC`, seri: baris terbaru ditambahkan dulu).
  `PublicAnime`: `{ externalId: number, title: string (romaji), imgUrl: string|null, type: "TV"|"Movie"|"OVA"|"ONA"|"Special"|"TV Short"|"Music", totalEpisodes: number, status: "watching"|"completed"|"dropped"|"plan to watch", episodesWatched: number, score: number|null, tier: "S"|"A"|"B"|"C"|"D"|null, rewatches: number, addedAt: string (ISO 8601), updatedAt: string (ISO 8601) }`
- **Error:** 400 username atau `limit` tidak valid, 403 "This profile is private", 404 "User not found", 429 pembatas laju (60 per menit per IP, dibagi dengan dua endpoint daftar profil lain)
- **Catatan:** `updatedAt` = waktu terakhir baris watchlist berubah (status, episode, skor, tier, catatan, rewatches). Menyimpan tanpa mengubah nilai tidak menggesernya. Baris lama dari migrasi 001 memakai waktu migrasi sebagai `updatedAt` sampai diubah. `total` hanya ada bila `limit` dikirim. Selain itu aturan privasi, error, dan batas laju tidak berubah; permintaan ber-`limit` dihitung di batas yang sama.

### Favorit Anime (semua endpoint di bawah wajib auth)

> Maksimum **10** anime favorit per user. Kunci favorit = `externalId` (ID AniList), bukan `anim_id`; favorit independen dari watchlist (menghapus salah satunya tidak memengaruhi yang lain).
> Saat ini endpoint hanya melayani pemilik sesi. Favorit pengguna lain dibaca lewat GET /users/:username/favorites/anime (mengikuti privasi profil).
> Bentuk objek `FavoriteAnime`:
> `{ externalId: number, title: string (romaji), imgUrl: string|null, type: "TV"|"Movie"|"OVA"|"ONA"|"Special"|"TV Short"|"Music", totalEpisodes: number, favoritedAt: string (ISO 8601) }`

#### `GET /favorites/anime`

- **Auth:** ya
- **Sukses 200:** `results`, `limit` (selalu 10), `data: [FavoriteAnime]`, terbaru dulu.
- **Error:** 401 belum login, 429 pembatas laju global
- **Catatan:** `title`, `imgUrl`, `type`, `totalEpisodes` diambil dari katalog (bukan dari AniList saat itu juga).

#### `PUT /favorites/anime/:externalId`

- **Auth:** ya (CSRF wajib)
- **Param:** `externalId` bilangan bulat positif, maks 2147483647 (selain itu 400)
- **Body:** tidak ada
- **Sukses 200:** `data: { externalId, isFavorite: true }`
- **Error:** 400 `externalId` tidak valid, 401 belum login, 403 Invalid CSRF token, 404 anime tidak ada di AniList (hanya bila baris katalog belum ada), 409 "You can have at most 10 favorite anime", 429 pembatas laju server (60 per 15 menit per user, dibagi dengan DELETE) atau AniList membatasi, 502 / 504 AniList gagal atau timeout (hanya bila baris katalog belum ada)
- **Catatan:** idempotent, bukan toggle. Urutan: bila sudah favorit, langsung 200 (tanpa menghitung ulang dan tanpa AniList). Bila belum favorit dan sudah 10, 409 tanpa memanggil AniList. Lainnya: katalog diisi server dari AniList dengan fungsi yang sama seperti `POST /anime` (hanya bila baris belum ada atau lebih tua dari 7 hari, penyegaran yang gagal pada baris yang sudah ada tidak menjadi error). Penghitungan akhir dilakukan di dalam transaksi dengan kunci per user, jadi permintaan paralel tidak bisa melewati batas. Tidak memengaruhi watchlist.

#### `DELETE /favorites/anime/:externalId`

- **Auth:** ya (CSRF wajib)
- **Param:** sama seperti PUT
- **Body:** tidak ada
- **Sukses 200:** `data: { externalId, isFavorite: false }`
- **Error:** 400 `externalId` tidak valid, 401 belum login, 403 Invalid CSRF token, 429 pembatas laju (dibagi dengan PUT)
- **Catatan:** idempotent: tetap 200 meski anime itu bukan favorit. Tidak pernah memanggil AniList.

### Favorit Karakter (semua endpoint di bawah wajib auth)

> Maksimum **20** karakter favorit per user. Kunci = `externalId` (ID karakter AniList). Metadata (nama, gambar) disimpan SERVER dari AniList ke katalog karakter bersama; klien hanya mengirim `externalId`. Favorit karakter independen dari favorit anime dan watchlist.
> Bentuk objek `FavoriteCharacter`:
> `{ externalId: number, name: { full: string, native: string|null }, image: { large: string }|null, favoritedAt: string (ISO 8601) }`

#### `GET /favorites/characters`

- **Auth:** ya
- **Sukses 200:** `results`, `limit` (selalu 20), `data: [FavoriteCharacter]`, terbaru dulu.
- **Error:** 401 belum login, 429 pembatas laju global
- **Catatan:** data diambil dari katalog (bukan dari AniList saat itu juga).

#### `POST /favorites/characters`

- **Auth:** ya (CSRF wajib)
- **Body** (strict, field lain ditolak 400 "Unknown field: ..."):

| Field        | Tipe   | Wajib | Aturan Zod                                                         |
| ------------ | ------ | ----- | ------------------------------------------------------------------ |
| `externalId` | number | ya    | bilangan bulat positif, maks 2147483647 (teks seperti "5" ditolak) |

- **Sukses 200:** `data: { externalId, isFavorite: true }`
- **Error:** 400 body tidak valid, 401 belum login, 403 Invalid CSRF token, 404 "Character not found on AniList" (hanya bila karakter belum ada di katalog), 409 "You can have at most 20 favorite characters", 429 pembatas laju server (60 per 15 menit per user, dibagi dengan DELETE) atau AniList membatasi, 502 / 504 AniList gagal atau timeout (hanya bila karakter belum ada di katalog)
- **Catatan:** idempotent, bukan toggle, selalu 200 (baru atau sudah favorit). Urutan: bila sudah favorit, langsung 200 (tanpa AniList). Bila belum dan sudah 20, 409 tanpa AniList. Lainnya: AniList dipanggil HANYA bila karakter belum ada di katalog; baris katalog yang sudah ada tidak disegarkan. Penghitungan akhir di dalam transaksi dengan kunci per user, jadi permintaan paralel tidak bisa melewati batas.

#### `DELETE /favorites/characters/:externalId`

- **Auth:** ya (CSRF wajib)
- **Param:** `externalId` bilangan bulat positif, maks 2147483647 (selain itu 400)
- **Body:** tidak ada
- **Sukses 200:** `data: { externalId, isFavorite: false }`
- **Error:** 400 `externalId` tidak valid, 401 belum login, 403 Invalid CSRF token, 429 pembatas laju (dibagi dengan POST)
- **Catatan:** idempotent: tetap 200 meski karakter itu bukan favorit. Tidak pernah memanggil AniList. Baris katalog tidak dihapus.

### Katalog AniList (publik, tanpa auth)

#### `GET /catalog/anime?q=<kata kunci>&page=<n>&filter=<kategori>`

- **Auth:** tidak
- **Query** (strict, parameter lain ditolak 400):
  - `q` (opsional, maks 100 karakter). Jika kosong, mengembalikan daftar top.
  - `page` (opsional, bilangan bulat 1-200, default 1). Daftar top (tanpa `q`) dibatasi maksimal halaman 10.
  - `filter` (opsional, default `all`): `all` `airing` `upcoming` `tv` `movie` `ova` `ona` `special` `popular` `favorited`. Nilai lain 400 "Filter is not valid". Diabaikan jika `q` ada.
- **Sukses 200:** `data: [ { id, title: { romaji, english, native }, episodes, format, status, averageScore, coverImage: { large }, genres: string[] (maks 3), season: string|null, seasonYear: number|null } ]`, `meta: { page, perPage, hasNextPage }`
- **Catatan:** Pemetaan filter di server: all/tv/movie/ova/ona/special/airing = skor tertinggi (airing: status RELEASING; format sesuai filter), upcoming = status NOT_YET_RELEASED urut popularitas, popular = popularitas, favorited = favorit. Konten dewasa dikecualikan di daftar top dan pencarian. Di halaman 10 daftar top, `meta.hasNextPage` selalu false. Field `genres`, `season`, `seasonYear` ditambahkan 2026-11-24; field lain dan `meta` tidak berubah.
- **Error:** 400 `q`, `page`, atau `filter` tidak valid (termasuk "The top list is limited to 10 pages"); parameter lain ditolak, 429 pembatas laju server (60 per menit per IP) atau AniList membatasi (pesan: 'AniList rate limit reached. Try again in N seconds', atau '... Try again shortly' bila AniList tidak memberi waktu), 502 AniList tidak bisa dihubungi, membalas status gagal selain 429 (termasuk 404), atau membalas error GraphQL, 504 AniList timeout

#### `GET /catalog/anime/featured`

- **Auth:** tidak
- **Query:** tidak ada. Parameter apa pun ditolak 400 (strict).
- **Sukses 200:** `data: [Featured]` (maks 8), tanpa `meta`.
  `Featured`: `{ id, title: { romaji, english, native }, bannerImage: string|null, coverImage: { extraLarge, large, color }, format, episodes, status, averageScore, genres: string[] (maks 3), season, seasonYear, description: string|null }`
- **Catatan:** diambil dari AniList (ANIME, status RELEASING, urut TRENDING_DESC, bukan dewasa, 16 item). Hanya item ber-banner yang dipertahankan; jika kurang dari 5, diisi item yang punya `coverImage.extraLarge` (bannerImage = null) sampai 8. `description` adalah teks biasa (tanpa HTML, entitas didecode, spasi dirapikan, maks 220 karakter, dipotong di batas kata dengan "..."), atau null jika kosong; render sebagai teks. Di-cache 30 menit (terpisah dari cache daftar). Timeout 10 detik. Rute ini sebelum `/catalog/anime/:id`.
- **Error:** 400 parameter apa pun ditolak, 429 pembatas laju server (60 per menit per IP) atau AniList membatasi (pesan: 'AniList rate limit reached. Try again in N seconds', atau '... Try again shortly' bila AniList tidak memberi waktu), 502 AniList tidak bisa dihubungi, membalas status gagal, atau membalas error GraphQL, 504 AniList timeout

#### `GET /catalog/anime/:id`

- **Auth:** tidak
- **Param:** `id` = ID AniList bilangan bulat positif, maks 2147483647.
- **Sukses 200:** `data: Media`. Field yang dikirim (tidak ada field lain):
  `{ id, title: { romaji, english, native }, description: string|null, episodes, duration, format, status, averageScore, genres: string[], season: "WINTER"|"SPRING"|"SUMMER"|"FALL"|null, seasonYear: number|null, source: string|null (mis. "LIGHT_NOVEL"), popularity: number|null, favourites: number|null, studios: { nodes: [ { id, name } ] } (hanya studio utama), externalLinks: [ { id, url, site, language: string|null, isDisabled: boolean|null } ], trailer: { id, site, thumbnail }|null, coverImage: { large, extraLarge, color: string|null }, bannerImage: string|null, startDate: { year, month, day }, endDate: { year, month, day }, relations: [Relation] }`.
  `Relation`: `{ externalId: number (ID AniList dari node itu: ID anime bila type "ANIME", ID manga bila type "MANGA"; kedua ID berasal dari ruang angka berbeda dan bisa sama), type: "ANIME"|"MANGA" (light novel = "MANGA" dengan format "NOVEL"), title: string (romaji; fallback english, native, "Unknown"), relationType: string (kode mentah AniList, mis. "PREQUEL", "SEQUEL", "PARENT", "ADAPTATION", "SIDE_STORY", "SPIN_OFF", "ALTERNATIVE", "OTHER"), format: string|null (kode mentah AniList, mis. "TV", "MOVIE", "MANGA", "NOVEL", "ONE_SHOT"), coverImage: { large: string }|null, status: string|null, seasonYear: number|null (selalu null untuk manga), startYear: number|null (tahun mulai tayang atau terbit) }`
- **Catatan:** `description` diminta sebagai teks (`asHtml: false`) tetapi tetap WAJIB disanitasi di frontend. `trailer.site` bisa `youtube`, `dailymotion`, atau lainnya; frontend hanya memakai dua yang pertama dan memvalidasi `id`. Semua URL dari AniList (`externalLinks`, `trailer.thumbnail`) harus divalidasi di frontend. Detail di-cache 5 menit. Timeout 10 detik, `relations` selalu ada (array; `[]` bila anime tidak punya relasi). Node bertipe ANIME dan MANGA ikut (light novel = MANGA berformat NOVEL), maks 30 item (dipotong setelah diurutkan), urutan: PREQUEL, SEQUEL, PARENT, ADAPTATION, SIDE_STORY, SPIN_OFF, ALTERNATIVE, lalu tipe lain; di dalam satu kelompok ANIME dulu, lalu MANGA, selebihnya urutan AniList. `relationType` dikirim apa adanya sebagai kode mentah; frontend yang menerjemahkannya ke label. `externalId` untuk type "ANIME" dapat dipakai langsung untuk tautan ke `/anime/:id`; untuk "MANGA" itu ID manga dan TIDAK boleh ditautkan ke `/anime/:id` (manga belum punya halaman Detail). Ikut cache detail 5 menit dan tidak menambah request ke AniList atau ke pembatas laju.
- **Error:** 400 ID bukan angka positif, 404 anime tidak ditemukan, 429 pembatas laju server (60 per menit per IP) atau AniList membatasi (pesan: 'AniList rate limit reached. Try again in N seconds', atau '... Try again shortly' bila AniList tidak memberi waktu), 502 AniList tidak bisa dihubungi, membalas status gagal selain 429 dan 404, atau membalas error GraphQL, 504 AniList timeout

#### `GET /catalog/anime/:id/characters?page=<n>&perPage=<n>`

- **Auth:** tidak
- **Param:** `id` = ID AniList, bilangan bulat positif, maks 2147483647 (selain itu 400)
- **Query** (strict, parameter lain ditolak 400):
  - `page` (opsional, bilangan bulat >= 1, default 1)
  - `perPage` (opsional, bilangan bulat 1-25, default 10)
- **Sukses 200:** `data: [Character]`, `meta: { page, perPage, hasNextPage, total: number|null }`
  `Character`: `{ id: number (ID karakter AniList), name: { full, native }, image: { large }|null, role: "MAIN"|"SUPPORTING"|"BACKGROUND", voiceActors: [ { id, name: { full, native }, image: { large }|null } ] }`
- **Catatan:** urutan dari AniList: `sort: [ROLE, RELEVANCE, ID]` (MAIN dulu). `voiceActors` hanya berisi pengisi suara berbahasa Jepang; karakter tanpa pengisi suara Jepang punya `[]`. Anime tanpa karakter: 200 dengan `data: []`. `Character.id` adalah ID karakter AniList dan menjadi kunci untuk favorit karakter (F2), jangan diubah. `meta.total` null bila AniList tidak mengirimnya. Di-cache 5 menit per kombinasi `id:page:perPage`. Timeout 10 detik. Rute ini memakai pembatas katalog yang sama dengan endpoint katalog lain.
- **Error:** 400 `id`, `page`, atau `perPage` tidak valid (parameter lain ditolak), 404 anime tidak ditemukan, 429 pembatas laju server (60 per menit per IP) atau AniList membatasi (pesan: 'AniList rate limit reached. Try again in N seconds', atau '... Try again shortly' bila AniList tidak memberi waktu), 502 AniList tidak bisa dihubungi, membalas status gagal selain 429 dan 404, atau membalas error GraphQL, 504 AniList timeout

### Post dan Like

> Post adalah teks biasa (1-1000 karakter) dan WAJIB dirender sebagai teks, bukan HTML. Visibilitas mengikuti privasi penulis: post penulis berprofil privat hanya terlihat oleh penulisnya (tamu, pengguna lain, dan pengikut tidak melihatnya, juga di tab Following). Menjadi privat langsung menyembunyikan post lama; kembali publik memunculkannya lagi.
> Bentuk objek `Post`:
> `{ id: number, content: string, createdAt: string (ISO 8601), author: { username: string, displayName: string (default = username), accent: "default"|"violet"|"teal"|"orange"|"pink"|"green", avatarUrl: string|null }, anime: { externalId: number, title: string (romaji), imgUrl: string|null, type: "TV"|"Movie"|"OVA"|"ONA"|"Special"|"TV Short"|"Music" }|null, likesCount: number, likedByMe: boolean, commentsCount: number, isOwner: boolean }`
> Daftar post (semua endpoint GET di bawah) memakai query `page` (bilangan bulat 1-1000, default 1) dan `limit` (bilangan bulat 1-50, default 20), terbaru dulu. Respons: `results`, `meta: { page, limit, hasNextPage }`, `data: [Post]`. Query strict: parameter lain, nilai tidak valid, atau parameter berulang = 400 ("Page must be a whole number from 1 to 1000" / "Limit must be a whole number from 1 to 50" / "Unknown parameter: ..."). Paginasi memakai offset, jadi post baru yang masuk saat pengguna menggulir bisa menggeser item antar halaman.
> commentsCount = jumlah komentar utama dan balasan yang TERLIHAT bagi pemanggil (komentar penulis berprofil privat hanya terhitung bagi penulisnya; balasan di bawah komentar tersembunyi ikut tidak terhitung).

#### `GET /posts`

- **Auth:** opsional (cookie valid mengisi `likedByMe` dan `isOwner`; tanpa cookie atau cookie tidak valid = tamu)
- **Sukses 200:** post dari penulis berprofil publik (atau belum punya baris profil) plus post milik pemanggil.
- **Error:** 400 query tidak valid, 429 pembatas laju global

#### `GET /posts/following`

- **Auth:** ya
- **Sukses 200:** post dari pengguna yang diikuti (hanya yang profilnya publik) plus post milik sendiri.
- **Error:** 400 query tidak valid, 401 belum login, 429 pembatas laju global

#### `POST /posts`

- **Auth:** ya (CSRF wajib)
- **Body** (strict, field lain ditolak 400):

| Field             | Tipe   | Wajib | Aturan Zod                                             |
| ----------------- | ------ | ----- | ------------------------------------------------------ |
| `content`         | string | ya    | trim, 1-1000 karakter                                  |
| `animeExternalId` | number | tidak | bilangan bulat positif, maks 2147483647 (null ditolak) |

- **Sukses 201:** `data: Post`
- **Error:** 400 validasi gagal, 401 belum login, 403 Invalid CSRF token, 404 anime tidak ada di AniList (hanya bila baris katalog belum ada), 429 pembatas laju server (10 per 15 menit per user) atau AniList membatasi, 502 / 504 AniList gagal atau timeout (hanya bila baris katalog belum ada)
- **Catatan:** `animeExternalId` = ID AniList. Katalog diisi SERVER dengan fungsi yang sama seperti `POST /anime` (hanya bila baris belum ada atau lebih tua dari 7 hari; penyegaran yang gagal pada baris yang sudah ada tidak menjadi error). Post tidak dibuat bila pengisian katalog gagal. Tidak memengaruhi watchlist atau favorit.

#### `DELETE /posts/:id`

- **Auth:** ya (CSRF wajib)
- **Param:** `id` bilangan bulat positif, maks 4294967295 (selain itu 400)
- **Sukses 200:** `data: { id, deleted: true }`. Like pada post ikut terhapus.
- **Error:** 400 `id` tidak valid, 401 belum login, 403 "You can only delete your own posts" (post terlihat tetapi bukan milik pemanggil), 403 Invalid CSRF token, 404 "Post not found" (tidak ada atau tidak boleh dilihat pemanggil)
- **Catatan:** BUKAN idempotent: menghapus post yang sudah terhapus = 404.

#### `POST /posts/:id/like`

- **Auth:** ya (CSRF wajib)
- **Param:** sama seperti DELETE post
- **Body:** tidak ada
- **Sukses 200:** `data: { postId, isLiked: true, likesCount }`
- **Error:** 400 `id` tidak valid, 401 belum login, 403 Invalid CSRF token, 404 "Post not found" (tidak ada atau tidak boleh dilihat, mis. penulis berprofil privat), 429 pembatas laju (60 per 15 menit per user, dibagi dengan DELETE)
- **Catatan:** idempotent, bukan toggle. Menyukai post sendiri diperbolehkan.

#### `DELETE /posts/:id/like`

- **Auth:** ya (CSRF wajib)
- **Param / Body:** sama seperti POST like
- **Sukses 200:** `data: { postId, isLiked: false, likesCount }`
- **Error:** sama seperti POST like
- **Catatan:** idempotent: tetap 200 meski belum pernah menyukai.

#### `GET /users/:username/posts`

- **Auth:** opsional
- **Param:** `username` string, trim, 3-50 karakter. Query `page` dan `limit` seperti di atas.
- **Sukses 200:** `results`, `meta`, `data: [Post]` milik pengguna itu, terbaru dulu.
- **Error:** 400 username atau query tidak valid, 403 "This profile is private", 404 "User not found", 429 pembatas laju (60 per menit per IP, dibagi dengan tiga endpoint daftar profil lain)
- **Catatan:** aturan privasi sama dengan favorit: profil publik terlihat semua orang; profil privat hanya pemilik (tamu, pengguna lain, dan pengikut mendapat 403).

### Komentar

> Komentar adalah teks biasa (1-500 karakter) dan WAJIB dirender sebagai teks, bukan HTML. Satu tingkat balasan: balasan hanya boleh untuk komentar utama. Visibilitas: post yang tidak terlihat (penulis berprofil privat, bukan pemanggil) = 404 di semua endpoint komentar. Komentar penulis berprofil privat hanya terlihat oleh penulisnya; balasan di bawah komentar yang tersembunyi ikut tersembunyi. Menjadi privat atau publik berlaku langsung pada komentar lama.
> Bentuk objek `Comment`:
> `{ id: number, postId: number, parentCommentId: number|null (null = komentar utama), content: string, createdAt: string (ISO 8601), author: { username: string, displayName: string (default = username), accent: "default"|"violet"|"teal"|"orange"|"pink"|"green" }, isOwner: boolean, canDelete: boolean (true bila pemanggil penulis komentar atau pemilik post), replies: [Comment] (selalu ada; hanya komentar utama yang berisi, balasan selalu []) }`

#### `GET /posts/:id/comments`

- **Auth:** opsional (cookie valid mengisi `isOwner` dan `canDelete`; tanpa cookie atau cookie tidak valid = tamu)
- **Param:** `id` bilangan bulat positif, maks 4294967295 (selain itu 400)
- **Query** (strict): `page` (1-1000, default 1), `limit` (1-50, default 20). Pesan sama seperti daftar post.
- **Sukses 200:** `results` (jumlah komentar utama di halaman ini), `meta: { page, limit, hasNextPage }`, `data: [Comment]`, komentar utama TERLAMA dulu. Tiap komentar utama memuat SEMUA balasannya yang terlihat (maks 50), terlama dulu. Paginasi hanya menghitung komentar utama.
- **Error:** 400 id atau query tidak valid, 404 "Post not found" (tidak ada atau tidak boleh dilihat), 429 pembatas laju global

#### `POST /posts/:id/comments`

- **Auth:** ya (CSRF wajib)
- **Param:** sama seperti GET
- **Body** (strict, field lain ditolak 400):

| Field             | Tipe   | Wajib | Aturan Zod                                                                 |
| ----------------- | ------ | ----- | -------------------------------------------------------------------------- |
| `content`         | string | ya    | trim, 1-500 karakter                                                       |
| `parentCommentId` | number | tidak | bilangan bulat positif, maks 4294967295 (null ditolak). Isi untuk membalas |

- **Sukses 201:** `data: Comment` (`replies: []`)
- **Error:** 400 validasi gagal, 400 "Parent comment does not belong to this post", 400 "You cannot reply to a reply", 401 belum login, 403 Invalid CSRF token, 404 "Post not found", 404 "Comment not found" (induk tidak ada atau tidak terlihat pemanggil), 409 "A comment can have at most 50 replies", 429 pembatas laju (20 per 15 menit per user)
- **Catatan:** batas 50 balasan dijaga di dalam transaksi, jadi request paralel tidak bisa melewatinya. Semua balasan dihitung, termasuk yang tersembunyi dari pemanggil. Menyukai atau mengomentari post sendiri diperbolehkan.

#### `DELETE /posts/:id/comments/:commentId`

- **Auth:** ya (CSRF wajib)
- **Param:** `id` dan `commentId` bilangan bulat positif, maks 4294967295 (selain itu 400)
- **Sukses 200:** `data: { id, deleted: true }`. Jika komentar utama dihapus, semua balasannya ikut terhapus.
- **Error:** 400 param tidak valid, 401 belum login, 403 "You can only delete your own comments or comments on your own posts", 403 Invalid CSRF token, 404 "Post not found", 404 "Comment not found" (tidak ada, bukan dari post ini, atau tidak terlihat pemanggil)
- **Catatan:** boleh dilakukan penulis komentar atau pemilik post. BUKAN idempotent: menghapus komentar yang sudah terhapus = 404. Komentar penulis privat tidak terlihat oleh pemilik post, jadi tidak bisa dihapusnya (404).

### Health

#### `GET /health`

- **Auth:** tidak
- **Sukses 200:** `{ "status": "ok" }` (tanpa `data`)
- **Catatan:** tidak menyentuh database dan tidak kena pembatas laju.

Semua respons `/api/*` memakai header `Cache-Control: no-store`.

---

## 3. Endpoint Rencana (dari PRD, belum ada)

| Method | Path (PRD)                   | Fase | Catatan                            |
| ------ | ---------------------------- | ---- | ---------------------------------- |
| GET    | `/catalog/anime/:id/reviews` | 4    | review per anime (id = ID AniList) |
| POST   | `/reviews`                   | 4    | tulis atau ubah review             |

**Keputusan (2026-11-16):** path di kode dipertahankan (`/anime`, `/catalog/anime`, `/auth/profile`); PRD disesuaikan dengan kode.

---

## 4. Template Endpoint Baru (salin saat menambah)

```
#### `METHOD /path/:param`
- **Auth:** ya / tidak (role jika perlu)
- **Param / Query:** nama, tipe, keterangan
- **Body:**

| Field | Tipe | Wajib | Aturan Zod / default |
| ----- | ---- | ----- | -------------------- |
| ...   | ...  | ...   | ...                  |

- **Sukses [kode]:** `data: { ... }`
- **Error:** [kode] kondisi
- **Catatan:** efek samping, batas, hal yang perlu diketahui frontend
```

## 5. Log Perubahan

- 2026-11-01: File dibuat, diisi dari kode saat ini.
- 2026-11-02: Katalog AniList: tambah cache 5 menit, timeout 10 detik, error 400/429/502/504.
- 2026-11-03: Auth: validasi Zod (strict) pada register dan login.
- 2026-11-04: Watchlist: validasi Zod (strict) pada param anim_id, POST, PUT. type tidak peka huruf besar/kecil.
- 2026-11-05: Register: nama duplikat kini 400 "Name is already taken" (dulu 500). PUT: completed dengan teps 0 mempertahankan eps. PATCH increment: tidak lagi 500 untuk anime completed dengan total 0.
- 2026-11-05: Watchlist beralih ke tabel anime_catalog + user_anime (bentuk response tidak berubah). type menerima TV Short dan Music (TV_SHORT dinormalisasi). score boleh desimal (1-10, maks 1 desimal). PUT pada ID tidak ada kini selalu 404.
- 2026-11-07: Katalog AniList: tambah query `page`, 48 judul per halaman, field `meta` { page, perPage, hasNextPage }. Daftar top maks 10 halaman. Sebelumnya search 20 hasil dan top 50 hasil tanpa halaman.
- 2026-11-07: Katalog AniList: tambah query filter (10 kategori) untuk daftar top.
- 2026-11-09: Kode disesuaikan dengan kontrak: error 4xx kini bernilai status "error" (dulu "fail"), dan POST /auth/register mengembalikan us_id (dulu hilang).
- 2026-11-10: Katalog AniList: pencarian (q) kini mengecualikan konten dewasa. Status gagal dari AniList selain 429 menjadi 502 (pada detail, 404 tetap 404; pada pencarian dan daftar top, 404 menjadi 502).
- 2026-11-11: POST /anime: katalog diisi server dari AniList; title, imgUrl, totalEps, type deprecated dan diabaikan; externalId maks 2147483647; error baru 404/429/502/504 dari AniList. PUT /anime/:anim_id: teps deprecated dan diabaikan, total episode dari katalog, eps melebihi total katalog 400.
- 2026-11-11: POST /anime dan PUT /anime/:anim_id: title, imgUrl, totalEps, type (POST) dan teps (PUT) tidak lagi deprecated tetapi ditolak 400 dengan pesan yang menyebut nama field.
- 2026-11-12: Auth cookie (13A, tahap tambah): login mengatur cookie access_token (HttpOnly) dan csrf_token; endpoint terproteksi menerima Bearer ATAU cookie; request ber-cookie yang mengubah data wajib header X-CSRF-Token (403 jika salah); POST /auth/logout baru; CORS memakai daftar origin dengan credentials. Bearer masih diterima sementara.
- 2026-11-13: Auth cookie (13C, tahap hapus): Bearer dihapus (header Authorization diabaikan, tanpa cookie: 401); CSRF wajib untuk semua mutasi terautentikasi; login tidak lagi mengembalikan token di body (hanya `data: { user }`); Authorization dihapus dari header CORS yang diizinkan.
- 2026-11-14: Pembatasan laju: 429 dari server (global 600/15 mnt, login gagal 5/15 mnt per IP+email dan 30/15 mnt per IP, register 10/60 mnt, katalog 60/mnt, POST /anime 30/15 mnt per user), header Retry-After dan `RateLimit-*`. Perilaku endpoint lain tidak berubah.
- 2026-11-19: Users (Phase 2A): GET /users/:username (auth opsional), PUT /users/profile (30/15 menit per user). Register: nama baru wajib cocok regex `^[A-Za-z0-9][A-Za-z0-9_.-]{2,49}$`. Pada tabel "Endpoint Rencana", `/users/:username` dan `/users/profile` dihapus (sudah ada); follow memakai `/users/:username/follow` (2B), bukan `:id`.
- 2026-11-19: Users (Phase 2B): POST dan DELETE /users/:username/follow (idempotent, auth + CSRF, 60/15 menit per user bersama). GET /users/:username dan respons PUT /users/profile menambah followersCount, followingCount, isFollowing. Bentuk field lain tidak berubah.
- 2026-11-24: Katalog (D3A): GET /catalog/anime/featured (publik, tanpa parameter, maks 8 item, cache 30 menit, description teks biasa). GET /catalog/anime menambah field per item: genres (maks 3), season, seasonYear. Kontrak lain tidak berubah.
- 2026-11-25: Watchlist (T1): `anim_title` kini romaji (fallback english, lalu native), sebelumnya english dahulu. Bentuk objek `Anime` dan endpoint lain tidak berubah.
- 2026-11-26: L2A: semua pesan server diterjemahkan ke bahasa Inggris (teks saja). Pesan batas laju memakai detik bila sisa waktu < 60 detik. Kode status, field, dan struktur tidak berubah.
- 2026-12-01: Watchlist (W1): objek `Anime` bertambah `anim_rewatches` (number, 0-999, default 0) di GET list, GET detail, POST, PUT, PATCH. PUT /anime/:anim_id menerima `rewatches` opsional (bila tidak dikirim, nilai tersimpan tidak berubah). POST /anime tetap menolak `rewatches`. Kontrak lain tidak berubah.
- 2026-12-05: Favorit anime (F1A): GET /favorites/anime, PUT dan DELETE /favorites/anime/:externalId (auth + CSRF, idempotent, maks 10 favorit per user, 409 bila penuh, pembatas laju 60/15 menit per user bersama untuk PUT dan DELETE). Kontrak lain tidak berubah.
- 2026-12-05: Profil (D6A): objek `Profile` bertambah `accent` (kunci aksen, "default" bila belum diatur). PUT /users/profile menerima `accent` opsional (bila tidak dikirim, nilai tersimpan tidak berubah). Endpoint baru GET /users/:username/favorites/anime dan GET /users/:username/anime (auth opsional, 403 "This profile is private" untuk profil privat bila pemanggil bukan pemilik, pembatas laju 60/menit per IP bersama). Kontrak lain tidak berubah.
- 2026-12-07: PUT /users/profile: displayName maks 20 karakter (sebelumnya 100). Nilai lama yang lebih panjang tetap diterima bila tidak diubah, jadi perubahan lain (mis. accent) tidak gagal. Kontrak lain tidak berubah.
- 2026-12-08: Katalog (D4B-1): `GET /catalog/anime/:id` kini mengirim juga `season`, `seasonYear`, `source`, `popularity`, `favourites`, `studios`, `externalLinks`, `trailer`, dan `coverImage.color` (sebelumnya tidak diminta ke AniList, sehingga sidebar Detail tampil "-"). Endpoint baru `GET /catalog/anime/:id/characters` (publik, `page`, `perPage` 1-25, pengisi suara Jepang, cache 5 menit, memakai pembatas katalog). Perbaikan dokumen: baris Error `GET /catalog/anime` dan `/featured`, titik ganda di Catatan. Kontrak lain tidak berubah.
- 2026-12-09: Favorit karakter (F2A): GET /favorites/characters, POST /favorites/characters (body `{ externalId }`), DELETE /favorites/characters/:externalId (auth + CSRF, idempotent, maks 20 favorit per user, 409 bila penuh, katalog karakter diisi server dari AniList hanya saat belum ada, pembatas laju 60/15 menit per user bersama untuk POST dan DELETE). Endpoint baru GET /users/:username/favorites/characters (auth opsional, privasi sama dengan favorit anime); pembatas laju `userLists` kini dibagi tiga endpoint. Kontrak lain tidak berubah.
- 2026-12-10: Profil (D6C-1): `GET /users/:username/anime` menerima `limit` opsional (1-50, 400 bila tidak valid); dengan `limit`, urutan = terakhir diperbarui dulu dan respons menambah `total`. Semua item menambah `updatedAt` (ISO 8601). Respons tanpa `limit` tidak berubah selain field `updatedAt`.
- 2026-12-16: L3: di production, error tak terduga (500) mengembalikan message "Internal server error" tanpa stack; pesan 4xx, 502, dan 504 tidak berubah. Di luar production perilaku tidak berubah. Struktur respons dan kode status tidak berubah.
- 2026-12-16: Post dan like (P3A): GET /posts (auth opsional), GET /posts/following, POST /posts, DELETE /posts/:id, POST dan DELETE /posts/:id/like (idempotent, bukan toggle seperti rencana awal PRD), GET /users/:username/posts (privasi seperti favorit). Pembatas laju baru: buat post 10/15 menit per user; like dan unlike 60/15 menit per user (bersama); `userLists` kini dibagi empat endpoint. Body JSON rusak kini 400 dengan `status` "error" (sebelumnya `status` berupa angka 400) dan pesan "Request body is not valid JSON". Kontrak lain tidak berubah.
- 2026-12-17: Komentar (P3B): GET, POST /posts/:id/comments dan DELETE /posts/:id/comments/:commentId (satu tingkat balasan, maks 50 balasan per komentar, teks biasa 1-500 karakter). Objek `Post` bertambah `commentsCount`. Pembatas laju baru: buat komentar 20/15 menit per user. Kontrak lain tidak berubah.
- 2026-12-18: Gambar profil (P3E-1): PUT dan DELETE /users/profile/avatar dan /banner (multipart, file di memori, JPG/PNG/WebP dicek dari isi, avatar maks 2 MB, banner maks 4 MB, 413 bila terlalu besar, 503 bila Cloudinary tidak dikonfigurasi, pembatas laju 10/15 menit per user bersama untuk keempat endpoint). Objek `Profile` bertambah `avatarUrl` dan `bannerUrl`; `author` pada `Post` dan `Comment` bertambah `avatarUrl`. Kode status 413 dan 503 dipakai. Kontrak lain tidak berubah.
- 2026-12-19: Katalog (R1): `GET /catalog/anime/:id` menambah field `relations` (array `Relation`, maks 20, hanya ANIME, terurut menurut jenis relasi; `[]` bila kosong). Tanpa endpoint baru dan tanpa perubahan pembatas laju. Field lain tidak berubah.
- 2026-12-20: Katalog (R3): `relations` pada `GET /catalog/anime/:id` kini mencakup node MANGA (termasuk light novel, format NOVEL), batas naik dari 20 menjadi 30, urutan menambah ADAPTATION (setelah PARENT) dan ANIME sebelum MANGA dalam satu kelompok. Item `Relation` bertambah `type` dan `startYear`; field lama tidak berubah. Tanpa endpoint baru dan tanpa perubahan pembatas laju.
- 2026-12-20: Pengguna (U1): GET /users (tamu, `q` maks 30 karakter, `page`, `limit` maks 48, hanya profil publik, urut pengikut terbanyak). Pembatas laju `userLists` kini dibagi lima endpoint. Kontrak lain tidak berubah.
- 2026-12-21: Sesi (AV1): user pada POST /auth/login dan userInfo pada GET /auth/profile bertambah `avatarUrl` (string|null). POST /auth/register menambah `avatarUrl: null`. Field lama, endpoint, dan pembatas laju tidak berubah.
- 2026-12-22: H1-BE: tambah GET /health dan header no-store. Kontrak lain tidak berubah.
