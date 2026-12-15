"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";

export interface LeaderboardSettings {
  visibleAt: string | null;
  showNotes: boolean;
  showJudgeScores: boolean;
  showWorkLink: boolean;
  showDetailLink: boolean;
  showLeaderName: boolean;
  showTeamCode: boolean;
}

export const LEADERBOARD_SETTINGS_QUERY_KEY = ["leaderboard-settings"] as const;

/**
 * Nilai cadangan bila API belum/tidak bisa diakses, supaya halaman leaderboard
 * tetap punya perilaku yang sama seperti sebelum fitur pengaturan ada.
 */
export const LEADERBOARD_SETTINGS_FALLBACK: LeaderboardSettings = {
  visibleAt: "2026-12-11T00:00:00+07:00",
  showNotes: false,
  showJudgeScores: true,
  showWorkLink: true,
  showDetailLink: true,
  showLeaderName: true,
  showTeamCode: true,
};

function normalize(payload: Partial<LeaderboardSettings> | undefined): LeaderboardSettings {
  if (!payload) return LEADERBOARD_SETTINGS_FALLBACK;

  return {
    // null berarti admin mengosongkan tanggal → leaderboard langsung tayang.
    visibleAt: "visibleAt" in payload ? payload.visibleAt ?? null : LEADERBOARD_SETTINGS_FALLBACK.visibleAt,
    showNotes: payload.showNotes ?? LEADERBOARD_SETTINGS_FALLBACK.showNotes,
    showJudgeScores: payload.showJudgeScores ?? LEADERBOARD_SETTINGS_FALLBACK.showJudgeScores,
    showWorkLink: payload.showWorkLink ?? LEADERBOARD_SETTINGS_FALLBACK.showWorkLink,
    showDetailLink: payload.showDetailLink ?? LEADERBOARD_SETTINGS_FALLBACK.showDetailLink,
    showLeaderName: payload.showLeaderName ?? LEADERBOARD_SETTINGS_FALLBACK.showLeaderName,
    showTeamCode: payload.showTeamCode ?? LEADERBOARD_SETTINGS_FALLBACK.showTeamCode,
  };
}

export function useLeaderboardSettings() {
  const query = useQuery<LeaderboardSettings>({
    queryKey: LEADERBOARD_SETTINGS_QUERY_KEY,
    queryFn: async () => {
      const res = await apiClient.get("/api/leaderboard/settings");
      return normalize(res.data?.data ?? res.data);
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });

  return {
    settings: query.data ?? LEADERBOARD_SETTINGS_FALLBACK,
    isLoading: query.isLoading,
    isError: query.isError,
  };
}

export function useUpdateLeaderboardSettings() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: async (payload: Partial<LeaderboardSettings>) => {
      const res = await apiClient.put("/api/leaderboard/settings", payload);
      return normalize(res.data?.data ?? res.data);
    },
    onSuccess: (data) => {
      queryClient.setQueryData(LEADERBOARD_SETTINGS_QUERY_KEY, data);
    },
  });
}
