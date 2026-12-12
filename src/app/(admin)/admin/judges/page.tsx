"use client";

import { useState } from "react";
import { useAdminCompetitions } from "@/hooks/use-judge-management";
import { JudgesTab } from "./judges-tab";
import { ScoresTab } from "./scores-tab";

type Tab = "judges" | "scores";

export default function AdminJudgesPage() {
  const [tab, setTab] = useState<Tab>("judges");
  const { data: competitions = [] } = useAdminCompetitions();

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div>
        <h1 className="font-display text-2xl font-semibold tracking-tight text-white">
          Manajemen Juri
        </h1>
        <p className="mt-1 text-sm text-white/45">
          Kelola akun juri, penugasan kompetisi, dan revisi nilai.
        </p>
      </div>

      <div className="inline-flex rounded-lg border border-white/10 bg-white/[0.02] p-1">
        <button
          type="button"
          onClick={() => setTab("judges")}
          className={`rounded-md px-4 py-2 text-xs font-medium transition-colors ${
            tab === "judges"
              ? "bg-white text-[#15161A]"
              : "text-white/50 hover:text-white"
          }`}
        >
          Dewan Juri
        </button>
        <button
          type="button"
          onClick={() => setTab("scores")}
          className={`rounded-md px-4 py-2 text-xs font-medium transition-colors ${
            tab === "scores"
              ? "bg-white text-[#15161A]"
              : "text-white/50 hover:text-white"
          }`}
        >
          Nilai &amp; Catatan
        </button>
      </div>

      {tab === "judges" ? (
        <JudgesTab competitions={competitions} />
      ) : (
        <ScoresTab competitions={competitions} />
      )}
    </div>
  );
}
