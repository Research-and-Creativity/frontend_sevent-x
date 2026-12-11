"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Award,
  CheckCircle2,
  ExternalLink,
  FolderOpen,
  Info,
  Loader2,
  Medal,
  Pencil,
  Plus,
  Trophy,
  X,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { toast } from "sonner";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { apiClient } from "@/lib/api-client";
import { getErrorMessageWithDefault } from "@/lib/errors";
import { getTeamMemberLimits } from "@/lib/team-member-limits";
import type { Competition } from "@/types/api";

const inputClass =
  "w-full rounded-xl border border-white/20 bg-[#15161A] px-4 py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-white/50";
const textareaClass =
  "w-full resize-none rounded-xl border border-white/20 bg-[#15161A] px-4 py-2.5 text-sm text-white placeholder:text-white/30 focus:outline-none focus:border-white/50";
const labelClass = "block text-xs font-medium text-white/70";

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

  const { data: searchData, isLoading: isSearchLoading, isError: isSearchError } = useQuery<
    { total: number; competitions: Record<string, { competitionName: string; results: any[] }> } | null,
    Error
  >({
    queryKey: ["adminCertificatesSearch", searchQuery],
    enabled: !!searchQuery,
    queryFn: async () => {
      const res = await apiClient.get("/api/admin/certificates/search", {
        params: { q: searchQuery },
      });
      return res.data?.data || null;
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

// State search sertifikat admin
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<
    | { competitionName: string; results: any[] }[]
    | null
  >(null);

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

  const totalCompetitions = competitions.length;
  const activeCertificates = competitions.filter(
    (comp) => comp.certificateEnabled && comp.certificateDriveUrl,
  ).length;
  const connectedFolders = competitions.filter((comp) => Boolean(comp.certificateDriveUrl)).length;
  const pendingFolders = totalCompetitions - connectedFolders;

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

      {/* Hasil Search Sertifikat */}
      {searchQuery && !isSearchLoading && !isSearchError && searchResults?.length > 0 && (
        <div className="rounded-2xl border border-white/10 bg-[#15161A] p-6 mt-4">
          <h3 className="font-display text-xl font-bold text-white mb-3">Hasil Pencarian</h3>
          <p className="text-sm text-white/50 mb-3">
            Ditemukan <strong className="text-white">{searchResults.length}</strong> hasil untuk "<strong className="text-white">{searchQuery}</strong>".
          </p>
          <div className="space-y-3 max-h-80 overflow-y-auto">
            {searchResults.map((comp) => (
              <div key={comp.competitionName} className="rounded-xl border border-white/10 bg-[#15161A] p-4">
                <h4 className="font-display font-medium text-white">{comp.competitionName}</h4>
                <ul className="text-xs text-white/50 space-y-1">
                  {comp.results.map((r) => (
                    <li key={r.fileId} className="flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-white/20"></span>
                      <span>{r.memberName}</span>
                      {r.type === "JUARA" && r.rank ? (
                        <span className="text-[10px] text-white/30">Juara {r.rank}</span>
                      ) : r.type === "FINALIS" ? (
                        <span className="text-[10px] text-white/30">Finalis</span>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Search Sertifikat Admin */}
      <div className="mb-4">
        <label className={labelClass}>Cari Sertifikat</label>
        <input
          type="text"
          placeholder="Cari nama peserta atau nama kompetisi..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className={inputClass}
        />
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
              <RuleRow label="Peserta" example="Sertifikat_<Nama>_<Kompetisi>.pdf" />
              <RuleRow label="Finalis" example="Sertifikat_<Nama>_<Kompetisi>_Finalis.pdf" />
              <RuleRow label="Juara 1/2/3" example="Sertifikat_<Nama>_<Kompetisi>_Juara N.pdf" />
              <p className="text-[11px] leading-relaxed text-white/40">
                Sertifikat Finalis dan Juara hanya tampil jika pengumuman sudah dipublish. Satu
                folder dapat berisi ketiga jenis sertifikat.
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
    </div>
  );
}
