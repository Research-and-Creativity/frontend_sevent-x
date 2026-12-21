# SEVENT X 2026 — Frontend

Frontend resmi platform kompetisi nasional **SEVENT X** (HIMA Software Engineering Telkom University). Dibangun dengan **Next.js 16 (App Router)**, **React 19**, **TypeScript**, **Tailwind CSS v4**, **React Query**, **Zustand**, dan **GSAP**.

Mencakup landing page publik, alur pendaftaran peserta, manajemen tim & karya, konsol penilaian juri, leaderboard, sertifikat, hingga admin control panel.

| Item | Nilai |
|---|---|
| Domain produksi | https://sevent.zetech.id |
| Backend API produksi | https://sevent-be.zetech.id |
| Repo frontend | https://github.com/Research-and-Creativity/frontend_sevent-x |
| Repo backend | https://github.com/Research-and-Creativity/backend_sevent-x |
| Versi backend minimum untuk landing API-driven | **v1.1.7** (`GET /api/editions/active`) |
| Commit terakhir dokumen ini diperbarui | `1a1a3e9` (`main`) |

> 📚 **Dokumentasi lengkap ada di folder [`docs/`](./docs/)** — mulai dari arsitektur, peta halaman, panduan admin, konfigurasi API/data, sampai deployment & troubleshooting. Untuk panduan uji manual legacy lihat [`TESTING.md`](./TESTING.md).

---

## 📚 Daftar Dokumentasi

| Dokumen | Isi |
|---|---|
| [docs/01-arsitektur-frontend.md](./docs/01-arsitektur-frontend.md) | Stack, struktur folder, route group, auth/session, data fetching, styling, SEO |
| [docs/02-peta-halaman-dan-fitur.md](./docs/02-peta-halaman-dan-fitur.md) | Semua route & fitur per peran (publik, auth, peserta, juri, admin) + fallback statis |
| [docs/03-panduan-admin.md](./docs/03-panduan-admin.md) | Panduan operasional admin: kompetisi, timeline, edisi, tim, juri, hasil, sertifikat |
| [docs/04-konfigurasi-api-dan-data.md](./docs/04-konfigurasi-api-dan-data.md) | Environment variable, pemetaan hook → endpoint API, tipe data, sumber data landing |
| [docs/05-deployment-dan-troubleshooting.md](./docs/05-deployment-dan-troubleshooting.md) | Development, build, Vercel, checklist produksi, troubleshooting |
| [TESTING.md](./TESTING.md) | Skenario uji manual end-to-end (sebagian nama halaman sudah legacy) |

Dokumentasi backend: [`../backend-seventx/README.md`](../backend-seventx/README.md) dan [`../backend-seventx/docs/`](../backend-seventx/docs/).

---

## 🧱 Tech Stack

| Kategori | Teknologi |
|---|---|
| Framework | Next.js `16.3.1` (App Router, React `19.2.8`) |
| Bahasa | TypeScript 5 |
| Styling | Tailwind CSS v4 (`@tailwindcss/postcss`), `tw-animate-css`, CSS variables |
| Komponen UI | Radix UI, Base UI, `shadcn`, `lucide-react`, `sonner` (toast) |
| Server state | `@tanstack/react-query` v5 |
| Client state | `zustand` v5 (auth store, announcement store) |
| Form & validasi | `react-hook-form`, `zod`, `@hookform/resolvers` |
| Animasi | GSAP (`@gsap/react`, ScrollTrigger), `motion`, `lenis` |
| HTTP | `axios` (custom `apiClient` dengan auto refresh token) |
| Markdown | `react-markdown`, `remark-gfm` |
| Testing | Playwright (`@playwright/test`) |
| Analytics | `@vercel/analytics` |
| Font | Space Grotesk (`next/font/google`) |

---

## 🚀 Menjalankan Lokal

### Prasyarat

- Node.js 20+ (disarankan Node 22)
- npm
- Backend SEVENT X berjalan di `http://localhost:5000` (lihat [README backend](../backend-seventx/README.md))

### Langkah

```bash
# 1. Install dependensi
npm install

# 2. Salin environment variable
cp .env.example .env.local

# 3. Jalankan dev server
npm run dev
# Buka http://localhost:3000
```

Isi minimal `.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXT_PUBLIC_GOOGLE_LOGIN_CLIENT_ID=your-google-client-id-here
```

> `NEXT_PUBLIC_TURNSTILE_SITE_KEY` opsional; jika diisi, widget Cloudflare Turnstile tampil di form auth dan backend harus punya `TURNSTILE_SECRET_KEY`. Jika kosong (dev/test), verifikasi Turnstile dilewati.

Detail lengkap env & data ada di [docs/04-konfigurasi-api-dan-data.md](./docs/04-konfigurasi-api-dan-data.md).

---

## 🛠️ Scripts

| Command | Fungsi |
|---|---|
| `npm run dev` | Menjalankan Next.js dev server di port 3000 |
| `npm run build` | Production build (`next build`) |
| `npm run start` | Menjalankan hasil build production |
| `npm run lint` | ESLint (`eslint`) |
| `npm run test:e2e` | Playwright E2E test |
| `npm run test:e2e:ui` | Playwright UI mode |
| `npm run test:e2e:headed` | Playwright mode headed (lihat browser) |
| `npm run demo:visual` | Script demo visual (`scripts/live-visual-demo.mjs`) |
| `npx tsc --noEmit` | Type check tanpa emit |
| `ANALYZE=true npm run build` | Build + analisis bundle (`@next/bundle-analyzer`) |

---

## 🌐 Environment Variables

| Variable | Wajib | Deskripsi | Contoh Produksi |
|---|---|---|---|
| `NEXT_PUBLIC_API_URL` | Ya | Base URL REST API backend (tanpa trailing slash) | `https://sevent-be.zetech.id` |
| `NEXT_PUBLIC_GOOGLE_LOGIN_CLIENT_ID` | Untuk Google Login | OAuth Client ID untuk login Google peserta; harus sepasang dengan `GOOGLE_LOGIN_CLIENT_ID` di backend | `xxxxx.apps.googleusercontent.com` |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Opsional | Site key Cloudflare Turnstile; jika kosong widget dinonaktifkan | `0x4AAA...` |
| `NEXT_PUBLIC_APP_URL` | Tidak dipakai kode | Ada di `.env.example`, saat ini tidak dibaca aplikasi (SEO memakai `SITE_URL` di `src/lib/seo.ts`) | - |
| `NEXT_PUBLIC_GUIDEBOOK_URL` | Tidak dipakai kode | Legacy; guidebook kini diambil dari `Competition.rulebookUrl` via API | - |

---

## 🗂️ Struktur Singkat

```text
frontend-seventx/
├── src/
│   ├── app/
│   │   ├── (public)/          # Landing "/" dan "/twibbon"
│   │   ├── (auth)/            # login, register, forgot/reset/change password, verify, google callback
│   │   ├── (peserta)/         # dashboard, profile, competition, leaderboard, certificate
│   │   ├── (juri)/            # dashboard, already-submitted, judged, team, winner
│   │   └── (admin)/           # admin control panel (/admin/*)
│   ├── components/            # admin, landing, juri, peserta, twibbon, providers, shared, ui
│   ├── hooks/                 # React Query hooks per domain
│   ├── lib/                   # api-client, seo, timeline-events, errors, helpers
│   ├── store/                 # auth-store, announcement-store (Zustand)
│   ├── config/site.ts         # fallback jadwal landing
│   └── types/api.ts           # tipe data API
├── tests/                     # Playwright E2E
├── playwright/                # storage state auth test
├── docs/                      # dokumentasi ini
├── TESTING.md                 # panduan uji manual legacy
└── vercel.json                # konfigurasi deployment Vercel
```

---

## ✨ Ringkasan Fitur

- **Landing page** (`/`): hero + countdown, kompetisi (API), timeline (API + fallback), galeri (API), sponsorship, FAQ, CTA, footer. Link guidebook, template proposal, Google Meet, dan Zoom Final diambil dari API.
- **Twibbon** (`/twibbon`): upload foto → sesuaikan → download PNG + copy caption; frame/caption mengikuti konfigurasi kompetisi dari API dengan fallback default.
- **Auth**: registrasi + verifikasi email, login email/password, login Google OAuth, lupa/reset password, ganti password, proteksi role per route group.
- **Peserta**: dashboard (pengumuman hasil lomba + berita + timeline), profil + 4 dokumen verifikasi, buat/gabung tim, kelola tim & pembayaran, submit karya (draft/submit all), leaderboard, pencarian sertifikat.
- **Juri**: penilaian per kriteria per babak (penyisihan/final), catatan & feedback, rekomendasi finalis/waitlist, mode revisi, daftar finalis & juara, export CSV skor.
- **Admin**: overview, manajemen kompetisi + field konfigurasi publik, kriteria penilaian, pengaturan leaderboard, timeline & jadwal edisi (clone/activate), verifikasi tim/dokumen, demografi peserta, manajemen juri + edit nilai, daftar karya, results (calculate/publish), sertifikat, export peserta, galeri, berita/announcement.

Detail per halaman: [docs/02-peta-halaman-dan-fitur.md](./docs/02-peta-halaman-dan-fitur.md).

---

## ✅ Status & Catatan Penting

- Landing **timeline, kompetisi, galeri, dan link Zoom Final** sudah API-driven. Fallback statis yang sengaja dipertahankan didokumentasikan di [docs/02-peta-halaman-dan-fitur.md](./docs/02-peta-halaman-dan-fitur.md#7-fallback-statis-yang-tersisa).
- Link Zoom Final di landing membutuhkan backend **v1.1.7+** (`GET /api/editions/active`). Jika backend masih `v1.1.6`, link Zoom tidak tampil (fallback `null`).
- Field kompetisi `rulebookUrl`, `proposalTemplateUrl`, `paymentAmount`, `prizePool`, `twibbonFrameUrl`, `twibbonCaption`, `meetUrl`, `isActive`, `activeRound` dapat diubah admin di `/admin/competitions` (modal Edit).
- `TESTING.md` dipertahankan sebagai referensi QA manual, namun beberapa nama halaman di dalamnya sudah legacy (misalnya `/peserta/announcements` kini digabung ke `/peserta/dashboard`, dan `/admin/news` kini `/admin/announcement`).
