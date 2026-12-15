# Product Requirement Document (PRD) — AniSphere

**Project Name:** AniSphere (Formerly _MyAnimeWatchList_)  
**Version:** 2.0.3 (Refactoring & Community Integration)  
**Status:** Active Draft  
**Target Architecture:** Modular Monolith (Express.js) + Feature-Based React Frontend

---

## 1. Project Overview & Architectural Vision

### 1.1 Core Concept

**AniSphere** is a hybrid **Anime Watchlist Tracker & Social Community Platform**. It bridges personal episode/anime tracking with community interaction, allowing anime fans to discuss, review, share thoughts, and build connections around their favorite series.

### 1.2 Core Architectural Decisions

1. **Primary Concept:** Hybrid (Anime Tracker + Social Community)
2. **Community Model:** Open Community Feed with anime-specific discussion threads.
3. **Development Strategy:** **Phased Refactoring** — Retain existing React 19 + Express setup while restructuring database schemas, decoupling anime catalog data from user watchlists, and introducing domain-driven features incrementally.
4. **Tech Stack:** Frontend: React 19, Vite, Tailwind CSS. Backend: Node.js, Express, MySQL. External anime API: AniList only (Jikan is not used).

---

## 2. Technical Audit & Refactoring Requirements (Phase 0 Fixes)

Before implementing community features, the following foundational issues in `project-akhir-blk-main` must be resolved:

### 2.1 Critical Fixes Checklist

- [x] **Dual `AuthProvider` Bug:** Remove duplicate `AuthProvider` wrapping in `App.jsx`. Retain single wrapper at `main.jsx`.
- [x] **Hardcoded API URLs:** Replace hardcoded `"http://localhost:3000/api"` in `frontend/src/services/api.js` with Vite environment variable `import.meta.env.VITE_API_URL`.
- [x] **JWT Storage & Auth:** Transition JWT storage from `localStorage` to **HttpOnly, Secure, SameSite Cookies** with CSRF protection mechanisms.
- [x] **Backend Input Validation:** Introduce **Zod** or **Joi** middleware across all POST/PUT routes (validate email formats, string lengths, score boundaries 1-10, episode counts, and enum statuses).
- [x] **HTML Sanitization:** Replace raw `dangerouslySetInnerHTML` in `AnimeDetail.jsx` with `DOMPurify.sanitize()` or direct plain-text rendering to mitigate XSS risks from external AniList API payloads.
- [x] **Database Migration Safety:** Remove `DROP DATABASE` directives from `project_akhir_blk.sql`. Implement a structured SQL migration script workflow (Schema Creation -> Data Migration -> Seeders).
- [x] **AniList API Integration:** AniList is the single external anime API. Remove all Jikan code (controller, service, routes). Standardize the AniList handler with request timeouts, rate-limit handling, and search query caching.
- [x] **Backend Test Runner:** Configure Vitest/Supertest inside `backend/package.json`.
- [x] **Rate Limiting:** Batasi laju request di login (per IP+email dan per IP, hanya percobaan gagal yang dihitung), register, katalog, dan POST /anime (per user). Respons 429 berbahasa Indonesia dengan header Retry-After.

---

### 2.2 UX Fixes & Enhancements (Phase 0)

- [x] **Login state:** setelah login, navbar (status user) dan tab MyList langsung muncul tanpa refresh. Kontrak: respons login memakai `data.user`.
- [x] **Navigasi kembali:** kata kunci pencarian disimpan di URL (`/?q=...`) sehingga tombol Back mengembalikan hasil pencarian, bukan daftar top anime.
- [x] **Pagination katalog:** 48 anime per halaman (1 request AniList per halaman) dengan tombol Sebelumnya / Berikutnya dan penanda halaman. Nomor halaman disimpan di URL (`?page=`).
- [x] **Filter katalog Home:** tab kategori di atas daftar anime (All Anime, Top Airing, Top Upcoming, Top TV Series, Top Movies, Top OVAs, Top ONAs, Top Specials, Most Popular, Most Favorited). Pilihan disimpan di URL (`?filter=`), memakai pagination yang sama, dan dipetakan di server ke parameter AniList (format, status, urutan).

---

## 3. Database Schema & Architecture

### 3.1 Relational Architecture Concept

The current `animes` table blends master anime data with user progress. We decouple this into `anime_catalog` (cached master data) and `user_anime` (user-specific watchlist state).

**Catatan skema aktual:** tabel `users` mempertahankan nama kolom lama (`us_id`, `us_name`, `us_email`, `us_password`, `us_created_at`). Pada draf SQL di bawah, setiap `users(id)` dibaca sebagai `users(us_id)`, dan kolom foreign key ke users wajib bertipe `INT UNSIGNED`. Skema `anime_catalog` dan `user_anime` yang sebenarnya ada di `backend/src/db/migrations/001_create_anime_catalog_and_user_anime.sql` dan menggantikan draf di bawah. Perbedaannya:

- `anime_catalog`: `external_id` INT UNSIGNED, kolom tambahan `anim_type` (TV, Movie, OVA, ONA, Special, TV Short, Music), kolom `synced_at` (penyegaran dari AniList), diisi server dari AniList, bukan dari klien.
- `user_anime`: status memakai spasi (`'plan to watch'`, `'on hold'`), `score` DECIMAL(3,1) dengan CHECK 1-10 dan boleh NULL, `tier` ENUM('S','A','B','C','D'), ada kolom `created_at`, dan `id` sama dengan `anim_id` lama.
- `user_profiles` dan `follows`: kolom user memakai `INT UNSIGNED` yang merujuk `users(us_id)`; `follows` punya CHECK (follower_id <> following_id). Avatar dan banner belum bisa diubah (Phase 3).
- user_anime.rewatches (INT UNSIGNED, default 0) dan tabel user_favorite_anime.

```
[USERS] 1 ─── 1 [USER_PROFILES]
  │
  ├── 1 ─── N [USER_ANIME] N ─── 1 [ANIME_CATALOG]
  ├── 1 ─── N [POSTS] 1 ─── N [POST_IMAGES]
  │             │
  │             ├── 1 ─── N [COMMENTS] (Self-referential parent_comment_id)
  │             └── 1 ─── N [POST_LIKES]
  ├── 1 ─── N [REVIEWS] N ─── 1 [ANIME_CATALOG]
  ├── 1 ─── N [FOLLOWS] (Follower / Following)
  └── 1 ─── N [NOTIFICATIONS]
```

### 3.2 SQL Schema Specification (MySQL 8.0)

```sql

-- COMMUNITY FEED & INTERACTION
CREATE TABLE IF NOT EXISTS posts (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  anime_id INT NULL, -- Optional link to specific anime
  content TEXT NOT NULL,
  is_spoiler BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (anime_id) REFERENCES anime_catalog(id) ON DELETE SET NULL
);

CREATE TABLE IF NOT EXISTS post_images (
  id INT AUTO_INCREMENT PRIMARY KEY,
  post_id INT NOT NULL,
  image_url VARCHAR(500) NOT NULL,
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS comments (
  id INT AUTO_INCREMENT PRIMARY KEY,
  post_id INT NOT NULL,
  user_id INT NOT NULL,
  parent_comment_id INT NULL,
  content TEXT NOT NULL,
  is_spoiler BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (parent_comment_id) REFERENCES comments(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS post_likes (
  user_id INT NOT NULL,
  post_id INT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, post_id),
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (post_id) REFERENCES posts(id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS reviews (
  id INT AUTO_INCREMENT PRIMARY KEY,
  user_id INT NOT NULL,
  anime_id INT NOT NULL,
  rating DECIMAL(3,1) NOT NULL,
  summary VARCHAR(255),
  content TEXT NOT NULL,
  contains_spoilers BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (anime_id) REFERENCES anime_catalog(id) ON DELETE CASCADE,
  UNIQUE KEY unique_user_anime_review (user_id, anime_id)
);

CREATE TABLE IF NOT EXISTS notifications (
  id INT AUTO_INCREMENT PRIMARY KEY,
  recipient_id INT NOT NULL,
  sender_id INT NOT NULL,
  type ENUM('like', 'comment', 'follow', 'reply') NOT NULL,
  entity_id INT NULL,
  is_read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (recipient_id) REFERENCES users(id) ON DELETE CASCADE,
  FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE
);
```

---

## 4. Software Architecture Specifications

### 4.1 Backend Structure (Modular Monolith)

```
backend/
├── src/
│   ├── config/              # Environment, CORS, DB connections
│   ├── middlewares/         # Auth, Zod Validation, Error Handler, Rate Limiter
│   ├── integrations/        # AniList API client with timeout & cache
│   ├── modules/             # Feature Modules
│   │   ├── auth/            # Controllers, Services, Models, Routes, Validators
│   │   ├── users/           # User profile & social follow
│   │   ├── anime/           # Catalog routes & caching (AniList client ada di integrations/).
│   │   ├── watchlist/       # Personal tracking & status
│   │   ├── posts/           # Community feed & likes
│   │   ├── comments/        # Nested commenting logic
│   │   ├── reviews/         # Long-form anime reviews
│   │   └── notifications/   # User alert feeds
│   ├── utils/               # Logger, token signers, response helpers
│   └── app.mjs              # Express initialization
└── index.mjs
```

### 4.2 Frontend Structure (Feature-Based Domain Layout)

```
frontend/src/
├── components/              # Global reusable UI (Button, Modal, Navbar, Input)
├── layouts/                 # AppLayout, AuthLayout
├── features/                # Domain-specific components, hooks, & state
│   ├── auth/
│   ├── anime/               # Catalog, Details, Search
│   ├── watchlist/           # List view, status badges, episode incrementor
│   ├── community/           # PostCard, Feed, CreatePostModal
│   ├── discussion/          # Anime-specific threads
│   ├── reviews/             # Review Form & Card
│   └── profile/             # User stats, headers, follow buttons
├── services/                # Axios instance & unified API methods
├── context/                 # Global contexts (AuthContext, ThemeContext)
├── hooks/                   # Shared custom React hooks
└── pages/                   # Top-level routes (Home, Feed, AnimeDetail, Profile)
```

---

## 5. API Endpoint Specifications

### Auth & User Management

- `POST /api/auth/register` — Create user account
- `POST /api/auth/login` — Authenticate & set HttpOnly cookie
- `POST /api/auth/logout` — Clear auth cookie
- `GET /api/auth/profile` — Fetch active session user profile

### Profiles & Social Relationships

- `GET /api/users/:username` — Fetch public profile & tracking stats
- `PUT /api/users/profile` — Update display name, bio, privacy (avatar dan banner: Phase 3).
- `POST /api/users/:username/follow` — Follow (idempotent)
- `DELETE /api/users/:username/follow` — Unfollow (idempotent)
- `PUT /api/favorites/anime/:externalId` — Add favorite anime (idempotent, max 10)
- `DELETE /api/favorites/anime/:externalId` — Remove favorite anime (idempotent)
- `GET /api/favorites/anime` — List my favorite anime
- `GET /api/users/:username/favorites/anime` — Favorite anime of a profile (respects privacy)
- `GET /api/users/:username/anime` — Public anime list of a profile (respects privacy)
- `GET /api/favorites/characters`, `POST /api/favorites/characters`, `DELETE /api/favorites/characters/:externalId` — Favorite characters (idempotent, max 20)
- `GET /api/users/:username/favorites/characters` — Favorite characters of a profile (respects privacy)

### Anime Catalog & Watchlist

- `GET /api/catalog/anime?q=&page=&filter=` — Katalog AniList (pencarian, daftar top, filter) + cache
- `GET /api/catalog/anime/:id` — Detail dari AniList + cache
- `GET /api/anime` — Fetch personal watchlist
- `POST /api/anime` — Add watchlist
- `PUT /api/anime/:anim_id`
- `PATCH /api/anime/:anim_id/increment`
- `DELETE /api/anime/:anim_id`

### Community Feed & Discussions

- `GET /api/posts?page=1&limit=20` — Paginated chronological feed
- `POST /api/posts` — Create a feed post (with optional anime linkage)
- `POST /api/posts/:id/like` — Toggle like on post
- `GET /api/posts/:id/comments` — Fetch thread comments
- `POST /api/posts/:id/comments` — Add comment or reply

### Reviews

- `GET /api/catalog/anime/:id/reviews` — (id = ID AniList) Get user reviews for a specific anime
- `POST /api/reviews` — Write/Edit long-form anime review

---

## 6. Development Roadmap & Implementation Steps

### Phase 1: Security, Hygiene & Database Refactoring (butir 1-5 selesai 2026-11-13)

1. Fix duplicate `AuthProvider` in frontend.
2. Setup environment variables (`VITE_API_URL`, DB secrets).
3. Implement Zod request validation middleware on Express routes.
4. Execute DB migration scripts to separate `anime_catalog` from `user_anime`.
5. Implement HttpOnly Cookie authentication flow.
6. Rate limiting pada login, register, katalog, dan POST /anime. (selesai)

### Phase 2: User Profiles & Social Graph

1. Implement User Profile schema and endpoints.
2. Build Profile page UI with stats summary (total watched, episodes, score distribution).
3. Implement Follow/Unfollow API and action controls on profile pages.

### Phase 2.5: Favorites

1. Total rewatches pada user_anime (W1, selesai).
2. Favorites: tabel user_favorites, /api/favorites (F1).

### Phase 3: Community Feed Implementation

1. Construct `posts`, `post_images`, `comments`, and `post_likes` backend modules.
2. Build `Community Feed` UI page with `CreatePostModal` and `PostCard`.
3. Add spoiler toggles and image upload support (Cloudinary/Storage).
4. Implement comment thread components supporting replies via `parent_comment_id`.

### Phase 4: Anime Discussion & Reviews Integration

1. Extend `AnimeDetail` page to include tabs: Overview, Reviews, Discussions, Watchers.
2. Implement Anime Review creation and rating components.
3. Link feed posts specifically to an `anime_id` for targeted discussions.

### Phase 5: Notifications & Optimization

1. Build notification polling / query endpoint for likes, comments, and follows.
2. Implement SQL query optimizations, pagination on feeds, and backend indexing.

---

## 7. Guidelines for AI Assistants

When assisting on this repository, all AI agents must strictly adhere to the following rules:

1. **Preserve Authentic Code Base Structure:** Do not rewrite whole modules from scratch unless requested. Refactor existing code cleanly.
2. **Modular Monolith Integrity:** Always place new backend logic within `backend/src/modules/<feature_name>/` adhering to controller-service-model separation.
3. **Feature-Based Frontend Design:** Place new React components inside `frontend/src/features/<feature_name>/`.
4. **Validation First:** Ensure every new POST/PUT endpoint is guarded by a Zod schema before processing logic.
5. **Database Safety:** Jangan menjalankan DROP TABLE, DROP DATABASE, atau TRUNCATE di migrasi. Tabel lama dipensiunkan dengan RENAME (mis. animes -> animes_legacy); tabel pensiunan di-DROP manual di luar runner setelah backup. DROP PROCEDURE, FUNCTION, atau VIEW (objek tanpa data) boleh di migrasi. Penghapusan akhir tabel yang sudah di-rename dilakukan SEKALI secara manual di luar runner migrasi, setelah backup dan masa tunggu 30 hari, dan dicatat di PROGRESS.md. Selalu sediakan langkah migrasi yang kompatibel mundur.
6. **Single External API:** AniList is the only external anime API. Do not add or reintroduce Jikan.
7. **Skema Lewat Migrasi:** Setiap perubahan skema database ditulis sebagai file bernomor di backend/src/db/migrations/ (tanpa DELIMITER, idempotent, tanpa DROP TABLE/TRUNCATE; DROP PROCEDURE boleh).
8. **Foreign Key ke Users:** Gunakan users(us_id) dengan tipe INT UNSIGNED, bukan users(id).
9. **Tes Wajib:** Setiap endpoint baru atau perubahan perilaku API wajib disertai tes Supertest di backend/tests/. Tes hanya berjalan di database berakhiran `_test` dan tidak boleh memanggil internet (AniList di-mock).
10. **Batas Modul:** Kode di luar modules/<nama>/ hanya boleh mengimpor modules/<nama>/index.mjs. integrations/ tidak boleh mengimpor dari modules/. Modul baru memakai pola controller-service-model. Dijaga oleh tests/architecture.test.mjs.
11. **Konten Pengguna:** Teks buatan pengguna (displayName, bio, kolom lain) dirender sebagai teks biasa; dilarang dangerouslySetInnerHTML untuk konten pengguna.
12. **Bahasa Antarmuka:** Semua teks yang dilihat pengguna (UI dan pesan error API) berbahasa Inggris. Dokumen kerja berbahasa Indonesia. Judul anime selalu romaji.
