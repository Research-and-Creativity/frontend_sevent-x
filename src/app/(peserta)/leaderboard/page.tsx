"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { apiClient } from "@/lib/api-client";
import { useLeaderboardSettings } from "@/hooks/use-leaderboard-settings";
import { useCompetitions } from "@/hooks/use-peserta";

interface RankingItem {
  rank: number;
  teamId: string;
  teamName: string;
  teamCode: string;
  leaderName: string | null;
  finalScore: number;
  isFinalist: boolean;
  winnerRank?: number | null;
  submissionId: string | null;
  competition?: string;
  // hasSubmission opsional, fallback ke submissionId
  hasSubmission?: boolean;
}

interface LeaderboardPayload {
  competition: string;
  competitionSlug: string | null;
  round: string;
  published: boolean;
  rankings: RankingItem[];
}

const ROUNDS = [
  { value: "PENYISIHAN", label: "Penyisihan" },
  { value: "FINAL", label: "Final" },
];

const SELECT_CLASS =
  "rounded-lg border border-white/20 bg-[#15161A] px-3 py-2 text-sm text-white focus:outline-none focus:border-white/50 cursor-pointer [&>option]:bg-[#15161A]";

// Waktu saat halaman dibuka, dibekukan di level modul supaya render tetap murni.
const PAGE_LOADED_AT = Date.now();

function podiumRowClass(rank: number): string {
  switch (rank) {
    case 1:
      return "bg-amber-400/10 border-l-2 border-l-amber-400/70";
    case 2:
      return "bg-slate-300/10 border-l-2 border-l-slate-300/60";
    case 3:
      return "bg-orange-500/10 border-l-2 border-l-orange-500/60";
    default:
      return "border-l-2 border-l-transparent";
  }
}

function rankBadge(
  round: string,
  item: RankingItem
): { label: string; className: string } | null {
  if (round === "FINAL") {
    const w = item.winnerRank ?? null;
    if (w === 1) {
      return {
        label: "Juara 1",
        className: "bg-amber-400/15 text-amber-300 border-amber-400/40",
      };
    }
    if (w === 2) {
      return {
        label: "Juara 2",
        className: "bg-slate-300/15 text-slate-200 border-slate-300/40",
      };
    }
    if (w === 3) {
      return {
        label: "Juara 3",
        className: "bg-orange-500/15 text-orange-300 border-orange-500/40",
      };
    }
    // Peringkat 4-5 pada babak final = finalis (tanpa highlight).
    if (item.rank <= 5) {
      return {
        label: "Finalis",
        className: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
      };
    }
    return null;
  }

  // Babak penyisihan: 5 besar (finalis) diberi badge, tanpa highlight.
  if (item.isFinalist) {
    return {
      label: "Finalis",
      className: "bg-emerald-500/15 text-emerald-300 border-emerald-500/30",
    };
  }
  return null;
}

export function LeaderboardPage() {
  // Tanggal tayang & kolom yang tampil diatur admin lewat /admin/settings.
  const { settings, isLoading: isSettingsLoading } = useLeaderboardSettings();
  const visibleAt = settings.visibleAt ? new Date(settings.visibleAt) : null;
  const isAvailable = !visibleAt || PAGE_LOADED_AT >= visibleAt.getTime();

  const { data: competitions = [], isLoading: isCompetitionsLoading } = useCompetitions();
  const competitionOptions = competitions
    .filter((c) => c.isActive)
    .map((c) => ({ slug: c.slug, name: c.name, series: c.series }));

  const [selectedCompetitionSlug, setSelectedCompetitionSlug] = useState("");
  const [round, setRound] = useState<string>("PENYISIHAN");
  const selectedIsValid = competitionOptions.some(
    (c) => c.slug === selectedCompetitionSlug,
  );
  const competitionSlug = selectedIsValid
    ? selectedCompetitionSlug
    : competitionOptions[0]?.slug ?? "";

  const { data, isLoading, isError } = useQuery<LeaderboardPayload | null>({
    queryKey: ["leaderboard-public", competitionSlug, round],
    queryFn: async () => {
      if (!isAvailable || !competitionSlug) return null;
      const res = await apiClient.get("/api/announcements/rankings-public", {
        params: { competitionSlug, round },
      });
      const result = res.data;
      const payload = result?.data ?? result;
      if (!payload) return null;
      return {
        competition: payload.competition || "Semua Kompetisi",
        competitionSlug: payload.competitionSlug ?? null,
        round: payload.round || round,
        published: payload.published === true,
        rankings: Array.isArray(payload.rankings) ? payload.rankings : [],
      } as LeaderboardPayload;
    },
    staleTime: 5 * 60 * 1000,
    enabled: isAvailable && !isCompetitionsLoading && Boolean(competitionSlug),
  });

  const competitionLabel =
    competitionOptions.find(
      (c) => c.slug === competitionSlug || c.series === competitionSlug,
    )?.name ?? competitionSlug;
  const roundLabel = ROUNDS.find((r) => r.value === round)?.label ?? round;

  const visibleAtLabel = visibleAt?.toLocaleString("id-ID", {
    dateStyle: "long",
    timeStyle: "short",
    timeZone: "Asia/Jakarta",
  });

  // Tunggu pengaturan selesai dimuat supaya tidak muncul pesan "belum tersedia"
  // sesaat padahal leaderboard sudah tayang.
  if (isSettingsLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <p className="text-white/60">Loading leaderboard...</p>
      </div>
    );
  }

  // Jika belum tanggal, tampilkan pesan menunggu
  if (!isAvailable) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="text-center">
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-white/10 border border-white/20 flex items-center justify-center">
            <div className="w-10 h-10 text-white/60 flex items-center justify-center rounded-full bg-white/20">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
                <line x1="7" y1="6" x2="17" y2="6" />
                <line x1="7" y1="12" x2="17" y2="12" />
                <line x1="3" y1="4" x2="9" y2="4" />
                <line x1="15" y1="4" x2="21" y2="4" />
                <line x1="3" y1="20" x2="9" y2="20" />
                <line x1="15" y1="20" x2="21" y2="20" />
              </svg>
            </div>
          </div>
          <h1 className="font-display text-2xl font-bold text-white mb-4">Leaderboard</h1>
          <p className="text-white/60 text-lg mb-8">
            Leaderboard akan tersedia mulai{" "}
            <strong>{visibleAtLabel ?? "waktu yang akan diumumkan panitia"}</strong>.
          </p>
          <p className="text-white/50 text-sm">
            Silakan kembali pada tanggal tersebut untuk melihat peringkat tim.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-2xl font-bold text-white">Leaderboard</h1>
          <p className="mt-1 text-sm text-white/50">
            {competitionLabel} — Babak {roundLabel}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            value={competitionSlug}
            onChange={(e) => setSelectedCompetitionSlug(e.target.value)}
            className={SELECT_CLASS}
            disabled={competitionOptions.length === 0}
          >
            {competitionOptions.length === 0 && (
              <option value="">Belum ada kompetisi aktif</option>
            )}
            {competitionOptions.map((c) => (
              <option key={c.slug} value={c.slug}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            value={round}
            onChange={(e) => setRound(e.target.value)}
            className={SELECT_CLASS}
          >
            {ROUNDS.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </select>
          <a
            href="/peserta/dashboard"
            className="text-sm text-[#7D8CFF] hover:text-white transition-colors"
          >
            Kembali ke Dashboard
          </a>
        </div>
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center p-10">
          <p className="text-white/60">Loading leaderboard...</p>
        </div>
      ) : isError || !data ? (
        <div className="flex items-center justify-center p-10">
          <p className="text-white/60">Tidak ada data leaderboard.</p>
        </div>
      ) : !data.published ? (
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-10 text-center">
          <p className="text-white/70">
            Hasil babak <strong className="text-white">{roundLabel}</strong> untuk{" "}
            <strong className="text-white">{competitionLabel}</strong> belum
            dipublikasikan oleh panitia.
          </p>
          <p className="mt-2 text-sm text-white/40">
            Silakan cek kembali nanti.
          </p>
        </div>
      ) : data.rankings.length === 0 ? (
        <div className="flex items-center justify-center p-10">
          <p className="text-white/60">Belum ada data ranking.</p>
        </div>
      ) : (
        <table className="w-full bg-white/2 rounded-xl overflow-hidden">
          <thead>
            <tr className="text-white text-sm border-b border-white/10">
              <th className="p-4 text-left">#</th>
              <th className="p-4 text-left">Tim</th>
              {settings.showTeamCode && <th className="p-4 text-left">Kode</th>}
              {settings.showLeaderName && <th className="p-4 text-left">Leader</th>}
              <th className="p-4 text-left text-[#7D8CFF]">Skor Akhir</th>
              {settings.showDetailLink && <th className="p-4 text-left">Detail</th>}
            </tr>
          </thead>
          <tbody>
            {data.rankings.map((r) => {
              const rank: number = r.rank;
              const isPodium = round === "FINAL" && rank <= 3;
              const badge = rankBadge(round, r);
              const hasSubmission: boolean =
                r.hasSubmission ?? Boolean(r.submissionId);

              return (
                <tr
                  key={r.teamId}
                  className={`border-b border-white/10 transition-colors ${
                    isPodium ? podiumRowClass(rank) : "hover:bg-white/5"
                  }`}
                >
                  <td className="p-4 text-medium font-sans">{rank}</td>
                  <td className="p-4">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span>{r.teamName}</span>
                      {badge && (
                        <span
                          className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      )}
                    </div>
                  </td>
                  {settings.showTeamCode && <td className="p-4">{r.teamCode}</td>}
                  {settings.showLeaderName && <td className="p-4">{r.leaderName || "-"}</td>}
                  <td className="p-4 text-[#7D8CFF] font-medium">
                    {r.finalScore.toFixed(2)}
                  </td>
                  {settings.showDetailLink && (
                    <td className="p-4">
                      {hasSubmission && r.submissionId ? (
                        <Link
                          href={`/leaderboard/${r.submissionId}?round=${round}`}
                          className="text-[#7D8CFF] hover:text-white transition-colors text-xs font-medium"
                        >
                          Detail
                        </Link>
                      ) : (
                        <span className="text-white/30">-</span>
                      )}
                    </td>
                  )}
                </tr>              );
            })}
          </tbody>
        </table>
      )}
    </div>
  );
}

export default LeaderboardPage;
