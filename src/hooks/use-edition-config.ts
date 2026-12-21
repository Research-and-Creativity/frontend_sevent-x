"use client";

import { useQuery } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";

export interface PublicEditionConfig {
  year: number;
  label: string;
  preliminaryPublishAt: string | null;
  finalPublishAt: string | null;
  technicalMeetingAt: string | null;
  finalAt: string | null;
  finalZoomUrl: string | null;
}

/**
 * Ambil konfigurasi edisi aktif yang aman untuk publik (landing).
 * Endpoint: GET /api/editions/active
 */
export function useActiveEditionConfig() {
  return useQuery<PublicEditionConfig | null>({
    queryKey: ["publicEditionConfig"],
    queryFn: async () => {
      const res = await apiClient.get("/api/editions/active");
      return (res.data?.data ?? res.data ?? null) as PublicEditionConfig | null;
    },
    staleTime: 5 * 60 * 1000,
    retry: 1,
  });
}
