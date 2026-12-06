# TTS LALA

Teka-teki silang berbahasa Indonesia yang dibuat secara dinamis. Aplikasi menggunakan Next.js App Router, TypeScript, Tailwind CSS, Supabase (Postgres + Auth), dan Vercel.

## Persyaratan

- Node.js 20+
- Project Supabase dengan schema/migrations TTS LALA
- Google OAuth provider dikonfigurasi di Supabase Auth
- Project Vercel untuk deployment

## Environment

Salin `.env.example` menjadi `.env.local`, lalu isi:

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` — hanya server; jangan pernah gunakan di client
- `CONTACT_EMAIL` — alamat dukungan yang kamu kontrol
- `NEXT_PUBLIC_SITE_URL` — URL publik aplikasi

Jangan commit file `.env.local` atau secret apa pun.

## Menjalankan lokal

```bash
npm install
npm run dev
```

Buka http://localhost:3000.

## Tes dan build

```bash
npx tsc --noEmit
npm test
npm run build
```

## Word bank

Sumber data resmi adalah `data/words.csv` dengan header:

```csv
word,clue,difficulty,category
```

Ketentuan:
- Kata A-Z kapital, 3–10 huruf, tanpa spasi/tanda baca.
- Difficulty 1–3.
- Kategori mengikuti metadata pada CSV; kategori `umum` tetap diterima untuk data lama. UI saat ini mencampur kategori secara acak dan tidak menyediakan filter kategori.
- Setiap kata perlu minimal satu petunjuk aktif yang jelas.
- Deduplicate kata sebelum import.

**Status bank saat ini:** 657 kata unik dan 657 petunjuk aktif. Ini bank starter sementara, belum memenuhi ambang peluncuran PRD sebesar 1.000 kata dan belum diverifikasi secara independen terhadap KBBI. Importer mengizinkan bank ini untuk pengembangan dengan peringatan; target jangka panjang tetap 5.000 kata.

Setelah CSV siap dan sudah divalidasi, jalankan:

```bash
npm run import-words
```

Import memakai service-role key; jalankan hanya di lingkungan tepercaya. Jangan mengimpor placeholder atau data uji ke produksi. Di bawah 1.000 kata, importer menampilkan peringatan karena belum memenuhi ambang peluncuran PRD. Full real-bank quality test (100 seed per level) baru berjalan setelah CSV mencapai 1.000 kata; sebelum itu CI menjalankan smoke test untuk setiap level.

## Fitur

- Puzzle Mudah, Sedang, Sulit dan Mini 7×7 / 9×9.
- Guest play, autosave, resume, timer, hints dan scoring.
- Daily Challenge bersama berdasarkan tanggal WIB.
- Google login, leaderboard, profil dan streak.
- Laporan petunjuk, mode pensil, berbagi hasil.
- Light/dark theme, PWA manifest dan Vercel Analytics.

## Deployment

Hubungkan repository ke project Vercel dan set seluruh environment variables untuk Production, Preview, dan Development sesuai kebutuhan. Deploy branch kerja sebagai Preview terlebih dahulu. Sebelum peluncuran penuh, lengkapi ambang bank 1.000 kata, isi `CONTACT_EMAIL`, dan verifikasi acceptance criteria live. Bank 657 kata saat ini hanya untuk pengembangan sementara.

## Catatan status implementasi

Lihat [BUILD-CHANGELOG.md](./BUILD-CHANGELOG.md) untuk daftar perubahan, hal yang sudah diuji, dan blocker penerimaan yang masih tersisa.
