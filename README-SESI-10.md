# TTS LALA - Sesi 10: Guest resume (localStorage + server session)

## File BARU (tambahkan)
app/api/puzzle/resume/route.ts          GET /api/puzzle/resume?id=<id dari localStorage>
lib/session/resume.ts                   cari satu puzzle belum selesai (terbaru saja)
lib/client/resume-store.ts              localStorage aman (try/catch), 1 puzzle aktif + salinan progres
lib/client/progress-merge.ts            pickProgress(): pilih progres server vs salinan lokal
hooks/useProgressMirror.ts              salin state ke localStorage tiap 3 detik + saat tab disembunyikan/ditutup
components/home/ResumeBanner.tsx        banner "Lanjutkan puzzle" untuk Home
tests/resume.test.ts, tests/resume-store.test.ts

## File GANTI (sudah ada dari sesi 8-9, timpa dengan yang ini)
config/game.ts                          + RESUME_MAX_AGE_DAYS = 7  (kalau sudah kamu gabung sendiri, tambahkan 1 baris itu saja)
lib/session/repo.ts                     + getLatestActive()
lib/session/memory-repo.ts              + getLatestActive(), versi updatedAt jadi format tanggal
lib/supabase/puzzle-repo.ts             + getLatestActive()
components/play/PuzzleActionBar.tsx     + hapus penanda lokal saat selesai/menyerah

## Cara sambung (3 baris, di kode sesi 5-7 milikmu)
1. Home (app/page.tsx): taruh <ResumeBanner /> di atas kartu level.
2. Play screen (client component yang memegang state grid):
     useProgressMirror({ sessionId, level, isDaily, getSnapshot: () => ({ cells, elapsedSeconds, hints }) });
3. Saat play screen memuat sesi (dari GET /api/puzzle/:id), pulihkan progres:
     const restored = pickProgress({ cells: data.progress.cells, elapsedSeconds: data.elapsedSeconds,
                                     revealed: data.progress.revealed }, getMirror(sessionId));
     lalu isi state grid dan timer dari restored.cells dan restored.elapsedSeconds.
   Kalau GET /api/puzzle/:id mengirim waktu simpan terakhir, tambahkan updatedAtMs: Date.parse(updated_at)
   supaya salinan lokal hanya dipakai jika benar-benar lebih baru.

## Perilaku
- Tamu: id sesi diingat di localStorage; server memeriksa sesi itu masih aktif dan miliknya (user_id null).
- User login: server memberi sesi aktif terbarunya walau localStorage kosong (ganti HP/browser tetap lanjut).
- Hanya SATU puzzle ditawarkan (terbaru). Puzzle yang tidak disentuh lebih dari 7 hari tidak ditawarkan lagi (RESUME_MAX_AGE_DAYS, bisa diubah).
- Sesi milik orang lain atau yang sudah selesai/menyerah diabaikan diam-diam (tidak bocor bahwa sesi itu ada).
- Salinan lokal dipakai hanya jika server kosong, atau salinan lokal lebih baru DAN hurufnya tidak lebih sedikit.
  Sel hasil bantuan selalu mengikuti server.
- Pulih waktu: elapsed diambil yang lebih besar antara server dan salinan lokal yang dipakai.
- localStorage diblokir/penuh: semua fungsi diam saja, server tetap jadi sumber utama.

## Verifikasi
tsc --noEmit bersih, 52 tes lulus (termasuk 15 baru), next build lulus dengan route /api/puzzle/resume.
Belum diuji di browser sungguhan atau ke Supabase asli.
