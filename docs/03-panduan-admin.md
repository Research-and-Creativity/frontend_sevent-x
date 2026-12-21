# 03 — Panduan Admin

Panduan operasional untuk panitia yang mengelola SEVENT X melalui halaman `/admin/*`.

---

## 0. Masuk & Navigasi

1. Login dengan akun role `ADMIN` di `/login`.
2. Sidebar admin tersusun mengikuti alur kerja (accordion, dapat di-scroll, drawer di mobile):
   **Overview → Kompetisi → Timeline → Peserta & Tim → Dewan Juri → Already Submitted → Sertifikat → Web**.
3. Tombol **Log out** ada di bagian bawah sidebar.

Detail route & komponen: [02-peta-halaman-dan-fitur.md](./02-peta-halaman-dan-fitur.md#6-area-admin).

---

## 1. Overview (`/admin/dashboard`)

- Menampilkan ringkasan statistik dari `GET /api/admin/overview` dan daftar tim dari `GET /api/teams`.
- Shortcut ke detail tim untuk verifikasi.
- Data di-refresh otomatis oleh React Query saat window kembali fokus / setelah mutasi.

---

## 2. Kompetisi & Konfigurasi Publik

### 2.1 Daftar Lomba (`/admin/competitions`)

**Tambah kompetisi** — dialog "Tambah Kompetisi":
- Nama kompetisi, slug, deskripsi, min/max anggota.
- `slug` menentukan `series` dan `year` secara otomatis di backend: slug berpola `<series>-<tahun>` (mis. `mobile-app-2027` → series `mobile-app`, year 2027); tanpa akhiran tahun memakai tahun berjalan.
- Batas anggota default mengikuti series: `software-development` 3–5 orang, `ui-ux` 1–3 orang; series lain default 1–5 (dapat di-override `minMember`/`maxMember`).
- Kartu kompetisi menampilkan slug, status aktif/nonaktif, babak aktif (Penyisihan/Final), ringkasan `paymentAmount`, `rulebookUrl`, `proposalTemplateUrl`, `meetUrl`, status twibbon, dan status sertifikat.

**Edit kompetisi** — tombol **Edit** membuka modal berisi seluruh field yang dibaca landing/peserta:

| Field | Fungsi |
|---|---|
| `name`, `description` | Judul & deskripsi kartu kompetisi di landing/peserta |
| `minMember`, `maxMember` | Batas anggota tim (1–10) |
| `meetUrl` | Link Google Meet Technical Meeting (tombol TM di landing) |
| `rulebookUrl` | Link Guidebook (tombol Guidebook di landing; link guidebook di halaman kompetisi peserta) |
| `proposalTemplateUrl` | Link Template Proposal (tombol Template di landing; link template di halaman peserta) |
| `paymentAmount` | Teks biaya pendaftaran, mis. `Rp80.000,-` (ditampilkan di halaman kompetisi peserta) |
| `prizePool` | Teks total hadiah (informasi kompetisi) |
| `twibbonFrameUrl` | URL frame twibbon untuk halaman `/twibbon` |
| `twibbonCaption` | Caption siap-copy untuk halaman `/twibbon` |
| `isActive` | Menentukan tampil/tidak di daftar kompetisi publik (`GET /api/competitions` hanya mengembalikan yang aktif) |
| `activeRound` | Babak aktif penilaian juri: `PENYISIHAN` atau `FINAL` (mengubah sidebar & antrean juri) |

Validasi frontend/back: field URL (`meetUrl`, `rulebookUrl`, `proposalTemplateUrl`, `twibbonFrameUrl`) harus diawali `http://`/`https://`; `paymentAmount` maksimal 100 karakter. Kosongkan field untuk menghapus nilai (disimpan `null`).

**Sertifikat kompetisi** — modal khusus:
- `certificateDriveUrl`: link folder Google Drive berisi file sertifikat (PDF/PNG).
- `certificateEnabled`: toggle tampil/tidaknya menu **Sertifikat** di sidebar peserta untuk kompetisi ini.
- Halaman ini juga menyediakan pencarian sertifikat cepat lintas kompetisi.

> ℹ️ Data publik yang dibaca landing berasal langsung dari sini. Setelah menyimpan, landing akan menampilkan link baru pada refresh berikutnya (React Query `staleTime` 60 detik).

### 2.2 Kriteria Penilaian (`/admin/criteria`)

- Pilih kompetisi & babak (`PENYISIHAN`/`FINAL`).
- CRUD kriteria: `name`, `description`, `group`, `weight` (bobot), `maxScore`, `order`.
- Ringkasan rubrik menampilkan total bobot per babak; pastikan total bobot 100% agar perhitungan skor akhir benar.
- Kriteria dipakai konsol penilaian juri dan perhitungan ranking/finalis.

### 2.3 Pengaturan Leaderboard (`/admin/settings`)

Mengatur tampilan leaderboard publik (`LeaderboardSetting`, singleton `id="default"`):
- **Tanggal & jam tayang (`visibleAt`)**: sebelum waktu ini leaderboard terkunci (pesan jadwal tayang). Kosongkan (`null`) untuk langsung tayang.
- Toggle:
  - `showNotes` — catatan umum & catatan per kriteria,
  - `showJudgeScores` — tabel nilai per juri/kriteria,
  - `showWorkLink` — tautan karya di halaman detail,
  - `showDetailLink` — tombol Detail & akses halaman detail (mematikan ini menutup akses detail),
  - `showLeaderName` — kolom Leader,
  - `showTeamCode` — kolom Kode tim.
- Perubahan disimpan via `PUT /api/leaderboard/settings` dan langsung memengaruhi `GET /api/announcements/rankings-public*`.

---

## 3. Timeline & Manajemen Edisi (`/admin/timeline`)

Halaman ini menggabungkan tiga hal. Semua input waktu diisi dalam **WIB (Asia/Jakarta)**, lalu disimpan sebagai UTC.

### 3.1 Jadwal Edisi

Berlaku untuk seluruh kompetisi dalam edisi terpilih; sumber jadwal untuk pengumuman otomatis, email TM, email Zoom final, dan link Zoom Final di landing:

| Field | Dampak |
|---|---|
| Label edisi | Teks edisi (mis. `SEVENT X 2026`) |
| Link Zoom Final | Tampil sebagai tombol **Zoom Final** di landing (via `GET /api/editions/active` → `finalZoomUrl`) |
| Pengumuman Penyisihan (auto-publish) | Waktu scheduler auto-publish hasil penyisihan |
| Pengumuman Final | Jadwal referensi pengumuman final (final tetap dipublish manual admin) |
| Technical Meeting Final | Teks jadwal TM di email finalis (fallback 2026 untuk edisi 2026) |
| Pelaksanaan Final | Teks jadwal final di email |
| Mulai / Batas akhir kirim email Zoom | Jendela scheduler mengirim email link Zoom ke finalis yang pengumumannya sudah terbit |
| Auto-publish pengumuman penyisihan | Master switch scheduler auto-publish |
| Kirim email Zoom final otomatis | Master switch scheduler email Zoom |

> Untuk edisi selain 2026, jadwal/link **tidak** memakai fallback 2026; isi manual di sini. Untuk edisi 2026, nilai fallback ada di backend `src/config/final-links.ts`.

### 3.2 Manajemen Edisi

- **Clone edisi (buat draft)**: menyalin kompetisi (slug `<series>-<tahunBaru>`, `isActive=false`), timeline, kriteria, dan assignment juri dari tahun sumber ke tahun baru; folder/sertifikat direset (`certificateDriveUrl=null`, `certificateEnabled=false`); `activeRound=PENYISIHAN`. Tahun baru harus > tahun sumber dan maksimal +5 tahun; gagal jika edisi tujuan sudah ada.
- **Aktifkan edisi**: mengetik tahun konfirmasi lalu klik **Aktifkan Edisi**. Aktivasi menonaktifkan kompetisi edisi lain (`isActive=false`) dan mengaktifkan kompetisi edisi terpilih. Edisi aktif menentukan `GET /api/editions/active` dan konfigurasi edisi default backend.

### 3.3 Timeline Fase per Kompetisi

- Pilih kompetisi, lalu tambah/edit/hapus fase: `stageName` (tampil di landing), `phase` (`REGISTRATION`, `UPLOAD_KARYA`, `PENJURIAN`, `FINAL`), `startDate`, `endDate`, `description`.
- Validasi: `endDate` harus setelah `startDate`.
- Fase `UPLOAD_KARYA` yang sedang aktif menjadi syarat eligibility submit karya peserta.
- Fase `PENJURIAN` dengan nama stage mengandung kata "Pengumuman" menjadi gerbang tanggal publish pengumuman penyisihan (fallback selain `EditionConfig.preliminaryPublishAt`) dan fallback auto-publish.
- Timeline semua kompetisi aktif digabung menjadi kartu timeline di landing (fase dengan rentang tanggal identik digabung, prioritas `REGISTRATION`).

---

## 4. Peserta & Tim

### 4.1 Registered Team (`/admin/teams`)

- Tabel semua tim dengan search, filter, sort, paginasi; badge jumlah review tertunda di sidebar.
- Klik tim → `/admin/teams/[id]`:
  - Melihat profil tim, anggota, dokumen tiap anggota (`TWIBBON`, `SHARE_STORY`, `KTM`, `INSTAGRAM_FOLLOW`), dan bukti pembayaran.
  - **Approve/Reject dokumen anggota** (reject menyertakan catatan revisi; peserta melihatnya di halaman profil).
  - **Approve/Reject bukti pembayaran** — status pembayaran dan status tim disinkronkan: `APPROVE` → tim `APPROVE`, `REJECT` → tim `REJECT`. Email notifikasi dikirim ke seluruh anggota.
  - File di Google Drive di-rename dengan suffix `_APPROVED`/`_REJECTED`.
- Tim berstatus `APPROVE` masuk antrean penilaian juri.

### 4.2 Verified Team (`/admin/documents`)

- Arsip read-only tim berstatus terverifikasi; detail `/admin/documents/[id]`.

### 4.3 Demografi Peserta (`/admin/demographics`)

- Ringkasan sebaran peserta: institusi, provinsi, level pendidikan, filter submitted/finalis/menang/kompetisi, status.
- Export Excel/CSV via `GET /api/admin/demographics/export`.

---

## 5. Dewan Juri (`/admin/judges`)

Dua tab:

### 5.1 Dewan Juri

- **Tambah juri**: pilih kompetisi, cari akun user yang sudah ada atau isi nama/email/institusi untuk membuat akun juri; jika akun sudah ada akan ditautkan. Juri ditugaskan per kompetisi & tahun edisi (unique `[userId, year]`).
- Edit data juri, **reset password**, nonaktifkan (`isActive=false`), atau hapus. Hapus hanya berhasil jika juri belum punya riwayat penilaian/evaluasi/dokumen/berita; jika sudah ada, nonaktifkan akunnya agar riwayat tetap tersimpan.
- **Mode revisi** per babak (`PENYISIHAN`/`FINAL`): aktif/nonaktif untuk seluruh kompetisi atau override per juri. Mode revisi memungkinkan juri mengubah nilai yang sudah terkunci. Toggle otomatis terkunci jika hasil babak tersebut sudah dipublikasikan.

### 5.2 Nilai & Catatan

- Matriks nilai seluruh tim × juri untuk kompetisi & babak terpilih.
- Admin dapat mengedit nilai per kriteria, catatan per kriteria, catatan/evaluasi untuk tim, dan feedback.
- **Unlock** nilai yang terkunci bila diperlukan koreksi; setiap perubahan tercatat di `ScoreAudit`.
- Nilai tidak dapat diubah setelah babak dipublikasikan (sesuai aturan backend).

---

## 6. Karya & Hasil (`/admin/submissions`, `/admin/results`)

### 6.1 Daftar Karya (`/admin/submissions`)

- Filter kompetisi, babak, status penilaian (completed/partial/pending/evaluated), search, sorting.
- Detail `/admin/submissions/[id]`: informasi tim & karya, link/file karya, skor juri, feedback, rekomendasi finalis/waitlist, timeline; tab babak final dinonaktifkan untuk tim yang bukan finalis.

### 6.2 Results (`/admin/results`)

Alur standar:

1. Pilih kompetisi dan babak (`PENYISIHAN` / `FINAL`).
2. **Calculate** — backend menghitung ranking dengan *Average of Averages* (rata-rata nilai tiap juri lalu dirata-rata antar juri), lalu menyimpan draf `Announcement` (`publishedAt=null`). Aturan:
   - **PENYISIHAN**: 5 tim teratas yang punya skor ditandai `isFinalist=true` (top 5 finalis).
   - **FINAL**: 3 tim teratas yang punya skor diberi `rank` 1/2/3 (Juara 1–3).
   - Tie-breaker: skor akhir → (khusus FINAL) rata-rata kriteria berbobot tertinggi berurutan → waktu submit paling awal.
3. **Publish** — memvalidasi kesiapan (minimal ada juri, ada karya terkirim, dan *semua* karya terkirim sudah dinilai lengkap seluruh juri), lalu menandai `publishedAt` dan mengirim email ke ketua tim (finalis juara 1–3 mendapat email juara; babak penyisihan finalis mendapat info TM + link Meet). Publikasi **tidak bisa dihitung ulang** setelah terbit (409).
   - `PENYISIHAN`: publish manual hanya diizinkan mulai tanggal pengumuman pada timeline; scheduler auto-publish juga berjalan tiap 60 detik bila `EditionConfig.autoPublishEnabled` dan waktu tercapai.
   - `FINAL`: selalu publish **manual** oleh admin kapan pun readiness terpenuhi.
4. **Switch babak aktif** (`PENYISIHAN` ↔ `FINAL`) mengubah `activeRound` kompetisi sehingga antrean juri & sidebar juri mengikuti babak baru.
5. **Export CSV** ranking untuk arsip.

> Setelah publish, perubahan nilai tidak diizinkan lewat UI juri/admin (kecuali mekanisme revisi yang diatur sebelum publish). Email bersifat idempoten via `NotificationLog`; kegagalan kirim dicoba ulang scheduler tiap 15 menit.

---

## 7. Sertifikat & Export

- **Cari Sertifikat (`/admin/certificate`)**: cari file sertifikat seluruh kompetisi (berdasarkan nama peserta di nama file/folder Google Drive), preview dan download.
- **Export Sertifikat (`/admin/export`)**:
  - Pilih mode **member** atau **team**.
  - Tersedia 3 kategori: **Sertifikat Peserta** (semua peserta), **Finalis**, **Juara**.
  - Pilih kompetisi (atau semua), filter peserta terverifikasi (`verifiedOnly`), format **Excel (.xlsx)** atau **CSV** (kompatibel Canva Bulk Create/Figma).
  - Endpoint: `GET /api/export/participants?category=all|finalists|winners&competitionSlug=&verifiedOnly=true|false&format=xlsx|csv&mode=member|team`.

---

## 8. Konten Web

### 8.1 Gallery (`/admin/gallery`)

- CRUD item galeri (`title`, gambar). Tambah di `/admin/gallery/add`, detail/edit di `/admin/gallery/[id]`.
- Gambar diunggah ke Google Drive (`POST /api/admin/gallery` multipart, `PUT /api/admin/gallery/:id`).
- Galeri tampil di section **Gallery** landing page (`GET /api/gallery`).

### 8.2 Announcement / Berita (`/admin/announcement`)

- CRUD `NewsPost`: `title`, `content` (markdown), `tag` (`IMPORTANT`, `INFO`, `UPDATE`).
- Berita tampil di feed dashboard peserta (`GET /api/news`), terpisah dari **pengumuman hasil lomba** yang dikelola di `/admin/results`.

---

## 9. Peta Konfigurasi → Lokasi Admin

| Yang ingin diubah | Lokasi UI | Field / aksi |
|---|---|---|
| Nama, deskripsi, batas anggota, status aktif kompetisi | `/admin/competitions` → Edit | `name`, `description`, `minMember`, `maxMember`, `isActive` |
| Link Guidebook, Template Proposal, biaya, hadiah | `/admin/competitions` → Edit | `rulebookUrl`, `proposalTemplateUrl`, `paymentAmount`, `prizePool` |
| Link Google Meet (TM) | `/admin/competitions` → Edit | `meetUrl` |
| Frame & caption twibbon | `/admin/competitions` → Edit | `twibbonFrameUrl`, `twibbonCaption` |
| Babak aktif juri | `/admin/competitions` → Edit atau `/admin/results` | `activeRound` |
| Sertifikat peserta (folder & toggle menu) | `/admin/competitions` → modal Sertifikat | `certificateDriveUrl`, `certificateEnabled` |
| Kriteria & bobot penilaian | `/admin/criteria` | CRUD kriteria |
| Jadwal landing (timeline fase) | `/admin/timeline` → Timeline Fase per Kompetisi | `stageName`, `phase`, `startDate`, `endDate`, `description` |
| Link Zoom Final landing | `/admin/timeline` → Jadwal Edisi | `finalZoomUrl` |
| Jadwal pengumuman, TM, final, jendela email Zoom, auto-publish | `/admin/timeline` → Jadwal Edisi | field jadwal & toggle |
| Clone/aktifkan edisi tahunan | `/admin/timeline` → Manajemen Edisi | Clone / Aktifkan |
| Leaderboard tayang & kolom | `/admin/settings` | `visibleAt` + 6 toggle |
| Juri, penugasan, revisi nilai | `/admin/judges` | tab Dewan Juri & Nilai |
| Verifikasi dokumen & pembayaran | `/admin/teams/[id]` | Approve/Reject |
| Hitung & publish finalis/juara | `/admin/results` | Calculate / Publish |
| Galeri landing | `/admin/gallery` | CRUD |
| Berita dashboard peserta | `/admin/announcement` | CRUD NewsPost |
| Verifikasi email/SMTP, Google Drive, JWT | Backend `.env` (bukan UI) | lihat docs backend |

---

## 10. Checklist Operasional Singkat

**Menjelang pendaftaran**
1. Pastikan edisi & kompetisi aktif benar, `isActive` sesuai.
2. Isi field publik kompetisi (guidebook, template, biaya, TM, twibbon), periksa landing.
3. Atur timeline fase (`REGISTRATION`, `UPLOAD_KARYA`, `PENJURIAN`, `FINAL`).
4. Atur pengaturan leaderboard (sembunyikan dulu via `visibleAt` bila belum ingin tayang).

**Saat penilaian**
1. Assign juri di `/admin/judges`; pastikan mode revisi sesuai kebutuhan.
2. Verifikasi tim/dokumen/pembayaran di `/admin/teams/[id]`.
3. Pantau progres penilaian di `/admin/submissions`.

**Pengumuman**
1. Calculate penyisihan di `/admin/results` → cek top 5 → Publish (atau biarkan auto-publish pada jadwal).
2. Ubah `activeRound` ke `FINAL` saat penilaian final dimulai.
3. Calculate & Publish final (juara 1–3) secara manual.
4. Pastikan email Zoom terkirim sesuai jendela waktu (`/admin/timeline` → Jadwal Edisi).
5. Atur `visibleAt` leaderboard di `/admin/settings` saat siap tayang.
6. Cari/unduh sertifikat di `/admin/certificate` atau export data di `/admin/export`.
