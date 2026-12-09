"use client";

import { useState } from "react";
import type { TeamAnnouncementEvaluation } from "@/types/api";
import { AnnouncementScoringTable } from "@/components/peserta/announcement-scoring-table";

export type ScoringRound = "PENYISIHAN" | "FINAL";

interface RoundScoringTabsProps {
  penyisihanEvaluation?: TeamAnnouncementEvaluation | null;
  finalEvaluation?: TeamAnnouncementEvaluation | null;
  compact?: boolean;
}

const roundLabels: Record<ScoringRound, string> = {
  PENYISIHAN: "Hasil Penyisihan",
  FINAL: "Hasil Final",
};

export function RoundScoringTabs({
  penyisihanEvaluation = null,
  finalEvaluation = null,
  compact = false,
}: RoundScoringTabsProps) {
  const hasPenyisihan = (penyisihanEvaluation?.judgeBreakdown?.length ?? 0) > 0;
  const hasFinal = (finalEvaluation?.judgeBreakdown?.length ?? 0) > 0;
  const availableRounds = ([
    hasPenyisihan ? "PENYISIHAN" : null,
    hasFinal ? "FINAL" : null,
  ].filter(Boolean) as ScoringRound[]);

  const [activeRound, setActiveRound] = useState<ScoringRound>(
    hasPenyisihan ? "PENYISIHAN" : "FINAL"
  );

  if (availableRounds.length === 0) return null;

  const currentRound = availableRounds.includes(activeRound)
    ? activeRound
    : availableRounds[0];
  const currentEvaluation =
    currentRound === "FINAL" ? finalEvaluation : penyisihanEvaluation;

  return (
    <div className="mt-2 space-y-4">
      <div
        className="flex flex-wrap gap-2 border-b border-white/10 pb-3"
        role="tablist"
        aria-label="Pilihan tampilan hasil penilaian"
      >
        {availableRounds.map((round) => {
          const selected = currentRound === round;
          return (
            <button
              key={round}
              type="button"
              role="tab"
              aria-selected={selected}
              onClick={() => setActiveRound(round)}
              className={`rounded-full border px-4 py-2 text-sm font-medium transition-colors ${
                selected
                  ? "border-[#7D8CFF] bg-[#7D8CFF]/15 text-white"
                  : "border-white/20 bg-white/[0.03] text-white/60 hover:bg-white/[0.06] hover:text-white"
              }`}
            >
              {roundLabels[round]}
            </button>
          );
        })}
      </div>

      {currentEvaluation ? (
        <AnnouncementScoringTable
          evaluation={currentEvaluation}
          compact={compact}
        />
      ) : null}
    </div>
  );
}
