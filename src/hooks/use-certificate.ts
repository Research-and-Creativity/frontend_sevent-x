import { useCallback, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";

export interface CertificateStatus {
  enabled: boolean;
  competitionName: string | null;
  teamName: string | null;
}

export type CertificateType = "PESERTA" | "FINALIS" | "JUARA";

export interface CertificateFile {
  fileId: string;
  fileName: string;
}

export interface CertificateItem {
  type: CertificateType;
  label: string;
  rank: number | null;
  status: "available" | "ambiguous" | "missing";
  files: CertificateFile[];
}

export interface CertificateMemberResult {
  memberName: string;
  certificates: CertificateItem[];
}

export interface CertificateSearchResponse {
  enabled: boolean;
  competitionName: string;
  teamName: string;
  isFinalist: boolean;
  winnerRank: number | null;
  results: CertificateMemberResult[];
}

export interface PreviewTarget {
  file: CertificateFile;
  label: string;
  memberName: string;
}

// Satu baris hasil pencarian admin: satu file sertifikat milik satu peserta.
export interface AdminCertificateEntry {
  memberName: string;
  type: CertificateType;
  rank: number | null;
  fileName: string;
  fileId: string;
}

// Pengelompokan hasil admin per kompetisi. `unrecognizedFiles` berisi file di
// folder sertifikat yang namanya tidak sesuai pola penamaan.
export interface AdminCertificateGroup {
  competitionName: string;
  results: AdminCertificateEntry[];
  unrecognizedFiles: CertificateFile[];
}

export interface AdminCertificateSearchResponse {
  total: number;
  unrecognizedTotal: number;
  competitions: Record<string, AdminCertificateGroup>;
}

async function fetchCertificateSearch(query: string): Promise<CertificateSearchResponse> {
  const res = await apiClient.get("/api/certificates/search", { params: { q: query } });
  return res.data?.data ?? res.data;
}

async function fetchAdminCertificateSearch(
  query: string,
  competitionId?: string,
): Promise<AdminCertificateSearchResponse> {
  const res = await apiClient.get("/api/admin/certificates/search", {
    params: competitionId ? { q: query, competitionId } : { q: query },
  });
  return res.data?.data ?? res.data;
}

// Cek apakah menu Sertifikat aktif untuk kompetisi peserta yang login.
export function useCertificateStatus() {
  return useQuery<CertificateStatus>({
    queryKey: ["certificateStatus"],
    queryFn: async () => {
      try {
        const res = await apiClient.get("/api/certificates/status");
        const data = res.data?.data ?? res.data;
        return (
          data ?? { enabled: false, competitionName: null, teamName: null }
        );
      } catch {
        return { enabled: false, competitionName: null, teamName: null };
      }
    },
    staleTime: 5 * 60 * 1000,
  });
}

// Pencarian sertifikat hanya dijalankan setelah pengguna klik tombol Cari.
// `enabled: false` memastikan tidak ada request otomatis saat mengetik atau
// saat komponen mount; triggerSearch() yang memicu request secara manual.
export function useCertificateSearch(query: string) {
  const trimmed = query.trim();
  const queryClient = useQueryClient();
  const [isSearching, setIsSearching] = useState(false);

  const { data, isFetching, isError, error } = useQuery<CertificateSearchResponse>({
    queryKey: ["certificateSearch", trimmed],
    queryFn: () => fetchCertificateSearch(trimmed),
    enabled: false,
    staleTime: 60 * 1000,
    retry: false,
  });

  const triggerSearch = useCallback(
    async (nextQuery?: string) => {
      const target = (nextQuery ?? trimmed).trim();
      if (!target) return;

      setIsSearching(true);
      try {
        await queryClient.fetchQuery({
          queryKey: ["certificateSearch", target],
          queryFn: () => fetchCertificateSearch(target),
          staleTime: 0,
        });
      } catch {
        // Error sudah terekspos lewat state query (isError/error) di atas.
      } finally {
        setIsSearching(false);
      }
    },
    [queryClient, trimmed],
  );

  return { data, isFetching: isFetching || isSearching, isError, error, triggerSearch };
}

// Pencarian sertifikat lintas kompetisi untuk admin. Sama seperti versi peserta,
// request hanya dikirim ketika triggerSearch() dipanggil (klik tombol Cari).
export function useAdminCertificateSearch(query: string, competitionId?: string) {
  const trimmed = query.trim();
  const queryClient = useQueryClient();
  const [isSearching, setIsSearching] = useState(false);

  const { data, isFetching, isError, error } = useQuery<AdminCertificateSearchResponse>({
    queryKey: ["adminCertificateSearch", trimmed, competitionId ?? null],
    queryFn: () => fetchAdminCertificateSearch(trimmed, competitionId),
    enabled: false,
    staleTime: 60 * 1000,
    retry: false,
  });

  const triggerSearch = useCallback(
    async (nextQuery?: string) => {
      const target = (nextQuery ?? trimmed).trim();
      if (!target) return;

      setIsSearching(true);
      try {
        await queryClient.fetchQuery({
          queryKey: ["adminCertificateSearch", target, competitionId ?? null],
          queryFn: () => fetchAdminCertificateSearch(target, competitionId),
          staleTime: 0,
        });
      } catch {
        // Error sudah terekspos lewat state query (isError/error) di atas.
      } finally {
        setIsSearching(false);
      }
    },
    [competitionId, queryClient, trimmed],
  );

  return { data, isFetching: isFetching || isSearching, isError, error, triggerSearch };
}
