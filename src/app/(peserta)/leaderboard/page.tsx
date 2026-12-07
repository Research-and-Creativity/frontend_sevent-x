"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { useState, useEffect } from "react";

interface RankingItem {
  rank: number;
  teamName: string;
  teamCode: string;
  leaderName: string | null;
  finalScore: number;
  isFinalist: boolean;
  submissionId: string | null;
  competition: string;
  hasSubmission: boolean;
}

export function LeaderboardPage() {
  // Cek apakah sudah lewat 11 Des 2026 WIB
  const [isAvailable, setIsAvailable] = useState(() => {
    const now = new Date();
    const availableFrom = new Date("2026-12-11T00:00:00+07:00");
    return now >= availableFrom;
  });

  const { data, isLoading, isError } = useQuery<{
    competition: string;
    round: string;
    rankings: RankingItem[];
  }>({
    queryKey: ["leaderboard-public"],
    queryFn: async () => {
      if (!isAvailable) {
        return null;
      }
      const res = await fetch("/api/rankings/public?competitionSlug=software-development&round=PENYISIHAN", {
        credentials: "include",
      });
      const data = await res.json();
      if (!data || data.rankings.length === 0) {
        return null;
      }
      return {
        competition: data.competition || "Semua Kompetisi",
        round: data.round || "PENYISIHAN",
        rankings: data.rankings,
      };
    },
    staleTime: 5 * 60 * 1000,
    enabled: isAvailable,
  });

  // Jika belum tanggal, tampilkan pesan menunggu
  if (!isAvailable) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="text-center">
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-white/10 border border-white/20 flex items-center justify-center">
            <div className="w-10 h-10 text-white/60 flex items-center justify-center rounded-full bg-white/20">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <line x1="7" y1="6" x2="17" y2="6"/>
                <line x1="7" y1="12" x2="17" y2="12"/>
                <line x1="3" y1="4" x2="9" y4="4"/>
                <line x1="15" y1="4" x2="21" y4="4"/>
                <line x1="3" y1="20" x2="9" y4="20"/>
                <line x1="15" y1="20" x2="21" y4="20"/>
              </svg>
            </div>
          </div>
          <h1 className="font-display text-2xl font-bold text-white mb-4">Leaderboard</h1>
          <p className="text-white/60 text-lg mb-8">
            Leaderboard akan tersedia mulai <strong>11 Desember 2026 pukul 00:00 WIB</strong>.
          </p>
          <p className="text-white/50 text-sm">
            Silakan kembali pada tanggal tersebut untuk melihat peringkat tim.
          </p>
        </div>
      </div>
    );
  }

  // Jika loading
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <p className="text-white/60">Loading leaderboard...</p>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <p className="text-white/60">Tidak ada data leaderboard.</p>
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="flex items-center justify-between mb-6">
        <h1 className="font-display text-2xl font-bold text-white">
          Leaderboard {data.competition} {data.round}
        </h1>
        <a
          href="/peserta/dashboard"
          className="text-[#7D8CFF] hover:text-white transition-colors text-sm">
          Kembali ke Dashboard
        </a>
      </div>

      <table className="w-full bg-white/[0.02] rounded-xl overflow-hidden">
        <thead>
          <tr className="text-white text-sm border-b border-white/10">
            <th className="p-4">#</th>
            <th className="p-4">Tim</th>
            <th className="p-4">Kode</th>
            <th className="p-4">Leader</th>
            <th className="p-4 text-[#7D8CFF]">Skor Akhir</th>
            <th className="p-4">Karya</th>
          </tr>
        </thead>
        <tbody>
          {data.rankings.map((r) => (
            <tr
              key={r.teamId}
              className="border-b border-white/10 hover:bg-white/[0.02] transition-colors"
            >
              <td className="p-4 text-medium font-sans">{r.rank}</td>
              <td className="p-4">{r.teamName}</td>
              <td className="p-4">{r.teamCode || "-"}</td>
              <td className="p-4">{r.leaderName || "-"}</td>
              <td className="p-4 text-[#7D8CFF] font-medium">{r.finalScore.toFixed(2)}</td>
              <td className="p-4">
                {r.hasSubmission ? (
                  <Link
                    href={`/peserta/competition/${data.competition?.slug}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[#7D8CFF] hover:text-white transition-colors text-xs">
                    Lihat Karya
                  </Link>
                ) : (
                  <span className="text-white/30">-</span>
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}