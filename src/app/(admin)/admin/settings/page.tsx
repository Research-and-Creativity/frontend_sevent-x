"use client";

import { useState } from "react";
import { toast } from "sonner";
import { CalendarClock, Save } from "lucide-react";
import { getErrorMessageWithDefault } from "@/lib/errors";
import {
  useLeaderboardSettings,
  useUpdateLeaderboardSettings,
  type LeaderboardSettings,
} from "@/hooks/use-leaderboard-settings";

type ToggleKey = Exclude<keyof LeaderboardSettings, "visibleAt">;

const glass = "rounded-2xl border border-white/10 bg-white/[0.03] p-6";
const labelClass = "block text-xs font-medium text-white/50";
const inputClass =
  "w-full rounded-xl border border-white/15 bg-[#15161A] px-4 py-2.5 text-sm text-white outline-none transition-colors focus:border-white/40 [color-scheme:dark]";

const TOGGLES: { key: ToggleKey; label: string; hint: string }[] = [
  {
    key: "showNotes",
    label: "Catatan & masukan juri",
    hint: "Menampilkan Catatan Umum dan Catatan per Kriteria di halaman detail karya.",
  },
  {
    key: "showJudgeScores",
    label: "Tabel nilai per juri",
    hint: "Menampilkan rincian nilai tiap juri dan tiap kriteria.",
  },
  {
    key: "showWorkLink",
    label: "Tautan karya",
    hint: "Menampilkan link Live Deployment (Software Development) atau Prototype (UI/UX).",
  },
  {
    key: "showDetailLink",
    label: "Tombol Detail",
    hint: "Membuka halaman detail karya dari tabel leaderboard. Jika dimatikan, halaman detail juga ditutup.",
  },
  {
    key: "showLeaderName",
    label: "Nama leader tim",
    hint: "Menampilkan kolom Leader pada tabel leaderboard.",
  },
  {
    key: "showTeamCode",
    label: "Kode tim",
    hint: "Menampilkan kolom Kode pada tabel leaderboard.",
  },
];

const pad = (value: number) => String(value).padStart(2, "0");

/** ISO string (UTC) → nilai untuk input datetime-local (waktu lokal browser). */
function toInputValue(iso: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(
    date.getHours()
  )}:${pad(date.getMinutes())}`;
}

function formatWib(iso: string | null): string | null {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return `${date.toLocaleString("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  })} WIB`;
}

export default function AdminSettingsPage() {
  const { settings, isLoading } = useLeaderboardSettings();

  if (isLoading) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center">
        <p className="text-white/60">Memuat pengaturan...</p>
      </div>
    );
  }

  // key berubah saat pengaturan tersimpan berubah → form ikut ter-reset.
  return <LeaderboardSettingsForm key={JSON.stringify(settings)} settings={settings} />;
}

function LeaderboardSettingsForm({ settings }: { settings: LeaderboardSettings }) {
  const updateSettings = useUpdateLeaderboardSettings();

  const [visibleAtInput, setVisibleAtInput] = useState(() => toInputValue(settings.visibleAt));
  const [toggles, setToggles] = useState<Record<ToggleKey, boolean>>(() => ({
    showNotes: settings.showNotes,
    showJudgeScores: settings.showJudgeScores,
    showWorkLink: settings.showWorkLink,
    showDetailLink: settings.showDetailLink,
    showLeaderName: settings.showLeaderName,
    showTeamCode: settings.showTeamCode,
  }));

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();

    const visibleAt = visibleAtInput ? new Date(visibleAtInput) : null;
    if (visibleAt && Number.isNaN(visibleAt.getTime())) {
      toast.error("Tanggal tayang tidak valid.");
      return;
    }

    updateSettings.mutate(
      {
        visibleAt: visibleAt ? visibleAt.toISOString() : null,
        ...toggles,
      },
      {
        onSuccess: () => toast.success("Pengaturan leaderboard berhasil disimpan."),
        onError: (error) =>
          toast.error(getErrorMessageWithDefault(error, "Gagal menyimpan pengaturan leaderboard")),
      }
    );
  };

  const visibleAtIso = visibleAtInput ? new Date(visibleAtInput).toISOString() : null;
  const visibleAtLabel = formatWib(visibleAtIso);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display text-2xl font-bold text-white">Pengaturan</h1>
        <p className="mt-1 text-sm text-white/50">
          Atur apa saja yang tampil di halaman leaderboard peserta. Perubahan berlaku untuk kedua
          kompetisi dan kedua babak (penyisihan &amp; final).
        </p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <section className={glass}>
          <div className="flex items-center gap-2">
            <CalendarClock className="h-4 w-4 text-[#7D8CFF]" />
            <h2 className="text-base font-semibold text-white">Jadwal Tayang Leaderboard</h2>
          </div>
          <p className="mt-1 text-xs text-white/45">
            Sebelum tanggal ini, peserta hanya melihat pesan &ldquo;leaderboard akan tersedia
            mulai ...&rdquo;. Kosongkan untuk langsung menayangkan leaderboard.
          </p>

          <div className="mt-4 max-w-sm space-y-1.5">
            <label className={labelClass} htmlFor="leaderboard-visible-at">
              Tayang mulai
            </label>
            <input
              id="leaderboard-visible-at"
              type="datetime-local"
              value={visibleAtInput}
              onChange={(event) => setVisibleAtInput(event.target.value)}
              className={inputClass}
            />
            <p className="text-xs text-white/40">
              {visibleAtLabel
                ? `Peserta bisa melihat leaderboard mulai ${visibleAtLabel}.`
                : "Leaderboard tayang tanpa menunggu tanggal."}
            </p>
          </div>
        </section>

        <section className={glass}>
          <h2 className="text-base font-semibold text-white">Yang Ditampilkan</h2>
          <p className="mt-1 text-xs text-white/45">
            Matikan bagian yang belum ingin diperlihatkan ke peserta.
          </p>

          <div className="mt-4 space-y-3">
            {TOGGLES.map(({ key, label, hint }) => {
              const checked = toggles[key];
              return (
                <div
                  key={key}
                  className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.02] p-4"
                >
                  <div>
                    <p className="text-sm font-medium text-white">{label}</p>
                    <p className="mt-0.5 text-xs text-white/50">{hint}</p>
                  </div>
                  <button
                    type="button"
                    role="switch"
                    aria-checked={checked}
                    aria-label={label}
                    onClick={() => setToggles((prev) => ({ ...prev, [key]: !prev[key] }))}
                    className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                      checked ? "border-primary bg-primary" : "border-white/15 bg-white/10"
                    }`}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        checked ? "translate-x-6" : "translate-x-1"
                      }`}
                    />
                  </button>
                </div>
              );
            })}
          </div>
        </section>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={updateSettings.isPending}
            className="inline-flex cursor-pointer items-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-black transition-colors hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Save className="h-4 w-4" />
            {updateSettings.isPending ? "Menyimpan..." : "Simpan Pengaturan"}
          </button>
          <p className="text-xs text-white/40">
            Catatan juri tetap terlihat di dashboard peserta &amp; panel juri/admin.
          </p>
        </div>
      </form>
    </div>
  );
}
