"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Award,
  CheckCircle2,
  Download,
  ExternalLink,
  Eye,
  FolderOpen,
  Info,
  Loader2,
  Medal,
  Pencil,
  Plus,
  Search,
  Trophy,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { apiClient } from "@/lib/api-client";
import {
  CertificatePreviewDialog,
  resolveCertificateMimeType,
} from "@/components/shared/certificate-preview-dialog";
import { getErrorMessageWithDefault } from "@/lib/errors";
import { getTeamMemberLimits } from "@/lib/team-member-limits";
import type { Competition } from "@/types/api";

const inputClass =
  "w-full rounded-xl border border-white/20 bg-[#15161A] px-4 py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-white/50";
const textareaClass =
  "w-full resize-none rounded-xl border border-white/20 bg-[#15161A] px-4 py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-white/50";
const labelClass = "block text-xs font-medium text-white/70";

type CertificateSearchResult = {
  memberName: string;
  type: "PESERTA" | "FINALIS" | "JUARA";
  rank: number | null;
  fileName: string;
  fileId: string;
};

type CertificateSearchCompetition = {
  competitionName: string;
  results: CertificateSearchResult[];
  unrecognizedFiles: Array<{ fileName: string; fileId: string }>;
};

type CertificateSearchResponse = {
  total: number;
  unrecognizedTotal: number;
  competitions: Record<string, CertificateSearchCompetition>;
};

const certificateTypeLabel = (result: CertificateSearchResult) => {
  if (result.type === "FINALIS") return "Finalis";
  if (result.type === "JUARA") return `Juara ${result.rank ?? ""}`.trim();
  return "Peserta";
};

function Badge({ children, className }: { children: React.ReactNode; className: string }) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-medium ${className}`}
    >
      {children}
    </span>
  );
}

function StatCard({
  label,
  value,
  hint,
  icon: Icon,
  tone,
}: {
  label: string;
  value: number;
  hint: string;
  icon: LucideIcon;
  tone: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-[#15161A] p-4">
      <div className={`flex h-8 w-8 items-center justify-center rounded-full ${tone}`}>
        <Icon className="h-4 w-4" />
      </div>
      <p className="mt-3 font-display text-2xl font-bold text-white">{value}</p>
      <p className="text-xs text-white/50">{label}</p>
      <p className="mt-0.5 text-[11px] text-white/30">{hint}</p>
    </div>
  );
}

function RuleRow({ label, example }: { label: string; example: string }) {
  return (
    <div className="flex flex-col gap-1 rounded-xl border border-white/10 bg-[#15161A] px-3 py-2 sm:flex-row sm:items-center sm:justify-between">
      <span className="text-xs font-medium text-white/80">{label}</span>
      <code className="break-all font-mono text-[11px] text-white/40">{example}</code>
    </div>
  );
}

export default function AdminCompetitionsPage() {
  const queryClient = useQueryClient();

  const {
    data: competitions = [],
    isLoading,
    isError,
    refetch,
  } = useQuery<Competition[]>({
    queryKey: ["adminCompetitionsList"],
    queryFn: async () => {
      const res = await apiClient.get("/api/admin/competitions");
      const list = res.data?.data || res.data;
      return Array.isArray(list) ? list : [];
    },
    staleTime: 5 * 60 * 1000,
  });

  // State tambah kompetisi
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newCompName, setNewCompName] = useState("");
  const [newCompSlug, setNewCompSlug] = useState("");
  const [newCompDesc, setNewCompDesc] = useState("");
  const [newMaxMember, setNewMaxMember] = useState<number>(5);
  const newMemberLimits = getTeamMemberLimits(newCompSlug);

  // State edit kompetisi (data umum)
  const [editingComp, setEditingComp] = useState<Competition | null>(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editMaxMember, setEditMaxMember] = useState<number>(5);
  const editMemberLimits = getTeamMemberLimits(editingComp?.slug);

  // State pengaturan sertifikat
  const [certComp, setCertComp] = useState<Competition | null>(null);
  const [certUrl, setCertUrl] = useState("");
  const [certEnabled, setCertEnabled] = useState(false);

  // State pencarian sertifikat lintas kompetisi
  const [certSearchQuery, setCertSearchQuery] = useState("");
  const [showAllCertificates, setShowAllCertificates] = useState(false);
  const trimmedCertQuery = certSearchQuery.trim();

  const {
    data: certSearchData,
    isFetching: isCertSearchFetching,
    isError: isCertSearchError,
  } = useQuery<CertificateSearchResponse>({
    queryKey: ["adminCertificateSearch", trimmedCertQuery, showAllCertificates],
    queryFn: async () => {
      const res = await apiClient.get("/api/admin/certificates/search", {
        params: { q: showAllCertificates ? "" : trimmedCertQuery },
      });
      return res.data?.data;
    },
    enabled: showAllCertificates || trimmedCertQuery.length > 0,
    staleTime: 30 * 1000,
  });

  const [certPreview, setCertPreview] = useState<{
    file: { fileId: string; fileName: string };
    title: string;
    subtitle: string;
  } | null>(null);

  const createMutation = useMutation({
    mutationFn: async (payload: {
      name: string;
      slug: string;
      description: string;
      maxMember: number;
    }) => {
      const res = await apiClient.post("/api/competitions", payload);
      return res.data?.data || res.data;
    },
    onSuccess: () => {
      toast.success("Kompetisi baru berhasil ditambahkan!");
      setNewCompName("");
      setNewCompSlug("");
      setNewCompDesc("");
      setNewMaxMember(5);
      setIsAddOpen(false);
      queryClient.invalidateQueries({ queryKey: ["adminCompetitionsList"] });
      queryClient.invalidateQueries({ queryKey: ["competitionsList"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessageWithDefault(err, "Gagal menambahkan kompetisi"));
    },
  });

  const editMutation = useMutation({
    mutationFn: async ({ slug, payload }: { slug: string; payload: Partial<Competition> }) => {
      const res = await apiClient.put(`/api/competitions/${slug}`, payload);
      return res.data?.data || res.data;
    },
    onSuccess: () => {
      toast.success("Data kompetisi berhasil diperbarui!");
      setEditingComp(null);
      queryClient.invalidateQueries({ queryKey: ["adminCompetitionsList"] });
      queryClient.invalidateQueries({ queryKey: ["competitionsList"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessageWithDefault(err, "Gagal memperbarui kompetisi"));
    },
  });

  const certificateMutation = useMutation({
    mutationFn: async ({
      slug,
      payload,
    }: {
      slug: string;
      payload: { certificateDriveUrl: string; certificateEnabled: boolean };
    }) => {
      const res = await apiClient.put(`/api/competitions/${slug}`, payload);
      return res.data?.data || res.data;
    },
    onSuccess: () => {
      toast.success("Pengaturan sertifikat berhasil disimpan!");
      setCertComp(null);
      queryClient.invalidateQueries({ queryKey: ["adminCompetitionsList"] });
      queryClient.invalidateQueries({ queryKey: ["competitionsList"] });
      queryClient.invalidateQueries({ queryKey: ["certificateStatus"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessageWithDefault(err, "Gagal menyimpan pengaturan sertifikat"));
    },
  });

  const handleAddCompetition = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompName.trim()) {
      toast.error("Nama kompetisi wajib diisi.");
      return;
    }

    const slug =
      newCompSlug.trim() ||
      newCompName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
    const limits = getTeamMemberLimits(slug);

    if (
      !Number.isInteger(newMaxMember) ||
      newMaxMember < limits.min ||
      newMaxMember > limits.max
    ) {
      toast.error(
        `Jumlah anggota tim harus diatur antara ${limits.min} dan ${limits.max} orang.`,
      );
      return;
    }

    createMutation.mutate({
      name: newCompName.trim(),
      slug,
      description: newCompDesc.trim(),
      maxMember: newMaxMember,
    });
  };

  const openEditModal = (comp: Competition) => {
    setEditingComp(comp);
    setEditName(comp.name);
    setEditDesc(comp.description || "");
    const limits = getTeamMemberLimits(comp.slug);
    setEditMaxMember(Math.min(limits.max, Math.max(limits.min, comp.maxMember || limits.max)));
  };

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingComp) return;

    if (
      !Number.isInteger(editMaxMember) ||
      editMaxMember < editMemberLimits.min ||
      editMaxMember > editMemberLimits.max
    ) {
      toast.error(
        `Jumlah anggota tim harus diatur antara ${editMemberLimits.min} dan ${editMemberLimits.max} orang.`,
      );
      return;
    }

    editMutation.mutate({
      slug: editingComp.slug,
      payload: {
        name: editName.trim(),
        description: editDesc.trim(),
        maxMember: editMaxMember,
      },
    });
  };

  const openCertificateModal = (comp: Competition) => {
    setCertComp(comp);
    setCertUrl(comp.certificateDriveUrl || "");
    setCertEnabled(Boolean(comp.certificateEnabled));
  };

  const handleSaveCertificate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!certComp) return;

    const url = certUrl.trim();
    if (certEnabled && !url) {
      toast.error("Isi link folder Drive sertifikat sebelum mengaktifkan menu.");
      return;
    }
    if (url && !/^https?:\/\//i.test(url)) {
      toast.error("Link folder harus diawali http:// atau https://");
      return;
    }

    certificateMutation.mutate({
      slug: certComp.slug,
      payload: {
        certificateDriveUrl: url,
        certificateEnabled: certEnabled,
      },
    });
  };

  const handleDownloadCertificate = async (fileId: string, fileName: string) => {
    try {
      const res = await apiClient.get(`/api/admin/certificates/${fileId}/download`, {
        responseType: "blob",
      });
      const mimeType = resolveCertificateMimeType(res.headers["content-type"], fileName);
      const objectUrl = URL.createObjectURL(new Blob([res.data], { type: mimeType }));
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = fileName;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(objectUrl);
    } catch (err: unknown) {
      toast.error(getErrorMessageWithDefault(err, "Gagal mengunduh sertifikat"));
    }
  };

  const totalCompetitions = competitions.length;
  const activeCertificates = competitions.filter(
    (comp) => comp.certificateEnabled && comp.certificateDriveUrl,
  ).length;
  const connectedFolders = competitions.filter((comp) => Boolean(comp.certificateDriveUrl)).length;
  const pendingFolders = totalCompetitions - connectedFolders;

  const certificateSearchActive = showAllCertificates || trimmedCertQuery.length > 0;
  const certificateGroups = Object.entries(certSearchData?.competitions ?? {});

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-white/10 bg-[#15161A] p-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="mb-1 flex items-center gap-2 text-white/50">
            <Medal className="h-4 w-4" />
            <span className="text-xs font-medium uppercase tracking-wider">
              Manajemen Kompetisi
            </span>
          </div>
          <h1 className="font-display text-2xl font-bold text-white sm:text-3xl">
            Kompetisi &amp; Sertifikat
          </h1>
          <p className="mt-1 text-sm text-white/50">
            Kelola cabang kompetisi, batas anggota tim, dan folder sertifikat peserta.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setIsAddOpen(true)}
          className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full bg-white px-5 py-3 text-sm font-semibold text-[#5B6BBF] transition-colors hover:bg-white/90"
        >
          <Plus className="h-4 w-4" />
          Tambah Kompetisi
        </button>
      </div>

      {/* Ringkasan */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <StatCard
          label="Total Kompetisi"
          value={totalCompetitions}
          hint="Cabang lomba terdaftar"
          icon={Trophy}
          tone="bg-white/10 text-white"
        />
        <StatCard
          label="Sertifikat Aktif"
          value={activeCertificates}
          hint="Menu tampil di dashboard peserta"
          icon={Award}
          tone="bg-emerald-400/10 text-emerald-300"
        />
        <StatCard
          label="Folder Terhubung"
          value={connectedFolders}
          hint="Link Drive sudah diisi"
          icon={FolderOpen}
          tone="bg-sky-400/10 text-sky-300"
        />
        <StatCard
          label="Belum Diatur"
          value={pendingFolders}
          hint="Folder sertifikat kosong"
          icon={Info}
          tone="bg-amber-400/10 text-amber-300"
        />
      </div>

      {/* Pencarian sertifikat lintas kompetisi */}
      <div className="rounded-2xl border border-white/10 bg-[#15161A] p-5 sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="mb-1 flex items-center gap-2 text-white/50">
              <Search className="h-4 w-4" />
              <span className="text-xs font-medium uppercase tracking-wider">
                Verifikasi Sertifikat
              </span>
            </div>
            <h2 className="font-display text-lg font-bold text-white">
              Cari Sertifikat Semua Kompetisi
            </h2>
            <p className="mt-1 text-sm text-white/50">
              Cari berdasarkan nama peserta atau kompetisi. File PDF dan PNG ikut ditampilkan.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setCertSearchQuery("");
              setShowAllCertificates(true);
            }}
            disabled={showAllCertificates}
            className="inline-flex shrink-0 cursor-pointer items-center justify-center gap-2 rounded-full border border-white/20 px-4 py-2 text-xs font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-40"
          >
            <FolderOpen className="h-3.5 w-3.5" />
            Tampilkan semua
          </button>
        </div>

        <div className="relative mt-4">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
          <input
            type="search"
            value={certSearchQuery}
            onChange={(e) => {
              setShowAllCertificates(false);
              setCertSearchQuery(e.target.value);
            }}
            placeholder="Cari nama peserta atau kompetisi..."
            className={`${inputClass} pl-10 pr-10`}
          />
          {(certSearchQuery || showAllCertificates) && (
            <button
              type="button"
              onClick={() => {
                setCertSearchQuery("");
                setShowAllCertificates(false);
              }}
              aria-label="Bersihkan pencarian"
              className="absolute right-3 top-1/2 flex h-5 w-5 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full text-white/40 transition-colors hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {certificateSearchActive && (
          <div className="mt-4 space-y-3">
            {isCertSearchFetching && (
              <div className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3 text-sm text-white/60">
                <Loader2 className="h-4 w-4 animate-spin" />
                Mencari sertifikat...
              </div>
            )}

            {!isCertSearchFetching && isCertSearchError && (
              <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 px-4 py-3 text-sm text-rose-200/90">
                Gagal mencari sertifikat. Pastikan backend terbaru sudah berjalan.
              </div>
            )}

            {!isCertSearchFetching &&
              !isCertSearchError &&
              certSearchData &&
              certSearchData.total === 0 &&
              certSearchData.unrecognizedTotal === 0 && (
                <div className="rounded-xl border border-white/10 bg-white/[0.02] px-4 py-3 text-sm text-white/50">
                  Tidak ada sertifikat yang cocok dengan pencarian.
                </div>
              )}

            {!isCertSearchFetching &&
              !isCertSearchError &&
              certSearchData &&
              (certSearchData.total > 0 || certSearchData.unrecognizedTotal > 0) && (
                <>
                  <p className="text-xs text-white/40">
                    {certSearchData.total} sertifikat dikenali
                    {certSearchData.unrecognizedTotal > 0
                      ? `, ${certSearchData.unrecognizedTotal} file tidak dikenali`
                      : ""}
                  </p>

                  {certificateGroups.map(([competitionId, group]) => (
                    <div
                      key={competitionId}
                      className="rounded-xl border border-white/10 bg-white/[0.02] p-4"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="text-sm font-semibold text-white">
                          {group.competitionName}
                        </h3>
                        <Badge className="border-white/10 bg-white/[0.03] text-white/50">
                          {group.results.length} file
                        </Badge>
                      </div>

                      {group.results.length > 0 && (
                        <ul className="mt-3 space-y-2">
                          {group.results.map((result) => (
                            <li
                              key={result.fileId}
                              className="flex flex-col gap-2 rounded-lg border border-white/10 bg-[#15161A] px-3 py-2 sm:flex-row sm:items-center sm:justify-between"
                            >
                              <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                  <span className="text-sm font-medium text-white">
                                    {result.memberName}
                                  </span>
                                  <Badge
                                    className={
                                      result.type === "JUARA"
                                        ? "border-amber-400/30 bg-amber-400/10 text-amber-300"
                                        : result.type === "FINALIS"
                                          ? "border-sky-400/30 bg-sky-400/10 text-sky-300"
                                          : "border-white/10 bg-white/[0.03] text-white/50"
                                    }
                                  >
                                    {certificateTypeLabel(result)}
                                  </Badge>
                                </div>
                                <p className="mt-0.5 break-all font-mono text-[11px] text-white/40">
                                  {result.fileName}
                                </p>
                              </div>
                              <div className="flex shrink-0 items-center gap-2 self-start sm:self-auto">
                                <button
                                  type="button"
                                  onClick={() =>
                                    setCertPreview({
                                      file: { fileId: result.fileId, fileName: result.fileName },
                                      title: `Sertifikat ${certificateTypeLabel(result)}`,
                                      subtitle: `${result.memberName} · ${group.competitionName}`,
                                    })
                                  }
                                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 px-3 py-1.5 text-[11px] font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                                >
                                  <Eye className="h-3.5 w-3.5" />
                                  Lihat
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleDownloadCertificate(result.fileId, result.fileName)
                                  }
                                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 px-3 py-1.5 text-[11px] font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                                >
                                  <Download className="h-3.5 w-3.5" />
                                  Unduh
                                </button>
                              </div>
                            </li>
                          ))}
                        </ul>
                      )}

                      {group.unrecognizedFiles.length > 0 && (
                        <div className="mt-3 rounded-lg border border-amber-400/20 bg-amber-400/5 p-3">
                          <p className="text-xs font-semibold text-amber-200">
                            Nama file tidak dikenali
                          </p>
                          <p className="mt-0.5 text-[11px] text-amber-100/50">
                            Perbaiki penamaan agar peserta bisa menemukan sertifikatnya.
                          </p>
                          <ul className="mt-2 space-y-1.5">
                            {group.unrecognizedFiles.map((file) => (
                              <li
                                key={file.fileId}
                                className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between"
                              >
                                <span className="break-all font-mono text-[11px] text-amber-100/70">
                                  {file.fileName}
                                </span>
                                <div className="flex shrink-0 items-center gap-2 self-start sm:self-auto">
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setCertPreview({
                                        file: { fileId: file.fileId, fileName: file.fileName },
                                        title: "File tidak dikenali",
                                        subtitle: `${group.competitionName} · ${file.fileName}`,
                                      })
                                    }
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-amber-400/30 px-3 py-1 text-[11px] font-semibold text-amber-200 transition-colors hover:bg-amber-400/10"
                                  >
                                    <Eye className="h-3 w-3" />
                                    Lihat
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      handleDownloadCertificate(file.fileId, file.fileName)
                                    }
                                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-amber-400/30 px-3 py-1 text-[11px] font-semibold text-amber-200 transition-colors hover:bg-amber-400/10"
                                  >
                                    <Download className="h-3 w-3" />
                                    Unduh
                                  </button>
                                </div>
                              </li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </div>
                  ))}
                </>
              )}
          </div>
        )}
      </div>

      {/* Daftar kompetisi */}
      <div className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-display text-lg font-bold text-white">Daftar Kompetisi</h2>
          <span className="text-xs text-white/40">
            {totalCompetitions} kompetisi
          </span>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center gap-3 rounded-2xl border border-white/10 bg-[#15161A] p-10 text-white/60">
            <Loader2 className="h-5 w-5 animate-spin" />
            Memuat daftar kompetisi...
          </div>
        ) : isError ? (
          <div className="flex flex-col items-center gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/5 p-10 text-center">
            <p className="text-sm text-rose-200/90">
              Gagal memuat daftar kompetisi. Pastikan backend terbaru sudah berjalan.
            </p>
            <button
              type="button"
              onClick={() => refetch()}
              className="cursor-pointer rounded-full border border-white/20 px-4 py-2 text-xs font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white"
            >
              Coba Lagi
            </button>
          </div>
        ) : competitions.length === 0 ? (
          <div className="rounded-2xl border border-white/10 bg-[#15161A] p-10 text-center">
            <Medal className="mx-auto h-8 w-8 text-white/30" />
            <p className="mt-3 text-sm text-white/70">Belum ada kompetisi.</p>
            <p className="mt-1 text-xs text-white/40">
              Tambahkan cabang kompetisi pertama untuk mulai mengatur sertifikat.
            </p>
            <button
              type="button"
              onClick={() => setIsAddOpen(true)}
              className="mt-4 inline-flex cursor-pointer items-center gap-2 rounded-full bg-white px-4 py-2.5 text-xs font-semibold text-[#5B6BBF] transition-colors hover:bg-white/90"
            >
              <Plus className="h-4 w-4" />
              Tambah Kompetisi
            </button>
          </div>
        ) : (
          <div className="space-y-3">
            {competitions.map((comp) => {
              const limits = getTeamMemberLimits(comp.slug);
              const certificateActive = Boolean(
                comp.certificateEnabled && comp.certificateDriveUrl,
              );

              return (
                <div
                  key={comp.id || comp.slug}
                  className="rounded-2xl border border-white/10 bg-[#15161A] p-5 sm:p-6"
                >
                  <div className="flex flex-col gap-5 lg:flex-row lg:items-start lg:justify-between">
                    <div className="min-w-0 space-y-2.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-display text-lg font-bold text-white">{comp.name}</h3>
                        <Badge className="border-white/10 bg-white/[0.03] font-mono text-white/50">
                          {comp.slug}
                        </Badge>
                        {comp.isActive ? (
                          <Badge className="border-emerald-400/30 bg-emerald-400/10 text-emerald-300">
                            <CheckCircle2 className="h-3 w-3" />
                            Aktif
                          </Badge>
                        ) : (
                          <Badge className="border-white/10 bg-white/[0.03] text-white/40">
                            Nonaktif
                          </Badge>
                        )}
                        {certificateActive && (
                          <Badge className="border-sky-400/30 bg-sky-400/10 text-sky-300">
                            <Award className="h-3 w-3" />
                            Sertifikat Aktif
                          </Badge>
                        )}
                      </div>

                      <p className="text-sm text-white/50">
                        {comp.description || "Tidak ada deskripsi."}
                      </p>

                      <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-white/40">
                        <span>Maks {comp.maxMember} anggota</span>
                        <span>
                          Aturan {limits.min}–{limits.max} anggota
                        </span>
                      </div>

                      {comp.certificateDriveUrl ? (
                        <a
                          href={comp.certificateDriveUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs text-sky-300 transition-colors hover:text-sky-200"
                        >
                          <FolderOpen className="h-3.5 w-3.5" />
                          Folder sertifikat terhubung
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs text-white/40">
                          <FolderOpen className="h-3.5 w-3.5" />
                          Folder sertifikat belum diatur
                        </span>
                      )}
                    </div>

                    <div className="flex shrink-0 flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(comp)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-white/20 px-4 py-2 text-xs font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => openCertificateModal(comp)}
                        className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-[#5B6BBF] transition-colors hover:bg-white/90"
                      >
                        <Award className="h-3.5 w-3.5" />
                        Atur Sertifikat
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Dialog Tambah Kompetisi */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent
          showCloseButton={false}
          className="rounded-3xl border border-white/20 bg-[#1A1D24]/95 p-6 text-white shadow-[0_0_60px_rgba(125,140,255,0.25)] backdrop-blur-xl sm:max-w-2xl sm:p-8"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <DialogTitle className="font-display text-2xl font-extrabold tracking-tight text-white">
                Tambah Kompetisi
              </DialogTitle>
              <DialogDescription className="mt-1 text-sm text-white/60">
                Buat cabang kompetisi baru beserta batas anggota tim.
              </DialogDescription>
            </div>
            <button
              type="button"
              onClick={() => setIsAddOpen(false)}
              aria-label="Tutup"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/20 text-white/60 transition-colors hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleAddCompetition} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <label className={labelClass}>Nama Kompetisi</label>
              <input
                type="text"
                required
                placeholder="Misal: Mobile App Development"
                value={newCompName}
                onChange={(e) => {
                  setNewCompName(e.target.value);
                  if (!newCompSlug) {
                    const slug = e.target.value.toLowerCase().replace(/[^a-z0-9]+/g, "-");
                    const limits = getTeamMemberLimits(slug);
                    setNewCompSlug(slug);
                    setNewMaxMember((current) =>
                      Math.min(limits.max, Math.max(limits.min, current)),
                    );
                  }
                }}
                className={inputClass}
              />
            </div>

            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <label className={labelClass}>Slug URL</label>
                <input
                  type="text"
                  required
                  placeholder="misal: mobile-app-dev"
                  value={newCompSlug}
                  onChange={(e) => {
                    const slug = e.target.value;
                    const limits = getTeamMemberLimits(slug);
                    setNewCompSlug(slug);
                    setNewMaxMember((current) =>
                      Math.min(limits.max, Math.max(limits.min, current)),
                    );
                  }}
                  className={`${inputClass} font-mono`}
                />
              </div>
              <div className="space-y-1.5">
                <label className={labelClass}>
                  Maks Anggota per Tim ({newMemberLimits.min}–{newMemberLimits.max})
                </label>
                <input
                  type="number"
                  min={newMemberLimits.min}
                  max={newMemberLimits.max}
                  step={1}
                  required
                  value={newMaxMember}
                  onChange={(e) => setNewMaxMember(Number(e.target.value))}
                  className={inputClass}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <label className={labelClass}>Deskripsi Kompetisi</label>
              <textarea
                rows={3}
                placeholder="Deskripsi singkat mengenai kompetisi ini..."
                value={newCompDesc}
                onChange={(e) => setNewCompDesc(e.target.value)}
                className={textareaClass}
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setIsAddOpen(false)}
                className="cursor-pointer rounded-full border border-white/20 px-5 py-2.5 text-xs font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={createMutation.isPending}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#5B6BBF] transition-colors hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {createMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {createMutation.isPending ? "Menyimpan..." : "Tambah Kompetisi"}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Edit Kompetisi */}
      <Dialog
        open={Boolean(editingComp)}
        onOpenChange={(open) => {
          if (!open) setEditingComp(null);
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="rounded-3xl border border-white/20 bg-[#1A1D24]/95 p-6 text-white shadow-[0_0_60px_rgba(125,140,255,0.25)] backdrop-blur-xl sm:max-w-lg sm:p-8"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <DialogTitle className="font-display text-2xl font-extrabold tracking-tight text-white">
                Edit Kompetisi
              </DialogTitle>
              <DialogDescription className="mt-1 text-sm text-white/60">
                {editingComp?.name}
              </DialogDescription>
            </div>
            <button
              type="button"
              onClick={() => setEditingComp(null)}
              aria-label="Tutup"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/20 text-white/60 transition-colors hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSaveEdit} className="mt-6 space-y-4">
            <div className="space-y-1.5">
              <label className={labelClass}>Nama Kompetisi</label>
              <input
                type="text"
                required
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                className={inputClass}
              />
            </div>

            <div className="space-y-1.5">
              <label className={labelClass}>
                Maks Anggota per Tim ({editMemberLimits.min}–{editMemberLimits.max})
              </label>
              <input
                type="number"
                min={editMemberLimits.min}
                max={editMemberLimits.max}
                step={1}
                required
                value={editMaxMember}
                onChange={(e) => setEditMaxMember(Number(e.target.value))}
                className={inputClass}
              />
            </div>

            <div className="space-y-1.5">
              <label className={labelClass}>Deskripsi</label>
              <textarea
                rows={3}
                value={editDesc}
                onChange={(e) => setEditDesc(e.target.value)}
                className={textareaClass}
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingComp(null)}
                className="cursor-pointer rounded-full border border-white/20 px-5 py-2.5 text-xs font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={editMutation.isPending}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#5B6BBF] transition-colors hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {editMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {editMutation.isPending ? "Menyimpan..." : "Simpan Perubahan"}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      {/* Dialog Pengaturan Sertifikat */}
      <Dialog
        open={Boolean(certComp)}
        onOpenChange={(open) => {
          if (!open) setCertComp(null);
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="rounded-3xl border border-white/20 bg-[#1A1D24]/95 p-6 text-white shadow-[0_0_60px_rgba(125,140,255,0.25)] backdrop-blur-xl sm:max-w-xl sm:p-8"
        >
          <div className="flex items-start justify-between gap-4">
            <div>
              <DialogTitle className="font-display text-2xl font-extrabold tracking-tight text-white">
                Atur Sertifikat
              </DialogTitle>
              <DialogDescription className="mt-1 text-sm text-white/60">
                {certComp?.name} — atur folder Drive dan status menu sertifikat.
              </DialogDescription>
            </div>
            <button
              type="button"
              onClick={() => setCertComp(null)}
              aria-label="Tutup"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/20 text-white/60 transition-colors hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <form onSubmit={handleSaveCertificate} className="mt-6 space-y-5">
            <div className="flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
              <div>
                <p className="text-sm font-medium text-white">Menu Sertifikat</p>
                <p className="mt-0.5 text-xs text-white/50">
                  Tampilkan menu Sertifikat di dashboard peserta kompetisi ini.
                </p>
              </div>
              <button
                type="button"
                role="switch"
                aria-checked={certEnabled}
                onClick={() => setCertEnabled((value) => !value)}
                className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer items-center rounded-full border transition-colors ${
                  certEnabled
                    ? "border-emerald-400/50 bg-emerald-500/80"
                    : "border-white/20 bg-white/10"
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                    certEnabled ? "translate-x-6" : "translate-x-1"
                  }`}
                />
              </button>
            </div>

            <div className="space-y-1.5">
              <label className={labelClass}>Link Folder Google Drive</label>
              <div className="relative">
                <FolderOpen className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
                <input
                  type="url"
                  value={certUrl}
                  onChange={(e) => setCertUrl(e.target.value)}
                  placeholder="https://drive.google.com/drive/folders/..."
                  required={certEnabled}
                  className={`${inputClass} pl-10`}
                />
              </div>
              {certUrl && /^https?:\/\//i.test(certUrl) ? (
                <a
                  href={certUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-sky-300 transition-colors hover:text-sky-200"
                >
                  Buka folder Drive
                  <ExternalLink className="h-3 w-3" />
                </a>
              ) : (
                <p className="text-[11px] text-white/40">
                  Tempel link folder (bukan link file). Folder harus dibagikan ke akun Google
                  layanan sebagai Viewer.
                </p>
              )}
            </div>

            <div className="space-y-3 rounded-2xl border border-white/10 bg-white/[0.02] p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-white/60">
                <Info className="h-3.5 w-3.5" />
                Format Nama File
              </div>
              <RuleRow label="Peserta" example="Sertifikat_<Nama>_<Kompetisi>.pdf / .png" />
              <RuleRow
                label="Finalis"
                example="Sertifikat_<Nama>_<Kompetisi>_Finalis.pdf / .png"
              />
              <RuleRow
                label="Juara 1/2/3"
                example="Sertifikat_<Nama>_<Kompetisi>_Juara N.pdf / .png"
              />
              <p className="text-[11px] leading-relaxed text-white/40">
                Sertifikat boleh berupa PDF atau PNG. Sertifikat Finalis dan Juara hanya tampil
                jika pengumuman sudah dipublish. Satu folder dapat berisi ketiga jenis sertifikat.
              </p>
            </div>

            <div className="flex justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={() => setCertComp(null)}
                className="cursor-pointer rounded-full border border-white/20 px-5 py-2.5 text-xs font-semibold text-white/80 transition-colors hover:bg-white/10 hover:text-white"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={certificateMutation.isPending}
                className="inline-flex cursor-pointer items-center gap-2 rounded-full bg-white px-5 py-2.5 text-xs font-semibold text-[#5B6BBF] transition-colors hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {certificateMutation.isPending && <Loader2 className="h-4 w-4 animate-spin" />}
                {certificateMutation.isPending ? "Menyimpan..." : "Simpan Pengaturan"}
              </button>
            </div>
          </form>
        </DialogContent>
      </Dialog>

      <CertificatePreviewDialog
        key={certPreview?.file.fileId ?? "closed"}
        file={certPreview?.file ?? null}
        title={certPreview?.title}
        subtitle={certPreview?.subtitle}
        downloadBase="/api/admin/certificates"
        footnote="Pratinjau file langsung dari folder Drive kompetisi."
        onClose={() => setCertPreview(null)}
      />
    </div>
  );
}
