# BRIEFING — melanjutkan kerja AniSphere di chat baru

> Unggah atau tempel di awal chat perencanaan baru (bersama PROGRESS.md dan API.md; DESIGN.md dan PRD hanya bila tugas membutuhkan). Diperbarui 2026-12-21.

## Proyek

AniSphere: pelacak anime dengan komunitas. Frontend React 19 + Vite + Tailwind 4; backend Node + Express 5 + MySQL (modular monolith); satu-satunya API anime adalah AniList. Pemilik masih pemula, bekerja di Windows dan Linux, pnpm, paket Free (hemat token).

## Peran dan cara kerja

- Chat ini adalah PERENCANA. Ia tidak mengubah repo. Untuk tiap tugas ia memberi: (1) persiapan manual (git mv, backup, grep), (2) daftar berkas yang dipilih dari GitHub, (3) prompt siap tempel untuk chat Project (tugas dikerjakan di sana), (4) daftar uji manual, (5) perubahan dokumen.
- Satu chat Project = satu tugas. Setiap tugas berakhir dengan blok serah-terima yang siap ditempel ke PROGRESS.md (tanpa instruksi untuk perencana di dalam entri log).
- Pola perubahan kontrak: tambah dulu, pindahkan pemakai, baru hapus. Jika API komponen bersama berubah, migrasi semua pemakainya di tugas yang sama.
- Tugas backend: tes Vitest + Supertest (database \*\_test, tanpa internet), migrasi file bernomor (idempotent, tanpa DROP TABLE, TRUNCATE, DELIMITER), backup sebelum migrasi, jalankan `pnpm migrate` di kedua perangkat setelah `git pull`.
- Prompt ke chat Project selalu meminta: hanya bagian yang diubah, daftar uji manual, blok serah-terima PROGRESS.md siap tempel.
- Dokumen: PROGRESS.md (ringkas, dibaca tiap chat), API.md (kontrak), DESIGN.md (desain), PRD (target). Riwayat lama: docs/PROGRESS-DETAIL.md dan docs/PROGRESS-ARSIP.md (repo saja; jangan diminta kecuali tugasnya membutuhkan).
- Pemeriksaan dokumen: pengguna mengunggah patch (git diff -- docs > delta-docs.patch); periksa hanya bagian yang berubah. Cek juga sisa format (placeholder seperti [1/2], garis bawah rusak, instruksi yang tertempel ke log, tanggal usang, nomor butir yang tidak sinkron).
- Struktur repo: minta `git ls-files frontend/src backend/src backend/tests docs > struktur.txt`. Di Windows PowerShell pakai `git grep`, bukan `grep`. Berikan perintah git yang jelas karena pemilik pemula.
- Kerangka prompt Project: Tugas (kode, judul, batasan frontend/backend) / Konteks (dokumen terlampir, satu chat = satu tugas) / Langkah pertama (baca berkas, jelaskan rencana singkat sebelum kode) / Fakta kontrak (dari API.md dan repo) / Yang harus dikerjakan (bernomor; sertakan pola "tambah, pindahkan, hapus", teks Inggris, token warna, aksesibilitas) / Keluaran (hanya bagian yang diubah, uji manual, blok serah-terima siap tempel tanpa instruksi untuk perencana, "Berikutnya" akurat).

## Aturan produk

- Antarmuka dan pesan API berbahasa Inggris; dokumen kerja berbahasa Indonesia. Judul anime selalu romaji (getAnimeTitle).
- Tema terang, gelap, ikut sistem lewat token warna (DESIGN.md). Ponsel dulu; titik pisah 1024px; tablet mengikuti ponsel (pengecualian: header profil memakai pemisah 640px).
- Autentikasi: cookie HttpOnly + header X-CSRF-Token. Tanpa Bearer.
- Konten pengguna dirender sebagai teks biasa. HTML dari AniList disanitasi.

## Kondisi (2026-12-21)

Selesai: Phase 0, refactor modules/, Phase 2 (profil, follow), desain D0 sampai D4, T1, L1, L2, W1 (migrasi 006), D5A sampai D5D, F1A (favorit anime backend, migrasi 007), F1B, D6A (migrasi 008), D6B-1, D6B-2, D6B-3, batas displayName 20, D4B-1, D4B-2, D4B-3, F2A (migrasi 009), F2B, D6C-1, D6C-2, D6C-3, D7, D8A, D8B, D8C-1, D8C-1b, D8C-2, DB1, L3, P3A, P3B, P3C, P3D, P3E-1, P3E-2, R1, R2, R3, R4, U1, U2, A1.
Berikutnya: avatar di header (AV1 backend kecil, lalu frontend) bersama laci navigasi, lalu publikasi.
Belum dijadwalkan (lihat PROGRESS bagian 4): laci navigasi (?limit=3), email transaksional, login Google.
Migrasi terbaru: 011 (jalankan `pnpm migrate`, backup dulu, di kedua perangkat setelah `git pull`). P3E-1 menambah paket multer dan cloudinary: jalankan `pnpm install` di kedua perangkat dan isi CLOUDINARY\_\* di backend/.env.
Pengingat: skrip sekali pakai `pnpm catalog:refresh` (T1) masih menunggu dijalankan di kedua perangkat bila belum.

## Keputusan yang masih berlaku

- Favorit: kunci = externalId (AniList). Anime maks 10 per user (409 bila penuh); karakter maks 20 (/favorites/characters; katalog karakter bersama diisi server dari AniList; F2A dan F2B selesai). Favorit dan anime list pengguna terlihat orang lain hanya bila profil publik; profil privat hanya untuk pemilik (follow tidak memberi akses; 403 untuk non-pemilik).
- Profil: tata letak tiga tingkat; satu banner di DOM; aksen lewat data-accent hanya di halaman profil (kunci: default, violet, teal, orange, pink, green); banner: gradien sebagai dasar, foto bannerUrl (Cloudinary) di atasnya; displayName 1-20 karakter.
- Relations di Detail mencakup anime, manga, dan light novel; manga dan light novel belum punya halaman Detail (kartu tanpa tautan, "Coming soon"). Dilewati: Days watched, Rewatched, Std Dev, lokasi, website, achievements.
- MyList, Detail, dan Profil yang sudah selesai tercatat di PROGRESS-DETAIL dan DESIGN.md; tidak diulang di sini.
