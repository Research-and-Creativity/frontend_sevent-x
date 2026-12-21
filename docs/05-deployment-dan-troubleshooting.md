# 05 — Deployment dan Troubleshooting

Panduan menjalankan, membangun, men-deploy, dan memperbaiki masalah frontend SEVENT X.

---

## 1. Prasyarat & Development Lokal

- Node.js 20+ (disarankan Node 22 — sama dengan image Docker backend)
- npm
- Backend berjalan di `http://localhost:5000` (lihat [docs backend](../../backend-seventx/docs/05-deployment-dan-operasional.md))

```bash
# Terminal 1 — backend (dari repo backend-seventx)
docker compose -f docker-compose.dev.yml up
# atau: npm run dev

# Terminal 2 — frontend
npm install
cp .env.example .env.local   # isi NEXT_PUBLIC_API_URL + Google client id
npm run dev                   # http://localhost:3000
```

Pastikan backend CORS mengizinkan origin frontend:
- Di development (`NODE_ENV !== production`), backend mengizinkan `http://localhost:<port>`.
- Di production, backend mengizinkan `FRONTEND_URL` (bisa dipisah koma), `https://sevent.zetech.id`, `https://seventx.vercel.app`, dan semua `*.vercel.app`.

---

## 2. Quality Gate Sebelum Commit / Deploy

```bash
# Type check
npx tsc --noEmit

# Lint (target 0 error; warning pre-existing boleh ada)
npm run lint

# Production build (target sukses semua halaman)
npm run build

# Opsional: analisis bundle
ANALYZE=true npm run build
```

Kebiasaan repo:
- Jangan commit jika `tsc`/`lint`/`build` gagal.
- Hindari `useEffect` + `setState` untuk fetch/derivasi (aturan React 19 purity di ESLint); gunakan React Query atau `key` untuk reset form.
- Jangan menambah fallback/hardcode baru untuk data yang sudah tersedia di API.

---

## 3. Build & Menjalankan Production Lokal

```bash
npm run build
npm run start
# default http://localhost:3000
```

`next.config.ts`:
- Header `X-Robots-Tag: noindex, nofollow` untuk route privat (admin, peserta, juri, leaderboard, auth).
- Bundle analyzer aktif hanya dengan `ANALYZE=true`.
- Tidak ada rewrite/proxy API; browser memanggil backend langsung via `NEXT_PUBLIC_API_URL`.

---

## 4. Deployment ke Vercel

Konfigurasi `vercel.json`:

```json
{
  "framework": "nextjs",
  "buildCommand": "next build",
  "outputDirectory": ".next",
  "cleanUrls": true
}
```

Langkah:

1. Import repo `Research-and-Creativity/frontend_sevent-x` di Vercel (branch produksi `main`).
2. Set **Environment Variables** (Production & Preview):
   - `NEXT_PUBLIC_API_URL=https://sevent-be.zetech.id`
   - `NEXT_PUBLIC_GOOGLE_LOGIN_CLIENT_ID=<client id Google login peserta>`
   - `NEXT_PUBLIC_TURNSTILE_SITE_KEY=<site key>` (jika Turnstile diaktifkan di backend)
3. Deploy. Domain produksi: `https://sevent.zetech.id` (atur di Vercel Domains + DNS).
4. Pastikan backend `.env` production:
   - `FRONTEND_URL=https://sevent.zetech.id`
   - `BACKEND_URL=https://sevent-be.zetech.id`
   - `GOOGLE_LOGIN_REDIRECT_URI=https://sevent.zetech.id/auth/google/callback` (dan redirect URI ini terdaftar di Google Cloud Console)
   - `GOOGLE_OAUTH_REDIRECT_URI=https://sevent-be.zetech.id/oauth2callback` (callback Drive, hanya backend)
5. Setelah deploy, lakukan smoke test produksi (lihat checklist di bawah).

> Preview deployment Vercel (`*.vercel.app`) sudah diizinkan backend untuk CORS, tetapi cookie refresh `secure` + `sameSite=lax` bekerja lintas subdomain berbeda hanya jika browser mengirim cookie pihak ketiga/`SameSite` diizinkan. Untuk menghindari masalah login di preview, gunakan domain utama atau sesuaikan kebijakan cookie browser.

---

## 5. Testing E2E (Playwright)

Konfigurasi di `playwright.config.ts`:
- `baseURL: http://localhost:3000`
- Project `setup`: `tests/auth.setup.ts` menyiapkan `playwright/.auth/peserta.json` (storage state lokal, bukan login nyata).
- Project `chromium`: menjalankan `tests/*.spec.ts` dengan storage state tersebut.
- Reporter HTML (`playwright-report/`) + list; retry 2 & worker 1 di CI.

```bash
npm run test:e2e          # headless
npm run test:e2e:headed   # dengan browser
npm run test:e2e:ui       # UI mode
```

Test yang tersedia (`tests/`):
- `auth-login.spec.ts` — validasi pesan error login (API di-mock via `page.route`)
- `competition-eligibility.spec.ts` — banner & tombol submit nonaktif saat dokumen belum disetujui
- `juri-scoring-and-dashboard.spec.ts` — alur penilaian juri & dashboard
- `live-demo.spec.ts` — simulasi end-to-end lengkap
- `profile-documents.spec.ts` — upload dokumen profil dengan mock API
- `team-management.spec.ts` — manajemen tim

Catatan: beberapa test memakai mock API sehingga bisa jalan tanpa backend; test lain mungkin membutuhkan backend + data seed aktif. `scripts/live-visual-demo.mjs` (`npm run demo:visual`) dipakai untuk demo visual.

---

## 6. Checklist Smoke Test Produksi

1. **Landing** (`/`): kompetisi tampil dari API, timeline dari API, galeri tampil, tombol **Zoom Final** muncul (butuh backend ≥ v1.1.7 dan `finalZoomUrl` terisi/fallback 2026), link Guidebook/Template/TM muncul sesuai field kompetisi.
2. **Auth**: register → email verifikasi masuk → verify; login email/password; login Google; refresh halaman saat sesi aktif tidak logout; logout menghapus sesi.
3. **Role guard**: akses `/admin/*` sebagai peserta/juri → redirect `/login`; `/juri/*` sebagai peserta → redirect.
4. **Peserta**: lengkapi profil, buat/gabung tim, upload 4 dokumen + bukti pembayaran, submit karya (draft lalu submit all), lihat pengumuman & berita di dashboard, leaderboard (jika tayang), cari sertifikat (jika enabled).
5. **Juri**: daftar karya sesuai babak aktif, submit nilai & feedback, rekomendasi, daftar finalis/juara, export CSV.
6. **Admin**: edit kompetisi (field publik) → cek landing berubah; atur timeline & edisi (Zoom, jadwal); kelola kriteria; verifikasi tim/pembayaran; kelola juri & revisi; calculate/publish results; leaderboard settings; gallery; berita; certificate & export.
7. **Twibbon** (`/twibbon`): opsi kompetisi dari API, frame/caption sesuai admin, download PNG berhasil.
8. **Error backend mati**: landing tetap memakai fallback timeline, halaman privat menampilkan error/loading wajar (tidak crash).

---

## 7. Troubleshooting

| Gejala | Penyebab umum | Solusi |
|---|---|---|
| Landing menampilkan data statis / "Belum ada kompetisi" | `NEXT_PUBLIC_API_URL` salah, backend mati, CORS menolak origin | Cek Network tab; pastikan backend hidup (`GET /api/health`); tambahkan origin ke `FRONTEND_URL` backend atau gunakan domain yang diizinkan |
| Semua request gagal CORS | Origin frontend tidak ada di whitelist backend | Set `FRONTEND_URL` backend (boleh multi-origin dipisah koma) lalu restart backend |
| Login berhasil tapi refresh halaman langsung logout | Cookie refresh tidak tersimpan/terkirim | Pastikan `NEXT_PUBLIC_API_URL` HTTPS di production, `withCredentials: true` (sudah default), backend `NODE_ENV=production` → cookie `secure`; cek domain cookie dan browser memblokir third-party cookie |
| 401 berulang lalu redirect `/login` | Refresh token expired/tidak valid atau cookie hilang | Login ulang; cek `JWT_REFRESH_EXPIRES_IN` backend; pastikan server time benar |
| Login Google gagal `redirect_uri_mismatch` | `GOOGLE_LOGIN_REDIRECT_URI` backend tidak sama dengan Authorized redirect URI di Google Cloud Console | Samakan URL (`https://sevent.zetech.id/auth/google/callback` / localhost) di keduanya |
| Tombol login Google tidak muncul / error client id | `NEXT_PUBLIC_GOOGLE_LOGIN_CLIENT_ID` kosong/salah | Set env di `.env.local`/Vercel lalu restart/redeploy |
| Form auth ditolak "Selesaikan verifikasi keamanan" | Turnstile aktif di frontend tetapi token tidak terkirim/valid | Set `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, pastikan domain terdaftar di Cloudflare Turnstile, backend punya `TURNSTILE_SECRET_KEY` |
| Upload dokumen/payment gagal | File > 5 MB, tipe tidak diizinkan, Google Drive OAuth/folder belum benar | Perkecil file; cek log backend `[Google Drive]`; ikuti setup Drive di docs backend |
| Upload submission lama/timeout | File besar/Drive lambat; timeout frontend 120s, backend 5 menit, ukuran maks 10 MB per file | Perkecil file; cek koneksi & log backend `[SUBMISSION ...]` |
| Tombol Zoom Final tidak tampil di landing | Backend masih `v1.1.6` atau lebih lama (endpoint `/api/editions/active` belum ada), atau `finalZoomUrl` null untuk edisi non-2026 | Deploy backend tag `v1.1.7+`; isi `finalZoomUrl` di `/admin/timeline` |
| Perubahan admin tidak langsung tampil di landing | Cache React Query `staleTime` 60 detik | Tunggu/refresh halaman; pastikan simpan berhasil dan field terisi |
| Leaderboard terkunci "akan diumumkan" | `visibleAt` di `/admin/settings` belum lewat | Ubah/kosongkan `visibleAt` |
| Halaman detail leaderboard 403/tertutup | `showDetailLink=false` di pengaturan leaderboard | Aktifkan toggle Detail di `/admin/settings` |
| `/leaderboard` redirect ke `/login` | Route leaderboard berada di group peserta dan endpoint butuh auth | Login sebagai peserta terlebih dahulu (perilaku saat ini) |
| Sertifikat peserta tidak muncul | `certificateEnabled=false`, `certificateDriveUrl` kosong/salah, atau nama file tidak cocok dengan nama peserta | Atur di `/admin/competitions` modal Sertifikat; gunakan file PDF/PNG dengan nama peserta sesuai |
| Build gagal karena lint/tipe | Error TypeScript/ESLint | Jalankan `npx tsc --noEmit` dan `npm run lint`, perbaiki; perhatikan aturan React 19 (tidak setState di effect) |
| Halaman admin menampilkan "Pastikan backend terbaru sudah berjalan" | Endpoint edisi (`/api/admin/editions`) belum ada di backend lama | Deploy backend minimal tag `v1.1.6` (untuk halaman timeline/edisi) dan `v1.1.7` untuk landing Zoom |
| `TESTING.md` menyebut halaman yang tidak ada | Dokumen QA legacy | Gunakan peta halaman terbaru di [02-peta-halaman-dan-fitur.md](./02-peta-halaman-dan-fitur.md) |

---

## 8. Rollback Frontend

1. Vercel Dashboard → Deployments → pilih deployment stabil sebelumnya → **Promote to Production** (atau revert commit di `main` lalu push).
2. Pastikan kontrak API dengan backend yang sedang berjalan masih kompatibel. Jika backend baru di-rollback ke < `v1.1.7`, landing otomatis tidak menampilkan Zoom Final (fallback `null`) tanpa error.

---

## 9. Referensi

- Arsitektur: [01-arsitektur-frontend.md](./01-arsitektur-frontend.md)
- Halaman & fitur: [02-peta-halaman-dan-fitur.md](./02-peta-halaman-dan-fitur.md)
- API & data: [04-konfigurasi-api-dan-data.md](./04-konfigurasi-api-dan-data.md)
- Backend deployment: [`../../backend-seventx/docs/05-deployment-dan-operasional.md`](../../backend-seventx/docs/05-deployment-dan-operasional.md)
