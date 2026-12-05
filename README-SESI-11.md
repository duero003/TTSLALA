# TTS LALA - Sesi 11: Login Google (Supabase Auth), profil, ganti nama tampilan (PRD 9.1)

Semua file BARU (tidak ada yang menimpa sesi 8-10). Struktur folder di zip = struktur proyek.

## Langkah wajib (di luar kode)
1. Supabase > SQL Editor: jalankan sql/session-11-profiles.sql (RLS profiles, batas nama 1-20, view public_profiles).
2. Google Cloud Console > Credentials > OAuth client (Web). Authorized redirect URI = URL callback Supabase
   (Supabase > Authentication > Providers > Google menampilkan URL-nya, bentuk https://<project>.supabase.co/auth/v1/callback).
3. Supabase > Authentication > Providers > Google: aktifkan, isi Client ID dan Client Secret.
4. Supabase > Authentication > URL Configuration:
   - Site URL = alamat situsmu (mis. https://ttslala.vercel.app)
   - Redirect URLs: tambahkan https://<domainmu>/auth/callback dan http://localhost:3000/auth/callback
5. Env (sudah ada di PRD bagian 3): NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY.
6. Dependensi (kalau belum): npm i @supabase/ssr @supabase/supabase-js zod server-only

## Alur
Tombol "Masuk dengan Google" (/masuk) -> Google -> Supabase -> /auth/callback?code=... ->
tukar code jadi sesi (cookie) -> buat baris profiles kalau belum ada (display_name = nama depan Google, maks 20, hanya huruf/angka) -> redirect ke halaman asal.
Login berikutnya TIDAK menimpa nama yang sudah kamu ganti.

## File
middleware.ts                         menyegarkan cookie sesi di tiap request
app/masuk/page.tsx                    halaman login (menerima ?next= dan ?error=)
app/auth/callback/route.ts            tukar code, buat profil, redirect aman
app/api/me/profile/route.ts           GET (profil atau null untuk tamu), PATCH { displayName }
app/profil/page.tsx                   versi sederhana: hanya ganti nama. Sesi 14 menambah statistik di halaman ini
components/auth/LoginButton.tsx, UserMenu.tsx   UserMenu = item top bar "Masuk" / avatar + nama + "Keluar"
components/profile/DisplayNameForm.tsx
lib/profile/*                         aturan nama, service ensureProfile/changeDisplayName, repo + versi memori untuk tes
lib/supabase/{browser,server-client,middleware,profile-repo}.ts
lib/auth/safe-next.ts                 hanya path relatif satu situs (cegah open redirect)

## Sambung ke kode lamamu
- Taruh <UserMenu /> di top bar (kanan), menggantikan tombol Masuk/Keluar sementara.
- lib/supabase/deps.ts (sesi 8-9) sudah membaca user dari cookie yang sama, jadi skor puzzle otomatis tercatat untuk user yang login.
- Sesi puzzle yang dimulai sebagai tamu tetap milik tamu (user_id null) walau kamu login sesudahnya; skornya tidak diklaim.
  Mau diklaim? Itu perubahan terpisah, bilang saja.
- Next 16 mengganti nama middleware.ts menjadi proxy.ts. Di Next 15 pakai middleware.ts seperti di zip ini.

## Aturan nama (PRD 9.1)
1-20 karakter, huruf (termasuk aksen), angka, spasi. Spasi ganda dirapikan. Tidak harus unik.
Validasi di klien (tombol Simpan mati kalau tidak valid), di server (zod + aturan), dan di database (check constraint).

## Verifikasi
tsc --noEmit bersih, 60 tes lulus (8 baru: nama, nama default, profil idempoten, redirect aman), next build lulus dengan route baru dan middleware.
BELUM diuji: login Google sungguhan (butuh project Supabase dan OAuth client milikmu) dan tampilan di browser.
