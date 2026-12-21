# 04 — Konfigurasi API dan Data

Referensi environment variable, konvensi komunikasi dengan backend, pemetaan hook frontend → endpoint, tipe data utama, serta dari mana setiap bagian UI mengambil data.

---

## 1. Environment Variables

| Variable | Wajib | Dibaca di | Keterangan |
|---|---|---|---|
| `NEXT_PUBLIC_API_URL` | Ya | `src/lib/api-client.ts` | Base URL REST API. Default fallback `http://localhost:5000` bila kosong. Trailing slash dihapus otomatis |
| `NEXT_PUBLIC_GOOGLE_LOGIN_CLIENT_ID` | Untuk login Google | `src/lib/google-auth.ts` | Client ID OAuth untuk tombol login Google; harus cocok dengan `GOOGLE_LOGIN_CLIENT_ID` di backend |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` | Opsional | `src/components/turnstile-widget.tsx` | Jika diisi, widget Cloudflare Turnstile aktif di form auth (register/login/forgot/reset) dan mengirim `turnstileToken`; backend wajib punya `TURNSTILE_SECRET_KEY`. Jika kosong, widget & verifikasi dilewati |
| `NEXT_PUBLIC_APP_URL` | Tidak dipakai | - | Ada di `.env.example`; URL SEO hardcoded di `src/lib/seo.ts` (`https://sevent.zetech.id`) |
| `NEXT_PUBLIC_GUIDEBOOK_URL` | Tidak dipakai | - | Legacy; guidebook diambil dari `Competition.rulebookUrl` API |

Contoh `.env.local` lokal:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000
NEXT_PUBLIC_GOOGLE_LOGIN_CLIENT_ID=your-google-client-id-here
# opsional:
# NEXT_PUBLIC_TURNSTILE_SITE_KEY=your-turnstile-site-key
```

Contoh produksi (Vercel):

```env
NEXT_PUBLIC_API_URL=https://sevent-be.zetech.id
NEXT_PUBLIC_GOOGLE_LOGIN_CLIENT_ID=<client-id-yang-sama-dengan-backend>
NEXT_PUBLIC_TURNSTILE_SITE_KEY=<site-key-cloudflare>
```

---

## 2. Konvensi REST API

- **Base URL**: `${NEXT_PUBLIC_API_URL}` — semua path diawali `/api/...`.
- **Format response sukses**:
  ```json
  { "success": true, "message": "Login berhasil", "data": { } }
  ```
- **Format response error**:
  ```json
  { "success": false, "message": "Pesan error", "errorDetail": { } }
  ```
- **Autentikasi**:
  - Access token JWT dikirim via header `Authorization: Bearer <accessToken>` (ditambahkan otomatis oleh `apiClient`).
  - Refresh token disimpan di cookie `httpOnly` `refreshToken`; browser mengirim otomatis karena `withCredentials: true`.
  - Access token kedaluwarsa → interceptor memanggil `POST /api/auth/refresh-token` sekali dan mengulang request.
- **Endpoint publik** (tanpa token): daftar/detail kompetisi, timeline kompetisi, galeri, berita, kriteria/summary, `GET /api/editions/active`, auth publik.
- **Endpoint ber-auth**: profil, tim, submission, juri, admin, leaderboard/ranking publik, sertifikat, export.
- **Upload**: `multipart/form-data`; `apiClient` menghapus header `Content-Type` agar boundary multipart diisi browser.
  - Dokumen user/payment/gallery: maks 5 MB per file (gambar/PDF sesuai validasi backend).
  - Submission deliverables (`file` = Proposal Karya, `originalityFile` = Proposal Orisinalitas): maks 10 MB per file.
- **Rate limit**: endpoint auth tertentu dibatasi backend (production 10 request / 15 menit per IP).
- **Timeout frontend**: 120 detik untuk request biasa (backend `server.timeout` 5 menit untuk upload ke Drive).

Dokumentasi lengkap seluruh endpoint & payload: [`../../backend-seventx/docs/03-api-reference.md`](../../backend-seventx/docs/03-api-reference.md) dan Swagger `https://sevent-be.zetech.id/api/docs` (lokal: `http://localhost:5000/api/docs`).

---

## 3. Pemetaan Fitur → Endpoint

### Publik & Auth

| Fitur | Hook / File | Endpoint | Akses |
|---|---|---|---|
| Daftar kompetisi aktif (landing, twibbon, peserta, leaderboard) | `useCompetitions` | `GET /api/competitions` | Publik |
| Detail kompetisi by slug | `useCompetition(slug)` | `GET /api/competitions/:slug` | Publik |
| Timeline per kompetisi | `useCompetitionTimeline(slug)` | `GET /api/competitions/:slug/timeline` | Publik |
| Galeri landing | `useGallery` | `GET /api/gallery` | Publik |
| Konfigurasi edisi aktif (Zoom Final, jadwal) | `useActiveEditionConfig` | `GET /api/editions/active` | Publik |
| Berita untuk peserta | `useNewsFeed` | `GET /api/news?tag=&page=&limit=` | Publik |
| Register | halaman register | `POST /api/auth/register` | Publik + Turnstile |
| Verifikasi email | halaman verify-email | `GET /api/auth/verify-email?token=` | Publik |
| Kirim ulang verifikasi | halaman verify-email | `POST /api/auth/resend-verification` | Publik + rate limit + Turnstile |
| Login | halaman login | `POST /api/auth/login` | Publik + rate limit + Turnstile |
| Login Google | `auth/google/callback` | `POST /api/auth/google` | Publik |
| Refresh sesi | `SessionProvider`, `apiClient` | `POST /api/auth/refresh-token` | Cookie refreshToken |
| Logout | `useLogout` | `POST /api/auth/logout` | Cookie |
| Lupa password | halaman forgot-password | `POST /api/auth/forgot-password` | Publik + rate limit + Turnstile |
| Reset password | halaman reset-password | `POST /api/auth/reset-password` | Publik + rate limit + Turnstile |
| Ganti password | `useChangePassword` | `POST /api/auth/change-password` | Auth |

### Peserta

| Fitur | Hook / File | Endpoint | Akses |
|---|---|---|---|
| Profil | `useUserMe`, `useUpdateProfile` | `GET/PATCH /api/user/me` | Auth |
| Dokumen user | `useUserDocuments`, `useUploadUserDocument` | `GET /api/user/documents`, `POST /api/user/documents` (multipart `file` + `type`) | PESERTA |
| Dokumen via link (twibbon/share story) | - | `POST /api/user/documents/link` | PESERTA |
| Buat tim | `useCreateTeam` | `POST /api/teams` | PESERTA |
| Gabung tim | `useJoinTeam` | `POST /api/teams/join` | PESERTA |
| Cek kode tim | halaman competition | `GET /api/teams/lookup?teamCode=` | PESERTA |
| Tim saya | `useUserTeam` | `GET /api/teams/me` | PESERTA |
| Eligibility submission | `useSubmissionEligibility` | `GET /api/teams/me/eligibility` | PESERTA |
| Ubah nama tim | `useUpdateTeamName` | `PATCH /api/teams/me` | PESERTA |
| Transfer leader | `useTransferLeadership` | `POST /api/teams/me/transfer-leadership` | PESERTA |
| Keluar/bubarkan tim | `useLeaveTeam` | `DELETE /api/teams/me` | PESERTA |
| Kick anggota | `useKickMember` | `DELETE /api/teams/:teamId/members/:memberId` | PESERTA |
| Upload bukti pembayaran | `useUploadPaymentProof` | `POST /api/teams/:id/payment-proof` | PESERTA |
| Submission saya | `useUserSubmission` | `GET /api/submissions/me` | PESERTA |
| Simpan/kirim karya | `useCreateOrUpdateSubmission` | `POST /api/submissions` (multipart `file`, `originalityFile` + field teks) | PESERTA |
| Pengumuman saya | `useMyAnnouncements` | `GET /api/announcements/me` | PESERTA |
| Leaderboard publik | halaman leaderboard | `GET /api/announcements/rankings-public?competitionSlug=&round=` | Auth |
| Detail leaderboard | halaman leaderboard detail | `GET /api/announcements/rankings-public/:submissionId?round=` | Auth |
| Pengaturan leaderboard | `useLeaderboardSettings` | `GET /api/leaderboard/settings` | Auth |
| Sertifikat | `useCertificateStatus`, `useCertificateSearch` | `GET /api/certificates/status`, `GET /api/certificates/search?q=` | Auth |
| Download sertifikat | hook sertifikat | `GET /api/certificates/:fileId/download` | Auth |

### Juri

| Fitur | Hook | Endpoint | Akses |
|---|---|---|---|
| Daftar karya | `useJudgeSubmissions` | `GET /api/judge/submissions?round=&competitionSlug=` | JURI |
| Detail karya | `useJudgeSubmissionDetail` | `GET /api/judge/submissions/:id?round=` | JURI |
| Submit nilai | `useSubmitJudgeScore` | `POST /api/judge/submissions/:id/score` | JURI |
| Rekomendasi | `useSubmitJudgeRecommendation` | `PATCH /api/judge/submissions/:id/recommendation` | JURI |
| Feedback/catatan tim | `useUpdateJudgeFeedback` | `PATCH /api/judge/submissions/:id/feedback` | JURI |
| Catatan per kriteria | `useUpdateJudgeNotes` | `PATCH /api/judge/submissions/:id/notes` | JURI |
| Ranking | `useJudgeRankings` | `GET /api/judge/rankings` | JURI |
| Pengumuman (finalis/juara) | `useJudgeAnnouncements` | `GET /api/admin/announcements?competitionSlug=&round=` | ADMIN/JURI |
| Export skor CSV | halaman dashboard juri | `GET /api/export/scores?competitionSlug=&round=` | ADMIN/JURI |

### Admin

| Fitur | Hook / File | Endpoint | Akses |
|---|---|---|---|
| Overview | `useAdminOverview` | `GET /api/admin/overview` | ADMIN |
| Kompetisi admin | halaman competitions | `GET /api/admin/competitions`, `POST /api/competitions`, `PUT /api/competitions/:slug` | ADMIN |
| Timeline admin | halaman timeline | `GET /api/admin/editions`, `GET/PUT /api/admin/editions/:year/config`, `POST /api/admin/editions/:fromYear/clone`, `POST /api/admin/editions/:year/activate`, `POST /api/competitions/:slug/timelines`, `PUT /api/competitions/timelines/:id`, `DELETE /api/competitions/timelines/:id` | ADMIN |
| Kriteria | halaman criteria | `GET /api/admin/score-criteria` / `GET /api/score-criteria`, `POST/PUT/DELETE /api/admin/score-criteria` | ADMIN |
| Tim | halaman teams | `GET /api/teams?competitionSlug=&status=`, `GET /api/teams/:id`, `PATCH /api/teams/:id/status` | ADMIN |
| Pembayaran | `useUpdatePaymentProofStatus` | `PATCH /api/teams/:id/payment-proof/status` | ADMIN |
| Dokumen user | `useAdminUserDocuments`, `useUpdateUserDocumentStatus` | `GET /api/admin/user-documents`, `PATCH /api/admin/user-documents/:id/status` | ADMIN |
| Users | `useAdminUsers` | `GET /api/admin/users` | ADMIN |
| Demografi | `useAdminDemographics` | `GET /api/admin/demographics`, `GET /api/admin/demographics/export` | ADMIN |
| Juri | `useManagedJudges`, `useCreateJudge`, `useUpdateJudge`, `useResetJudgePassword`, `useDeleteJudge` | `GET/POST /api/admin/judges`, `PATCH/DELETE /api/admin/judges/:id`, `POST /api/admin/judges/:id/reset-password` | ADMIN |
| Revisi nilai | `useRevisionSettings`, `useSetRevisionSetting` | `GET/PUT /api/admin/revision-settings` | ADMIN |
| Matriks nilai | `useJudgeScores`, `useSaveJudgeScores`, `useUnlockScores` | `GET/PATCH /api/admin/judge-scores`, `PATCH /api/admin/scores/unlock` | ADMIN |
| Submissions | `useAdminSubmissions`, `useAdminSubmissionDetail` | `GET /api/submissions`, `GET /api/submissions/:id` | ADMIN/JURI |
| Announcements | `useAdminAnnouncements` | `GET /api/admin/announcements` | ADMIN/JURI |
| Calculate/Publish | halaman results | `POST /api/admin/announcements/calculate`, `PATCH /api/admin/announcements/publish` | ADMIN |
| Gallery | `useAdminGallery`, `useCreateGalleryItem`, `useUpdateGalleryItem`, `useDeleteGalleryItem` | `GET/POST/PUT/DELETE /api/admin/gallery` | ADMIN |
| Berita | `useAdminNews`, `useCreateNews`, `useUpdateNews`, `useDeleteNews` | `GET/POST/PUT/DELETE /api/admin/news` | ADMIN |
| Sertifikat admin | `useAdminCertificateSearch` | `GET /api/admin/certificates/search?q=&competitionId=`, `GET /api/admin/certificates/:fileId/download` | ADMIN |
| Export peserta | halaman export | `GET /api/export/participants` | ADMIN |
| Leaderboard settings | `useUpdateLeaderboardSettings` | `PUT /api/leaderboard/settings` | ADMIN |

---

## 4. Tipe Data Utama (`src/types/api.ts`)

- **`Competition`**: `id`, `name`, `slug`, `series`, `year`, `description`, `minMember`, `maxMember`, `isActive`, `activeRound`, `prizePool`, `meetUrl`, `rulebookUrl`, `proposalTemplateUrl`, `paymentAmount`, `twibbonFrameUrl`, `twibbonCaption`, `certificateDriveUrl?`, `certificateEnabled?`, `timelines?`.
  - Untuk publik, `GET /api/competitions` hanya mengembalikan `isActive=true` dan **menghilangkan** `certificateDriveUrl`/`certificateEnabled`.
- **`Timeline`**: `id`, `competitionId`, `stageName`, `phase` (`REGISTRATION` | `UPLOAD_KARYA` | `PENJURIAN` | `FINAL`), `startDate`, `endDate` (ISO), `description`.
- **`EditionConfig` (publik via `/api/editions/active`)**: `year`, `label`, `preliminaryPublishAt`, `finalPublishAt`, `technicalMeetingAt`, `finalAt`, `finalZoomUrl`.
- **`LeaderboardSettings`**: `visibleAt` (ISO/null), `showNotes`, `showJudgeScores`, `showWorkLink`, `showDetailLink`, `showLeaderName`, `showTeamCode`. Fallback client (`LEADERBOARD_SETTINGS_FALLBACK`): `visibleAt: null`, `showJudgeScores/showWorkLink/showDetailLink/showLeaderName/showTeamCode: true`, `showNotes: false`.
- **`Team`**: `status` (`REVIEW`/`APPROVE`/`REJECT`), `teamCode`, `members`, `paymentProof`, `submission`.
- **`Submission`**: `status` (`DRAFT`/`SUBMITTED`), link (`githubUrl`, `demoVideoUrl`, `deploymentUrl`, `figmaUrl`, `prototypeUrl`), file (`fileUrl`, `originalityFileUrl`), `scores`, `judgeEvaluations`.

> Jika backend mengubah bentuk response, perbarui `src/types/api.ts` dan hook terkait.

---

## 5. Sumber Data Landing

| Bagian | Sumber utama | Fallback | File |
|---|---|---|---|
| Daftar kompetisi & kartu | `GET /api/competitions` (`isActive`) | Kosong → "Belum ada kompetisi aktif saat ini." | `components/landing/competitions-section.tsx` |
| Link Guidebook / Template | `competition.rulebookUrl`, `competition.proposalTemplateUrl` | Tidak ditampilkan bila kosong | `competitions-section.tsx` |
| Link Technical Meeting | `competition.meetUrl` | Tidak ditampilkan bila kosong | `competitions-section.tsx` |
| Link Zoom Final | `GET /api/editions/active` → `finalZoomUrl` (fallback backend: link 2026 jika edisi 2026) | Tidak ditampilkan bila null (mis. backend < v1.1.7) | `use-edition-config.ts`, `competitions-section.tsx` |
| Timeline landing | Timelines dari `GET /api/competitions` (semua kompetisi aktif), digabung `mergeLandingEvents()` | `TIMELINE_EVENTS` di `src/config/site.ts` bila API kosong/gagal | `timeline-section.tsx`, `lib/timeline-events.ts` |
| Countdown deadline | Akhir timeline `REGISTRATION` kompetisi API | `REGISTRATION_DEADLINE` di `src/config/site.ts` | `hero-section.tsx` |
| Galeri | `GET /api/gallery` | Skeleton/loading lalu kosong bila tidak ada | `gallery-section.tsx`, `useGallery` |
| Twibbon (frame/caption/opsi kompetisi) | `GET /api/competitions` → `twibbonFrameUrl`, `twibbonCaption`, `series` | `components/twibbon/campaign-data.ts` | `app/(public)/twibbon/page.tsx` |
| Logo kompetisi | Mapping `series` di `LOGO_BY_SLUG` | `/assets/image/logo_biru.webp` | `competitions-section.tsx` |
| Konten statis | Hero copy, What is SEVENT, Sponsorship, FAQ, CTA, Footer | - | `components/landing/*` |

Catatan penting:
- `TIMELINE_EVENTS` **hanya** fallback tampilan landing. Validasi fase (eligibility, scheduler, publish) memakai database (`Timeline` dan `EditionConfig`).
- Backend `resolveFinalZoomLink()` mengembalikan `finalZoomUrl` edisi; untuk edisi 2026 jika config kosong memakai fallback link di `backend-seventx/src/config/final-links.ts`; edisi baru tidak memakai fallback 2026.

---

## 6. Fallback & Data Statis

| Lokasi | Data | Alasan |
|---|---|---|
| `src/config/site.ts` | `TIMELINE_EVENTS`, `REGISTRATION_DEADLINE` | Fallback landing bila API gagal/kosong |
| `src/components/twibbon/campaign-data.ts` | frame default, caption SoftDev/UI/UX, daftar kompetisi | Fallback twibbon |
| `src/app/(peserta)/peserta/competition/[slug]/page.tsx` | `FALLBACK_PAYMENT_AMOUNT="Rp80.000,-"` | Fallback biaya bila `paymentAmount` null |
| `src/lib/seo.ts` | `SITE_URL` | Metadata/SEO |
| `src/components/landing/competitions-section.tsx` | `LOGO_BY_SLUG` | Aset logo per series |
| Halaman auth | footer `©2026` | Statis |
| `src/components/landing/*` | FAQ, sponsorship, hero copy, footer kontak | Konten statis |
| `src/hooks/use-leaderboard-settings.ts` | `LEADERBOARD_SETTINGS_FALLBACK` | Default jika request settings gagal/muat |

---

## 7. Caching & Invalidasi

- React Query default `staleTime` 60 detik dan `refetchOnWindowFocus: true`; data landing/kompetisi bisa tertunda hingga ~60 detik setelah admin mengubah config.
- Setelah mutasi admin, hook terkait memanggil `invalidateQueries` (mis. `adminCompetitions`, `publicEditionConfig`, `leaderboard-settings`, `certificateStatus`).
- `SessionProvider` memanggil refresh token saat mount; jika backend tidak dapat dijangkau, aplikasi lanjut tanpa sesi (halaman publik tetap tampil).
- Beberapa halaman memakai state lokal + React Query `useQuery` langsung (mis. timeline admin, results, leaderboard) dengan query key lokal.

---

## 8. Troubleshooting Data Cepat

| Gejala | Cek |
|---|---|
| Landing menampilkan timeline statis | Apakah `GET /api/competitions` mengembalikan `timelines`? Cek `NEXT_PUBLIC_API_URL`, CORS, backend hidup |
| Tombol Zoom Final tidak muncul | Backend harus ≥ `v1.1.7`; `GET /api/editions/active` → `finalZoomUrl`; isi `finalZoomUrl` di `/admin/timeline` (edisi 2026 punya fallback) |
| Guidebook/template/biaya tidak tampil | Field `rulebookUrl`/`proposalTemplateUrl`/`paymentAmount` kompetisi belum diisi di `/admin/competitions` |
| Leaderboard terkunci | `visibleAt` di `/admin/settings` belum lewat; atau `showDetailLink=false` untuk halaman detail |
| Twibbon memakai frame default | `twibbonFrameUrl` kompetisi kosong |
| Request 401 berulang | Cookie refresh tidak terkirim (cek domain/CORS/`withCredentials`, `secure` cookie di production) |
