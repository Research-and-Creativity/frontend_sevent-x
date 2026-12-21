# 02 — Peta Halaman dan Fitur

Daftar lengkap route, fitur, sumber data, dan guard per peran. Semua route berada di `src/app/`.

---

## 1. Ringkasan Route

| Area | Prefix URL | Akses | Layout |
|---|---|---|---|
| Publik | `/`, `/twibbon` | Tanpa login | `(public)` |
| Auth | `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, `/change-password`, `/auth/google/callback` | Tanpa login (change-password butuh sesi) | `(auth)` |
| Peserta | `/peserta/*`, `/leaderboard*` | Role `PESERTA` (leaderboard butuh login) | `(peserta)` |
| Juri | `/juri/*` | Role `JURI` | `(juri)` |
| Admin | `/admin/*` | Role `ADMIN` | `(admin)` |

> Catatan: route lama `/peserta/team`, `/peserta/announcements`, dan `/admin/news` **tidak ada lagi** di App Router. Fungsinya sudah digabung: tim di `/peserta/competition/[slug]`, pengumuman hasil + berita di `/peserta/dashboard`, berita admin di `/admin/announcement`. `TESTING.md` masih menyebut nama lama.

---

## 2. Area Publik

### `/` — Landing Page

Urutan section (`src/app/(public)/page.tsx`):

| Section | Komponen | Sumber data |
|---|---|---|
| Welcome overlay | `landing/welcome-overlay.tsx` | Statis |
| Navbar | `landing/navbar.tsx` | Anchor section + link login |
| Hero + countdown | `landing/hero-section.tsx` | Deadline registrasi dari timeline kompetisi API (`useCompetitions`, cari timeline `REGISTRATION`); fallback `REGISTRATION_DEADLINE` di `src/config/site.ts`. Tombol daftar berubah ke login saat pendaftaran tutup |
| What is SEVENT | `landing/what-is-sevent-section.tsx` | Statis |
| Competition | `landing/competitions-section.tsx` | `GET /api/competitions` (`useCompetitions`) + `GET /api/editions/active` (`useActiveEditionConfig`). Menampilkan kompetisi `isActive`; tombol/link hanya muncul jika datanya ada: **Technical Meeting** (`meetUrl`), **Zoom Final** (`finalZoomUrl` edisi aktif), **Guidebook** (`rulebookUrl`), **Template Proposal** (`proposalTemplateUrl`), tombol daftar |
| Timeline | `landing/timeline-section.tsx` | Timeline semua kompetisi dari API (`competition.timelines`), digabung via `mergeLandingEvents()`; fallback `TIMELINE_EVENTS` jika API kosong/gagal |
| Gallery | `landing/gallery-section.tsx` | `GET /api/gallery` |
| Sponsorship | `landing/sponsorship-section.tsx` | Statis (+ link WhatsApp) |
| FAQ | `landing/faq-section.tsx` | Statis |
| CTA | `landing/cta-section.tsx` | Statis |
| Footer | `landing/footer.tsx` | Statis (`©2026`, kontak WhatsApp) |

Detail perilaku landing & fallback: [04-konfigurasi-api-dan-data.md](./04-konfigurasi-api-dan-data.md#5-sumber-data-landing).

### `/twibbon` — Twibbon Generator

- Alur: upload foto → sesuaikan posisi/zoom/rotasi → pilih kompetisi → download PNG → copy caption.
- Opsi kompetisi diambil dari `GET /api/competitions` (aktif); `frameSrc` memakai `twibbonFrameUrl` kompetisi, caption memakai `twibbonCaption`.
- Jika API belum punya data, fallback ke `src/components/twibbon/campaign-data.ts` (frame `/images/twiboon-frame.png`, caption default SoftDev & UI/UX).
- Halaman mandiri dengan Navbar + Footer landing.

---

## 3. Area Auth

| Route | Komponen/Fitur | Endpoint terkait |
|---|---|---|
| `/login` | Login email/password + tombol Google + link lupa password | `POST /api/auth/login`, `POST /api/auth/google`, widget Turnstile |
| `/register` | Registrasi peserta (`role` otomatis PESERTA) | `POST /api/auth/register` |
| `/verify-email` | Verifikasi token dari link email, kirim ulang verifikasi | `GET /api/auth/verify-email?token=`, `POST /api/auth/resend-verification` |
| `/forgot-password` | Kirim link reset password | `POST /api/auth/forgot-password` |
| `/reset-password` | Set password baru dari token | `POST /api/auth/reset-password` |
| `/change-password` | Ganti password (wajib untuk juri dengan `mustChangePassword`) | `POST /api/auth/change-password` |
| `/auth/google/callback` | Menukar `code` Google menjadi sesi | `POST /api/auth/google` |

Semua halaman auth memakai footer `©2026` statis.

---

## 4. Area Peserta

Layout `(peserta)` mengecek role `PESERTA` dan menyediakan sidebar: **Overview**, **Profile**, **Competition**, plus **Leaderboard** (jika jadwal tayang leaderboard sudah lewat / `visibleAt` null) dan **Sertifikat** (jika `certificateEnabled` untuk tim peserta).

| Route | Fitur utama | Hook / data |
|---|---|---|
| `/peserta/dashboard` | Ringkasan peserta: status tim, timeline kompetisi, checklist dokumen, submission, **pengumuman hasil lomba** (finalis/juara/tidak lolos) dan **berita/announcement** dengan filter tag (`IMPORTANT`/`INFO`/`UPDATE`) — halaman Announcements sudah digabung di sini. Badge belum dibaca via `announcement-store` | `useUserMe`, `useUserTeam`, `useUserDocuments`, `useUserSubmission`, `useCompetitionTimeline`, `useMyAnnouncements`, `useNewsFeed` |
| `/peserta/profile` | Edit profil (fullName, institution, birthDate, domicile, phone, discordId), ganti password, upload dokumen verifikasi: **Twibbon**, **Post Story**, **Student ID (KTM)**, **Follow Instagram**; helper link twibbon; batasan file 5 MB | `useUserMe`, `useUpdateProfile`, `useChangePassword`, `useUserDocuments`, `useUploadUserDocument` |
| `/peserta/competition` | Pilih kompetisi aktif; buat tim baru atau gabung via kode tim (confirmation lintas kompetisi). Gated oleh kelengkapan profil | `useCompetitions`, `useUserTeam`, `useCreateTeam`, `useJoinTeam`, `GET /api/teams/lookup` |
| `/peserta/competition/[slug]` | Halaman utama tim & karya: info tim + kode undangan, ubah nama tim, kelola anggota (kick, transfer leader, keluar/bubarkan), upload bukti pembayaran, informasi biaya (`paymentAmount`, fallback `Rp80.000,-`), link Guidebook (`rulebookUrl`) & Template Proposal (`proposalTemplateUrl`), form karya (judul, deskripsi, link GitHub/Video/Demo/Figma/Prototype, file Proposal & Proposal Orisinalitas), simpan **DRAFT** atau **Submit All (SUBMITTED)** yang mengunci karya. Submit All butuh eligibility lengkap | `useCompetition`, `useUserTeam`, `useTeamDetail`-style data tim, `useSubmissionEligibility`, `useCreateOrUpdateSubmission`, `useUploadPaymentProof`, `useUpdateTeamName`, `useTransferLeadership`, `useKickMember`, `useLeaveTeam` |
| `/leaderboard` | Leaderboard publik ber-login: pilih kompetisi & babak (PENYISIHAN/FINAL); menghormati `visibleAt` (jika belum waktunya, tampil pesan jadwal tayang) dan semua toggle tampilan dari `GET /api/leaderboard/settings`: nama leader, kode tim, catatan, tabel nilai juri, link karya, tombol detail | `useLeaderboardSettings`, `useCompetitions`, `GET /api/announcements/rankings-public` |
| `/leaderboard/[submissionId]` | Detail karya di leaderboard: skor, breakdown juri/kriteria (sesuai toggle), catatan/feedback, link karya; akses ditutup jika `showDetailLink=false` | `GET /api/announcements/rankings-public/:submissionId` |
| `/peserta/certificate` | Pencarian sertifikat peserta berdasarkan nama; preview & download PDF/PNG dari folder Google Drive kompetisi | `useCertificateStatus`, `useCertificateSearch`, `GET /api/certificates/:fileId/download` |

### Aturan eligibility submission (frontend)

Tombol Submit All dinonaktifkan dan banner ditampilkan bila salah satu syarat belum terpenuhi (data dari `GET /api/teams/me/eligibility`):
- tim `APPROVE`,
- bukti pembayaran `APPROVE`,
- seluruh anggota menyelesaikan 4 dokumen (`TWIBBON`, `SHARE_STORY`, `KTM`, `INSTAGRAM_FOLLOW`) berstatus `APPROVE`,
- fase timeline `UPLOAD_KARYA` sedang aktif,
- jumlah anggota memenuhi batas min/max kompetisi (default series: Software Development 3–5, UI/UX 1–3; override dari `minMember`/`maxMember` kompetisi).

---

## 5. Area Juri

Layout `(juri)` mengecek role `JURI` dan `mustChangePassword`. Sidebar menampilkan grup babak penyisihan & final; label berubah mengikuti `activeRound` kompetisi.

| Route | Fitur utama | Hook / endpoint |
|---|---|---|
| `/juri/dashboard` | Statistik karya yang ditugaskan, progres penilaian, daftar tugas, export CSV skor (`GET /api/export/scores?competitionSlug=&round=`) | `useJudgeSubmissions` |
| `/juri/already-submitted` | Daftar karya yang **belum** dinilai (search/filter) | `useJudgeSubmissions` |
| `/juri/already-submitted/[submissionId]` | Form penilaian: slider/input nilai per kriteria (0–maxScore), catatan per kriteria, catatan umum/feedback, submit & kunci nilai. Babak FINAL mewajibkan catatan per kriteria minimal 5 karakter dan catatan umum/feedback minimal 10 karakter. Mode revisi memungkinkan edit nilai yang sudah terkunci | `useJudgeSubmissionDetail`, `useSubmitJudgeScore`, `useUpdateJudgeFeedback` |
| `/juri/judged` | Daftar karya yang **sudah** dinilai | `useJudgeSubmissions` |
| `/juri/judged/[submissionId]` | Detail skor + pemberian rekomendasi **Finalist / Waitlist** (advisory) | `useJudgeSubmissionDetail`, `useSubmitJudgeRecommendation` |
| `/juri/team` | Daftar finalis resmi (berdasarkan hasil hitung/publish admin) + ranking | `useJudgeRankings`, `useJudgeSubmissions` |
| `/juri/winner` | Pemenang resmi Juara 1/2/3 dari announcement FINAL yang sudah dipublish; sebelum publish menampilkan pesan status kosong | `useJudgeRankings`, `useJudgeAnnouncements` |
| `/juri/team/[submissionId]`, `/juri/winner/[submissionId]` | Detail karya finalis/pemenang | Detail submission |

---

## 6. Area Admin

Layout `(admin)` mengecek role `ADMIN`. Total ada di folder `src/app/(admin)/admin/`.

| Route | Halaman | Fitur |
|---|---|---|
| `/admin` | Redirect | Render `/admin/dashboard` |
| `/admin/dashboard` | Overview | Ringkasan statistik admin (`useAdminOverview`), daftar tim (`useCompetitions`, `GET /api/teams`), shortcut ke tim |
| `/admin/competitions` | Daftar Lomba | Grid kompetisi + statistik sertifikat; tambah kompetisi baru (nama, slug, deskripsi, min/max anggota); modal **Edit** untuk field publik (`name`, `description`, `minMember`, `maxMember`, `meetUrl`, `rulebookUrl`, `proposalTemplateUrl`, `paymentAmount`, `prizePool`, `twibbonFrameUrl`, `twibbonCaption`, `isActive`, `activeRound`); modal pengaturan sertifikat (`certificateDriveUrl`, `certificateEnabled`); pencarian sertifikat langsung |
| `/admin/criteria` | Kriteria Penilaian | CRUD `ScoreCriteria` per kompetisi & babak (nama, deskripsi, group, weight, maxScore, order) |
| `/admin/settings` | Pengaturan Leaderboard | Tanggal tayang `visibleAt` + 6 toggle tampilan leaderboard publik |
| `/admin/timeline` | Timeline & Jadwal | Pilih edisi; **Jadwal Edisi** (label, `finalZoomUrl`, jadwal pengumuman penyisihan/final, TM final, final, jendela email Zoom, toggle auto-publish & email Zoom); **Manajemen Edisi** (clone edisi ke tahun baru, aktivasi edisi dengan konfirmasi tahun); **Timeline Fase per Kompetisi** CRUD (stageName, phase, start/end, deskripsi) — semua input WIB dikonversi ke UTC |
| `/admin/teams` | Registered Team | Tabel tim (search/filter/sort/paginasi), badge antrean review; detail `/admin/teams/[id]` untuk verifikasi dokumen anggota & bukti pembayaran (approve/reject + catatan revisi) |
| `/admin/documents` | Verified Team | Arsip tim terverifikasi; detail `/admin/documents/[id]` read-only |
| `/admin/demographics` | Demografi Peserta | Analisis sebaran institusi/provinsi/level, filter submitted/finalis/menang/kompetisi, export Excel/CSV (`/api/admin/demographics/export`) |
| `/admin/judges` | Manajemen Juri | Tab **Dewan Juri**: tambah/assign juri, aktif/nonaktif, reset password, hapus, **mode revisi** per babak (per kompetisi/per juri; terkunci jika hasil sudah dipublikasikan). Tab **Nilai & Catatan**: matriks nilai semua juri, edit nilai/catatan & feedback, unlock nilai |
| `/admin/submissions` | Daftar Karya | Daftar seluruh karya per kompetisi/babak, filter status penilaian, pencarian; detail `/admin/submissions/[id]` dengan tab penilaian penyisihan/final (final terkunci untuk non-finalis) |
| `/admin/results` | Results | Pilih kompetisi; lihat ranking hasil kalkulasi; **Calculate** (menyimpan draf pengumuman, top 5 finalis / juara 1–3 final), **Publish** (manual, mengirim email), switch babak aktif (`activeRound`), export CSV hasil |
| `/admin/certificate` | Cari Sertifikat | Cari & download sertifikat peserta seluruh kompetisi (preview dialog) |
| `/admin/export` | Export Sertifikat | Unduh data peserta format Excel/CSV dengan mode member/team & kategori all/finalists/winners (opsi verified only) via `GET /api/export/participants` |
| `/admin/gallery` | Gallery | CRUD item galeri (`/admin/gallery/add`, `/admin/gallery/[id]`), upload gambar ke Google Drive |
| `/admin/announcement` | Announcement (Berita) | CRUD berita/`NewsPost` (judul, konten markdown, tag `IMPORTANT`/`INFO`/`UPDATE`) — tampil di feed berita dashboard peserta |
| `/admin/already-submitted` | Redirect | Redirect ke `/admin/submissions` |

Panduan langkah demi langkah setiap halaman admin ada di [03-panduan-admin.md](./03-panduan-admin.md).

---

## 7. Fallback Statis yang Tersisa

Sebagian besar konten sudah API-driven. Fallback berikut sengaja dipertahankan (kode/konten darurat atau dekoratif):

| Lokasi | Isi | Perilaku |
|---|---|---|
| `src/config/site.ts` | `TIMELINE_EVENTS`, `REGISTRATION_DEADLINE` | Fallback timeline landing & deadline countdown bila API kompetisi kosong/gagal; **bukan** sumber jadwal operasional server |
| `src/components/twibbon/campaign-data.ts` | Frame default `/images/twiboon-frame.png`, caption default SoftDev & UI/UX | Fallback bila `twibbonFrameUrl`/`twibbonCaption` kompetisi kosong |
| `src/app/(peserta)/peserta/competition/[slug]/page.tsx` | `FALLBACK_PAYMENT_AMOUNT = "Rp80.000,-"` | Fallback tampilan biaya bila `paymentAmount` kompetisi kosong |
| `src/lib/seo.ts` | `SITE_URL = https://sevent.zetech.id` | Hardcoded untuk metadata/JSON-LD |
| `src/components/landing/competitions-section.tsx` | `LOGO_BY_SLUG` | Mapping logo per `series`; fallback `/assets/image/logo_biru.webp` |
| Halaman auth | Footer `©2026` | Statis |
| Profil peserta | Helper link twibbon | Statis |
| Landing | Hero copy, What is, Sponsorship, FAQ, CTA, Footer | Statis (konten dekoratif/informasi umum) |

---

## 8. Status & Catatan Legacy

- **Landing** sudah mengambil kompetisi, timeline, galeri, link Zoom Final, guidebook, template, biaya, TM, dan twibbon dari API.
- **Peserta** membaca guidebook/template/biaya dari `Competition` API (konstanta `RULEBOOK_LINKS` sudah dihapus dari `src/config/site.ts`).
- **Leaderboard** membaca daftar kompetisi & pengaturan tampilan dari API; `visibleAt: null` berarti langsung tayang.
- **Twibbon** membaca frame/caption per kompetisi dari API dengan fallback default.
- **Test E2E Playwright** ada di `tests/` (auth login, eligibility guard, juri scoring, live demo, profile documents, team management). Lihat [05-deployment-dan-troubleshooting.md](./05-deployment-dan-troubleshooting.md#5-testing-e2e-playwright).
