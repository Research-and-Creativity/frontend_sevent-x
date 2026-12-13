import { useQuery } from "@tanstack/react-query";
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

// Pencarian sertifikat hanya dijalankan setelah peserta klik tombol Search.
// Hook menggunakan enabled: false agar tidak auto-run saat input berubah atau component mount.
// Pengguna MUST memanggil triggerSearch() dari hasil hook untuk memicu search manual.
export function useCertificateSearch(query: string) {
  const trimmed = query.trim();

  const { data, isFetching, isError, error, refetch } = useQuery<CertificateSearchResponse>({
    queryKey: ["certificateSearch", trimmed],
    queryFn: async () => {
      const res = await apiClient.get("/api/certificates/search", {
        params: { q: trimmed },
      });
      return res.data?.data ?? res.data;
    },
    // Penting: set enabled false agar tidak auto-execute saat input berubah.
    // Search hanya akan berjalan ketika komponen pemanggil memanggil triggerSearch()
    enabled: false,
    staleTime: 60 * 1000,
    retry: false,
  });

  // Manual trigger function - dipanggil saat tombol Cari diklik
  const triggerSearch = async () => {
    await refetch();
  };

  return { data, isFetching, isError, error, triggerSearch };
}

/**
 * Helper function untuk manual trigger search (alias).
 * Gunakan jika ingin pemisahan fungsi trigger dari data query.
 * Panggil triggerSearch() saat tombol Cari diklik.
 */
export function useCertificateSearchAlias(query: string) {
  const trimmed = query.trim();
  const { data, isFetching, isError, error, triggerSearch } = useCertificateSearch(query);
  return { data, isFetching, isError, error, triggerSearch };
}