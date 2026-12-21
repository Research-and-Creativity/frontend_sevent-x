# 01 — Arsitektur Frontend

Dokumen ini menjelaskan bagaimana aplikasi frontend SEVENT X disusun: routing, layout, autentikasi, pengambilan data, styling, SEO, dan konvensi kode.

---

## 1. Gambaran Besar

SEVENT X frontend adalah **single-page-feel Next.js App Router** yang seluruh datanya diambil dari REST API backend melalui `axios` (`apiClient`). Next.js dipakai untuk routing, layout per peran, metadata/SEO, dan optimasi aset; hampir semua halaman interaktif adalah **Client Component** (`"use client"`).

```mermaid
flowchart LR
    U[Browser] --> N[Next.js App Router]
    N --> P[Page / Layout Client Component]
    P --> H[Custom Hooks<br/>React Query]
    H --> AC[apiClient axios]
    AC -->|Bearer token + cookie refreshToken| BE[(Backend REST API)]
    AC -->|401| RT[POST /api/auth/refresh-token]
    RT -->|accessToken baru| AC
    P --> Z[Zustand Stores<br/>auth-store, announcement-store]
    P --> UI[Tailwind + Radix/Base UI + GSAP]
```

- **Server state** dikelola **React Query** (cache, refetch, invalidasi setelah mutasi).
- **Client state** dikelola **Zustand** (`auth-store` untuk user/token, `announcement-store` untuk status baca pengumuman).
- **Tidak ada API route internal Next.js** (`src/app/api` tidak ada); frontend memanggil backend langsung memakai `NEXT_PUBLIC_API_URL`.

---

## 2. Struktur Direktori

```text
src/
├── app/
│   ├── layout.tsx                 # Root layout: font, providers, metadata, analytics
│   ├── globals.css                # Tailwind + token desain
│   ├── (public)/
│   │   ├── page.tsx               # Landing "/"
│   │   └── twibbon/               # "/twibbon" + layout
│   ├── (auth)/
│   │   ├── layout.tsx
│   │   ├── login, register, forgot-password, reset-password,
│   │   ├── verify-email, change-password
│   │   └── auth/google/callback/
│   ├── (peserta)/                 # Layout sidebar peserta + guard role PESERTA
│   │   ├── peserta/dashboard, profile, competition, competition/[slug], certificate
│   │   └── leaderboard, leaderboard/[submissionId]
│   ├── (juri)/                    # Layout sidebar juri + guard role JURI
│   │   └── juri/dashboard, already-submitted[/:id], judged[/:id], team[/:id], winner[/:id]
│   └── (admin)/                   # Layout sidebar admin + guard role ADMIN
│       └── admin/... (lihat peta halaman)
├── components/
│   ├── admin/team-detail-view.tsx
│   ├── landing/                   # hero, competitions, timeline, gallery, faq, footer, dll.
│   ├── twibbon/                   # canvas, upload, adjust, download, campaign-data
│   ├── dashboard/, juri/, peserta/, forms/
│   ├── providers/                 # query-provider, session-provider, lenis-provider
│   ├── shared/                    # table-pagination, markdown-renderer, certificate-preview-dialog
│   └── ui/                        # komponen dasar (button, dialog, input, dll.)
├── config/site.ts                 # fallback TIMELINE_EVENTS + REGISTRATION_DEADLINE
├── hooks/                         # use-peserta, use-admin, use-juri, use-judge-management,
│                                  # use-leaderboard-settings, use-edition-config, use-certificate
├── lib/
│   ├── api-client.ts              # axios + interceptor token & refresh
│   ├── errors.ts                  # ekstraksi pesan error API
│   ├── seo.ts                     # SITE_URL = https://sevent.zetech.id
│   ├── timeline-events.ts         # mergeLandingEvents()
│   ├── team-member-limits.ts      # fallback batas anggota per series
│   ├── accessibility.ts, auth-transition.ts, google-auth.ts, greeting.ts,
│   ├── juri-submission.ts, password.ts, submission-evaluation.ts, utils.ts
├── store/
│   ├── auth-store.ts              # persist user (bukan token) ke localStorage
│   └── announcement-store.ts      # seen/unread announcement
└── types/api.ts                   # tipe data bersama (User, Team, Competition, Submission, dll.)
```

---

## 3. Routing, Layout, dan Guard

### Route Groups

| Group | URL | Layout / guard |
|---|---|---|
| `(public)` | `/`, `/twibbon` | Publik, tidak butuh login |
| `(auth)` | `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, `/change-password`, `/auth/google/callback` | Publik |
| `(peserta)` | `/peserta/*`, `/leaderboard`, `/leaderboard/*` | Layout sidebar peserta; cek `user.role === PESERTA`, jika tidak redirect `/login` |
| `(juri)` | `/juri/*` | Layout sidebar juri; cek `role === JURI`, jika tidak redirect `/login`; jika `mustChangePassword` redirect `/change-password` |
| `(admin)` | `/admin/*` | Layout sidebar admin; cek `role === ADMIN`, jika tidak redirect `/login` |

Catatan:
- `/admin` redirect/render ke `/admin/dashboard`; `/juri` render `/juri/dashboard`; `/admin/already-submitted` redirect ke `/admin/submissions`.
- `/leaderboard` berada di group `(peserta)`, sehingga butuh login PESERTA (backend juga memasang `authGuard` pada endpoint ranking publik).
- Root redirect/cek sesi dilakukan oleh `SessionProvider` sebelum halaman dirender (layar "Memverifikasi sesi...").

### Sidebar per Peran

- **Peserta**: Overview (`/peserta/dashboard`), Profile, Competition; item **Leaderboard** muncul jika `visibleAt` sudah lewat/kosong; item **Sertifikat** muncul jika `certificateEnabled` untuk kompetisi tim.
- **Juri**: Overview; grup **PRELIMINARY ROUND / FINAL JUDGEMENT** (Already Submitted, Judged); grup **FINAL ROUND / FINAL RESULTS** (List Finalists, Winner). Label grup berubah mengikuti `activeRound` kompetisi.
- **Admin**: Overview → Kompetisi (Daftar Lomba, Kriteria Penilaian, Pengaturan Leaderboard) → Timeline → Peserta & Tim (Registered Team, Verified Team, Demografi Peserta) → Dewan Juri → Already Submitted (Daftar Karya, Results) → Sertifikat (Cari Sertifikat, Export Sertifikat) → Web (Gallery, Announcement). Sidebar memakai accordion, sticky full-height, dan drawer mobile terpisah.

---

## 4. Autentikasi & Sesi

### Penyimpanan Token

| Data | Lokasi | Keterangan |
|---|---|---|
| `accessToken` | Memori Zustand (`auth-store`) | **Tidak** di-persist ke localStorage (mitigasi XSS) |
| `user` | Zustand + `localStorage` key `seventx-auth-user` | Hanya profil non-sensitif |
| `refreshToken` | Cookie `httpOnly`, `secure` di production, `sameSite=lax` | Diset backend saat login/google; otomatis dikirim karena `withCredentials: true` |

### Alur Sesi

```mermaid
sequenceDiagram
    participant B as Browser
    participant SP as SessionProvider
    participant AC as apiClient
    participant BE as Backend
    SP->>BE: POST /api/auth/refresh-token (cookie)
    alt cookie valid
        BE-->>SP: accessToken (+ user)
        SP->>SP: setAuth(user, accessToken)
    else tidak ada / kedaluwarsa
        BE-->>SP: 401 (diabaikan, lanjut tanpa sesi)
    end
    Note over SP: Halaman dirender setelah isSessionReady
    AC->>BE: Request API + Authorization: Bearer accessToken
    BE-->>AC: 401 token kedaluwarsa
    AC->>BE: POST /api/auth/refresh-token (sekali, request lain di-queue)
    BE-->>AC: accessToken baru
    AC->>BE: Ulangi request asli
    Note over AC: Jika refresh gagal → clearAuth() + redirect /login
```

### Login Google (Peserta)

1. Tombol Google di halaman login/register memakai `NEXT_PUBLIC_GOOGLE_LOGIN_CLIENT_ID` (`src/lib/google-auth.ts`) untuk membuka consent Google.
2. Google redirect ke `GOOGLE_LOGIN_REDIRECT_URI` yang menunjuk halaman frontend `/auth/google/callback` (mis. `http://localhost:3000/auth/google/callback`); nilai yang sama didaftarkan di Google Cloud Console.
3. Halaman callback mengambil `code`, memanggil `POST /api/auth/google`, backend menukar code → membuat/menautkan user `authProvider=GOOGLE` (email otomatis terverifikasi) → set cookie refresh + kembalikan `{ user, accessToken }`.
4. Frontend menyimpan sesi lalu redirect ke dashboard sesuai role.

### Logout

`useLogout()` memanggil `POST /api/auth/logout` (menghapus cookie), `clearAuth()`, dan `queryClient.clear()`.

---

## 5. Lapisan Data (React Query + Axios)

### `apiClient` (`src/lib/api-client.ts`)

- `baseURL = NEXT_PUBLIC_API_URL` (fallback `http://localhost:5000`), trailing slash dihapus.
- `withCredentials: true`, timeout **120 detik** (upload ke Google Drive bisa lambat).
- Request interceptor: menghapus `Content-Type` saat body `FormData`; menambahkan `Authorization: Bearer <accessToken>`.
- Response interceptor 401: single-flight refresh dengan antrean (`failedQueue`) agar banyak request tidak memicu banyak refresh; mengecualikan endpoint auth (`login`, `register`, `google`, `forgot/reset`, `resend`, `verify`) dan `refresh-token`.
- Jika refresh gagal: bersihkan auth dan `window.location.replace("/login")`.

### `QueryProvider`

Default React Query: `staleTime: 60_000` (1 menit), `refetchOnWindowFocus: true`.

### Pemetaan Hook per Domain

| File hook | Domain | Query key utama |
|---|---|---|
| `use-peserta.ts` | Profil, tim, submission, kompetisi, timeline, galeri, pengumuman, berita, eligibility | `userMe`, `userTeam`, `userSubmission`, `competitionsList`, `competitionDetail`, `competitionTimeline`, `gallery`, `userDocuments`, `teamEligibility`, dll. |
| `use-admin.ts` | Overview, user, dokumen, tim, submissions, pengumuman, galeri, news, demografi | `adminOverview`, `adminTeams`, `adminUserDocuments`, `adminSubmissions`, `adminAnnouncements`, `adminGallery`, `adminNews`, `adminDemographics`, dll. |
| `use-judge-management.ts` | Manajemen juri, revisi, matriks nilai admin, skor | `adminCompetitions`, `managedJudges`, `revisionSettings`, `judgeScores`, dll. |
| `use-juri.ts` | Daftar karya, detail penilaian, submit skor, feedback, rekomendasi, ranking | `judgeSubmissions`, `judgeSubmissionDetail`, `judgeRankings`, `judgeAnnouncements` |
| `use-leaderboard-settings.ts` | Pengaturan leaderboard publik | `["leaderboard-settings"]` |
| `use-edition-config.ts` | Konfigurasi edisi aktif (publik) | `["publicEditionConfig"]` |
| `use-certificate.ts` | Status & pencarian sertifikat peserta/admin | `certificateStatus`, `certificateSearch`, `adminCertificateSearch` |

Mutasi umumnya memanggil `invalidateQueries` pada key terkait agar tabel/dashboard otomatis segar.

### Konvensi Error

- Response backend: `{ success, message, data? , errorDetail? }`.
- `getErrorMessageWithDefault(error, fallback)` di `src/lib/errors.ts` dipakai untuk menampilkan pesan error API ke toast (`sonner`) atau inline.
- Loading state memakai skeleton/spinner per halaman (mis. `Skeleton` di admin).

---

## 6. Styling, UI, dan Animasi

- **Tailwind CSS v4** dengan konfigurasi CSS-first di `globals.css`; token warna utama seperti `#05070D` (background gelap), `#15161A`, `text-primary`, `text-secondary`, `accent`.
- **Komponen dasar**: Radix UI + Base UI + `class-variance-authority`, `tailwind-merge`, `clsx`; ikon `lucide-react`; toast `sonner`.
- **Layout admin/peserta/juri**: sidebar gelap, konten dengan glass card `rounded-2xl border border-white/10 bg-white/[0.03]`.
- **Landing**: animasi GSAP + ScrollTrigger (`useGSAP`), transisi halaman memakai `lenis` (`LenisProvider`), `prefersReducedMotion()` dihormati; `WelcomeOverlay` di landing.
- **Aksesibilitas**: label/aria pada tombol ikon, `aria-expanded` pada accordion, `role="status"` untuk loading, fokus terlihat, heading hierarkis.

---

## 7. SEO & Header

- `src/lib/seo.ts`: `SITE_URL = new URL("https://sevent.zetech.id")` (hardcoded).
- Root `metadata` di `src/app/layout.tsx`: title template, description, keywords, OpenGraph, Twitter card, robots; canonical `/`; `metadataBase`.
- Landing menambahkan JSON-LD `WebSite`.
- `next.config.ts` menambahkan header `X-Robots-Tag: noindex, nofollow` untuk route privat: `/admin/:path*`, `/leaderboard*`, `/peserta/:path*`, `/juri/:path*`, halaman auth (`/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, `/auth/:path*`).
- Bundle analyzer aktif hanya jika `ANALYZE=true`.

---

## 8. Konvensi Pengembangan

- Path alias `@/*` → `src/*` (`tsconfig.json`).
- File halaman App Router: `page.tsx`; mayoritas client component karena memakai hooks/interaksi.
- Komponen besar dipecah ke folder `components/` atau subfolder halaman (mis. `admin/judges/judges-tab.tsx`, `scores-tab.tsx`).
- React Query untuk semua data server; hindari `useEffect` + `setState` untuk fetch (aturan ESLint React 19 purity). Jika perlu menurunkan state dari props, gunakan `key` untuk reset form (contoh: form pengaturan leaderboard).
- Tanggal/jadwal dikirim & disimpan sebagai **ISO 8601 UTC**; input admin menggunakan `datetime-local` yang dikonversi dari/ke WIB (`Asia/Jakarta`) di halaman timeline.
- Format tampilan tanggal memakai `Intl.DateTimeFormat` dengan `timeZone: "Asia/Jakarta"`.
- Jangan menambah fallback statis baru untuk konten yang sudah tersedia di API; lihat daftar fallback tersisa di [02-peta-halaman-dan-fitur.md](./02-peta-halaman-dan-fitur.md#7-fallback-statis-yang-tersisa).

---

## 9. Referensi Terkait

- Peta halaman & fitur: [02-peta-halaman-dan-fitur.md](./02-peta-halaman-dan-fitur.md)
- Panduan admin: [03-panduan-admin.md](./03-panduan-admin.md)
- API & data: [04-konfigurasi-api-dan-data.md](./04-konfigurasi-api-dan-data.md)
- Deployment: [05-deployment-dan-troubleshooting.md](./05-deployment-dan-troubleshooting.md)
