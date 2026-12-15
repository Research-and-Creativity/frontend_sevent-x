"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useParams, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import { apiClient } from "@/lib/api-client";
import { AnnouncementScoringTable } from "@/components/peserta/announcement-scoring-table";
import { useLeaderboardSettings } from "@/hooks/use-leaderboard-settings";
import type { TeamAnnouncementEvaluation } from "@/types/api";

interface WorkLink {
  label: string;
  url: string;
  type: string;
}

interface LeaderboardDetail {
  submissionId: string;
  teamId: string;
  teamName: string;
  teamCode: string;
  leaderName: string | null;
  competition: string;
  competitionSlug: string;
  round: string;
  rank: number;
  projectTitle: string;
  finalScore: number;
  isFullyScored: boolean;
  isFinalist: boolean;
  winnerRank?: number | null;
  recommendationTally: { FINALIST: number; WAITLIST: number };
  submittedAt: string | null;
  workLink: WorkLink | null;
  evaluation: TeamAnnouncementEvaluation;
}

function StatusBadge({ round, isFinalist, winnerRank }: { round: string; isFinalist: boolean; winnerRank?: number | null }) {
  if (round === "FINAL") {
    const w = winnerRank ?? null;
    if (w === 1) {
      return (
        <span className="rounded-full border border-amber-400/40 bg-amber-400/15 px-2.5 py-0.5 text-xs font-semibold text-amber-300">
          Juara 1
        </span>
      );
    }
    if (w === 2) {
      return (
        <span className="rounded-full border border-slate-300/40 bg-slate-300/15 px-2.5 py-0.5 text-xs font-semibold text-slate-200">
          Juara 2
        </span>
      );
    }
    if (w === 3) {
      return (
        <span className="rounded-full border border-orange-500/40 bg-orange-500/15 px-2.5 py-0.5 text-xs font-semibold text-orange-300">
          Juara 3
        </span>
      );
    }
    // Di babak final, tim yang tampil di ranking adalah finalis.
    return (
      <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
        Finalis
      </span>
    );
  }

  if (isFinalist) {
    return (
      <span className="rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-300">
        Finalis
      </span>
    );
  }

  return (
    <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-xs font-semibold text-white/50">
      Tidak Lolos
    </span>
  );
}

function LeaderboardDetailContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const { settings } = useLeaderboardSettings();
  const submissionIdRaw = params.submissionId;
  const submissionId = Array.isArray(submissionIdRaw) ? submissionIdRaw[0] : submissionIdRaw;
  const round = searchParams.get("round") === "FINAL" ? "FINAL" : "PENYISIHAN";

  const { data, isLoading, isError } = useQuery<LeaderboardDetail>({
    queryKey: ["leaderboard-public-detail", submissionId, round],
    queryFn: async () => {
      const res = await apiClient.get(`/api/announcements/rankings-public/${submissionId}`, {
        params: { round },
      });
      const result = res.data;
      const payload = result?.data ?? result;
      return payload as LeaderboardDetail;
    },
    staleTime: 5 * 60 * 1000,
    enabled: Boolean(submissionId),
  });

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <p className="text-white/60">Loading detail karya...</p>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="text-center">
          <p className="text-white/60 mb-4">Karya tidak ditemukan atau belum tersedia.</p>
          <Link href="/leaderboard" className="text-[#7D8CFF] hover:text-white transition-colors text-sm">
            Kembali ke Leaderboard
          </Link>
        </div>
      </div>
    );
  }

  const evaluation: TeamAnnouncementEvaluation = data.evaluation ?? {
    finalScore: data.finalScore,
    isFullyScored: data.isFullyScored,
    judgeBreakdown: [],
    submittedAt: data.submittedAt,
    tieBreaker: null,
  };

  const workLinkUrl = data.workLink?.url ?? null;

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between flex-wrap gap-3">
        <Link href="/leaderboard" className="text-[#7D8CFF] hover:text-white transition-colors text-sm">
          ← Kembali ke Leaderboard
        </Link>
        <a
          href="/peserta/dashboard"
          className="text-white/50 hover:text-white transition-colors text-sm"
        >
          Dashboard
        </a>
      </div>

      <div className="rounded-xl border border-white/10 bg-white/[0.02] p-6">
        <div className="flex flex-wrap items-center gap-3 mb-3">
          <h1 className="font-display text-2xl font-bold text-white">{data.teamName}</h1>
          <span className="rounded-full border border-white/20 bg-white/10 px-2.5 py-0.5 text-xs text-white/70">
            #{data.rank}
          </span>
          <StatusBadge round={data.round ?? round} isFinalist={data.isFinalist} winnerRank={data.winnerRank} />
        </div>

        <div className="grid grid-cols-1 gap-3 text-sm text-white/80 sm:grid-cols-2">
          <div>
            <span className="block text-xs text-white/50">Kompetisi</span>
            <span>{data.competition}</span>
          </div>
          <div>
            <span className="block text-xs text-white/50">Babak</span>
            <span>{(data.round ?? round) === "FINAL" ? "Final" : "Penyisihan"}</span>
          </div>
          {settings.showTeamCode && (
            <div>
              <span className="block text-xs text-white/50">Kode Tim</span>
              <span>{data.teamCode || "-"}</span>
            </div>
          )}
          {settings.showLeaderName && (
            <div>
              <span className="block text-xs text-white/50">Leader</span>
              <span>{data.leaderName || "-"}</span>
            </div>
          )}
          <div>
            <span className="block text-xs text-white/50">Karya</span>
            <span>{data.projectTitle || "-"}</span>
          </div>
        </div>

        <div className="mt-4">
          <span className="block text-xs text-white/50 mb-1">Skor Akhir</span>
          <span className="font-display text-2xl font-bold text-[#7D8CFF]">
            {(data.finalScore ?? 0).toFixed(2)}
          </span>
        </div>
      </div>

      {/* Karya peserta: SD = Live Deployment, UI/UX = Prototype */}
      {settings.showWorkLink && (
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-6">
          <h2 className="text-base font-semibold text-white mb-4">
            Karya Peserta
            {data.workLink?.label ? ` — ${data.workLink.label}` : ""}
          </h2>

          {workLinkUrl ? (
            <a
              href={workLinkUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-lg border border-white/20 bg-white/[0.03] px-4 py-2.5 text-sm font-medium text-[#7D8CFF] hover:text-white hover:border-white/40 transition-colors break-all"
            >
              {data.workLink?.label ?? "Buka Karya"}
              <span className="text-white/50 text-xs">{workLinkUrl}</span>
            </a>
          ) : (
            <p className="text-sm text-white/50">
              {data.competitionSlug === "software-development"
                ? "Link Live Deployment belum tersedia."
                : data.competitionSlug === "ui-ux"
                ? "Link Prototype belum tersedia."
                : "Link karya belum tersedia."}
            </p>
          )}
        </div>
      )}

      {/* Semua nilai juri per kriteria + per juri */}
      {settings.showJudgeScores && (
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-6">
          <h2 className="text-base font-semibold text-white mb-2">Semua Nilai Juri</h2>
          <AnnouncementScoringTable evaluation={evaluation} showNotes={settings.showNotes} />
        </div>
      )}
    </div>
  );
}

export function LeaderboardDetailPage() {
  return (
    <Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center p-6">
          <p className="text-white/60">Loading detail karya...</p>
        </div>
      }
    >
      <LeaderboardDetailContent />
    </Suspense>
  );
}

export default LeaderboardDetailPage;
