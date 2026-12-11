"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trophy, Plus, Pencil, X, Award } from "lucide-react";
import { toast } from "sonner";
import { apiClient } from "@/lib/api-client";
import { getErrorMessageWithDefault } from "@/lib/errors";
import { getTeamMemberLimits } from "@/lib/team-member-limits";
import { Competition } from "@/types/api";

export default function AdminCompetitionsPage() {
  const queryClient = useQueryClient();

  // 1. Fetch competitions list
  const { data: competitions = [] } = useQuery<Competition[]>({
    queryKey: ["adminCompetitionsList"],
    queryFn: async () => {
      try {
        const res = await apiClient.get("/api/admin/competitions");
        const list = res.data?.data || res.data;
        return Array.isArray(list) ? list : [];
      } catch {
        return [];
      }
    },
    staleTime: 5 * 60 * 1000,
  });

  const [newCompName, setNewCompName] = useState("");
  const [newCompSlug, setNewCompSlug] = useState("");
  const [newCompDesc, setNewCompDesc] = useState("");
  const [newMaxMember, setNewMaxMember] = useState<number>(5);
  const newMemberLimits = getTeamMemberLimits(newCompSlug);

  // Edit State Modal
  const [editingComp, setEditingComp] = useState<Competition | null>(null);
  const [editName, setEditName] = useState("");
  const [editDesc, setEditDesc] = useState("");
  const [editMaxMember, setEditMaxMember] = useState<number>(5);
  const [editCertificateUrl, setEditCertificateUrl] = useState("");
  const [editCertificateEnabled, setEditCertificateEnabled] = useState(false);
  const editMemberLimits = getTeamMemberLimits(editingComp?.slug);

  // Create Competition Mutation (POST /api/competitions)
  const createMutation = useMutation({
    mutationFn: async (payload: { name: string; slug: string; description: string; maxMember: number }) => {
      const res = await apiClient.post("/api/competitions", payload);
      return res.data?.data || res.data;
    },
    onSuccess: () => {
      toast.success("Cabang kompetisi baru berhasil ditambahkan!");
      setNewCompName("");
      setNewCompSlug("");
      setNewCompDesc("");
      queryClient.invalidateQueries({ queryKey: ["adminCompetitionsList"] });
      queryClient.invalidateQueries({ queryKey: ["competitionsList"] });
    },
    onError: (err: unknown) => {
      toast.error(getErrorMessageWithDefault(err, "Gagal menambahkan kompetisi"));
    },
  });

  // Edit Competition Mutation (PUT /api/competitions/:slug)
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

  const handleAddCompetition = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCompName.trim()) {
      toast.error("Nama kompetisi wajib diisi.");
      return;
    }
    const slug = newCompSlug.trim() || newCompName.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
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

  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingComp) return;
    if (editCertificateEnabled && !editCertificateUrl.trim()) {
      toast.error("Isi link folder Drive sertifikat sebelum mengaktifkan menu Sertifikat.");
      return;
    }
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
        certificateDriveUrl: editCertificateUrl.trim(),
        certificateEnabled: editCertificateEnabled,
      },
    });
  };

  const openEditModal = (comp: Competition) => {
    setEditingComp(comp);
    setEditName(comp.name);
    setEditDesc(comp.description || "");
    setEditCertificateUrl(comp.certificateDriveUrl || "");
    setEditCertificateEnabled(Boolean(comp.certificateEnabled));
    const limits = getTeamMemberLimits(comp.slug);
    setEditMaxMember(Math.min(limits.max, Math.max(limits.min, comp.maxMember || limits.max)));
  };

  const displayList = competitions.length > 0 ? competitions : [
    { id: "1", name: "National Web Development Competition 2026", slug: "web-development", description: "Kompetisi pembuatan aplikasi web inovatif.", maxMember: 5, isActive: true, createdAt: "", updatedAt: "" },
    { id: "2", name: "National UI/UX Design Challenge 2026", slug: "ui-ux", description: "Tantangan eksplorasi antarmuka dan pengalaman pengguna.", maxMember: 3, isActive: true, createdAt: "", updatedAt: "" },
  ];

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      <div className="pb-2 border-b border-border/40">
        <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
          Competitions & Track Management
        </h1>
        <p className="text-xs text-text-secondary mt-1">
          Pengaturan cabang kompetisi, kategori perlombaan, biaya pendaftaran, dan batasan kuota anggota.
        </p>
      </div>

      <Card className="bg-card/90 border border-white/10 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex items-center gap-3 pb-3 border-b border-white/10">
          <Trophy className="w-5 h-5 text-accent" />
          <h2 className="font-display text-xl font-bold text-white">Tambah Cabang Lomba Baru</h2>
        </div>

        <form onSubmit={handleAddCompetition} className="grid grid-cols-1 sm:grid-cols-12 gap-4">
          <div className="sm:col-span-5 space-y-1.5">
            <label className="block text-xs font-mono font-semibold uppercase text-text-secondary">Nama Cabang Lomba</label>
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
              className="w-full bg-surface border border-border rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-accent"
            />
          </div>

          <div className="sm:col-span-4 space-y-1.5">
            <label className="block text-xs font-mono font-semibold uppercase text-text-secondary">Slug URL</label>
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
              className="w-full bg-surface border border-border rounded-xl px-4 py-2.5 text-xs text-white font-mono focus:outline-none focus:border-accent"
            />
          </div>

          <div className="sm:col-span-3 space-y-1.5">
            <label className="block text-xs font-mono font-semibold uppercase text-text-secondary">Maks Anggota per Tim ({newMemberLimits.min}–{newMemberLimits.max})</label>
            <input
              type="number"
              min={newMemberLimits.min}
              max={newMemberLimits.max}
              step={1}
              required
              value={newMaxMember}
              onChange={(e) => setNewMaxMember(Number(e.target.value))}
              className="w-full bg-surface border border-border rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-accent"
            />
          </div>

          <div className="sm:col-span-10 space-y-1.5">
            <label className="block text-xs font-mono font-semibold uppercase text-text-secondary">Deskripsi Kompetisi</label>
            <input
              type="text"
              placeholder="Deskripsi singkat mengenai kompetisi ini..."
              value={newCompDesc}
              onChange={(e) => setNewCompDesc(e.target.value)}
              className="w-full bg-surface border border-border rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-accent"
            />
          </div>

          <div className="sm:col-span-2 flex items-end">
            <Button
              type="submit"
              disabled={createMutation.isPending}
              className="w-full bg-primary hover:bg-primary-hover text-white text-xs font-semibold h-10 rounded-xl flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Plus className="w-4 h-4" />
              <span>{createMutation.isPending ? "Menyimpan..." : "Tambah"}</span>
            </Button>
          </div>
        </form>

        <div className="space-y-3 pt-4 border-t border-white/10">
          <h3 className="font-display font-bold text-base text-white">Cabang Kompetisi Aktif</h3>
          {displayList.map((c) => (
            <div key={c.id || c.slug} className="bg-surface/50 border border-white/10 rounded-2xl p-5 flex items-center justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <h4 className="font-bold text-white text-sm">{c.name}</h4>
                  <span className="inline-flex items-center rounded-full border border-white/10 bg-white/[0.03] px-2.5 py-0.5 text-xs font-medium text-white/60">
                    {c.slug}
                  </span>
                </div>
                <p className="text-xs text-text-secondary line-clamp-1">{c.description || "Tidak ada deskripsi."}</p>
                <p className="text-xs text-text-secondary">
                  Maks saat ini: {c.maxMember} (aturan {getTeamMemberLimits(c.slug).min}–{getTeamMemberLimits(c.slug).max})
                </p>
              </div>

              <div className="flex items-center gap-3 shrink-0">
                {c.certificateEnabled && c.certificateDriveUrl && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/30 bg-sky-400/10 px-3 py-0.5 text-xs font-medium text-sky-300">
                    <Award className="h-3 w-3" />
                    Sertifikat
                  </span>
                )}
                <span
                  className={`inline-flex items-center rounded-full border border-white/10 bg-white/[0.03] px-3 py-0.5 text-xs font-medium ${
                    c.isActive ? "text-emerald-400" : "text-white/40"
                  }`}
                >
                  {c.isActive ? "Aktif" : "Nonaktif"}
                </span>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => openEditModal(c)}
                  className="bg-card hover:bg-card-hover border-border text-white text-xs h-8 px-3 rounded-lg flex items-center gap-1 cursor-pointer"
                >
                  <Pencil className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* MODAL EDIT KOMPETISI (PUT /api/competitions/:slug) */}
      {editingComp && (
        <div className="fixed inset-0 z-50 bg-background/80 backdrop-blur-sm flex items-center justify-center p-4">
          <Card className="bg-surface border border-border/80 rounded-2xl p-6 sm:p-8 max-w-lg w-full space-y-5 relative">
            <div className="flex items-center justify-between pb-2 border-b border-border/40">
              <div>
                <h3 className="font-display text-xl font-bold text-white tracking-tight">
                  Edit Kompetisi: {editingComp.name}
                </h3>
                <p className="font-mono text-xs text-accent mt-0.5">
                  PUT /api/competitions/{editingComp.slug}
                </p>
              </div>
              <button
                onClick={() => setEditingComp(null)}
                className="text-text-secondary hover:text-white p-1 rounded-lg hover:bg-card cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-mono font-semibold uppercase text-text-secondary">Nama Kompetisi</label>
                <input
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-card border border-border/80 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-accent"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-mono font-semibold uppercase text-text-secondary">Maks Anggota per Tim ({editMemberLimits.min}–{editMemberLimits.max})</label>
                <input
                  type="number"
                  min={editMemberLimits.min}
                  max={editMemberLimits.max}
                  step={1}
                  required
                  value={editMaxMember}
                  onChange={(e) => setEditMaxMember(Number(e.target.value))}
                  className="w-full bg-card border border-border/80 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-accent"
                />
              </div>

              <div className="space-y-1.5">
                <label className="block text-xs font-mono font-semibold uppercase text-text-secondary">Deskripsi</label>
                <textarea
                  rows={3}
                  value={editDesc}
                  onChange={(e) => setEditDesc(e.target.value)}
                  className="w-full bg-card border border-border/80 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-accent resize-none"
                />
              </div>

              <div className="rounded-xl border border-border/70 bg-card/60 p-4 space-y-3">
                <div>
                  <h4 className="text-xs font-mono font-semibold uppercase text-text-secondary">
                    Sertifikat Peserta
                  </h4>
                  <p className="mt-1 text-[11px] text-text-secondary leading-relaxed">
                    Tempel link folder Google Drive berisi PDF sertifikat. Format nama file:
                    {" "}
                    <span className="font-mono text-white/70">
                      Sertifikat_&lt;NamaPeserta&gt;_&lt;NamaKompetisi&gt;.pdf
                    </span>
                    . Folder harus dibagikan ke akun Google layanan.
                  </p>
                </div>

                <div className="space-y-1.5">
                  <label className="block text-[11px] font-medium text-text-secondary">
                    Link Folder Drive
                  </label>
                  <input
                    type="url"
                    value={editCertificateUrl}
                    onChange={(e) => setEditCertificateUrl(e.target.value)}
                    placeholder="https://drive.google.com/drive/folders/..."
                    className="w-full bg-card border border-border/80 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-accent"
                  />
                </div>

                <label className="flex items-center gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={editCertificateEnabled}
                    onChange={(e) => setEditCertificateEnabled(e.target.checked)}
                    className="h-4 w-4 rounded border-border bg-card accent-white cursor-pointer"
                  />
                  <span className="text-xs text-white/80">
                    Aktifkan menu Sertifikat di dashboard peserta
                  </span>
                </label>

                {editCertificateEnabled && !editCertificateUrl.trim() && (
                  <p className="text-[11px] text-rose-300">
                    Isi link folder Drive terlebih dahulu sebelum mengaktifkan.
                  </p>
                )}
              </div>

              <div className="flex items-center justify-end gap-3 pt-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setEditingComp(null)}
                  className="bg-card border-border text-text-secondary text-xs h-9 rounded-xl cursor-pointer"
                >
                  Batal
                </Button>
                <Button
                  type="submit"
                  disabled={editMutation.isPending}
                  className="bg-primary hover:bg-primary-hover text-white text-xs font-semibold h-9 rounded-xl px-4 cursor-pointer disabled:opacity-50"
                >
                  {editMutation.isPending ? "Menyimpan..." : "Simpan Perubahan"}
                </Button>
              </div>
            </form>
          </Card>
        </div>
      )}
    </div>
  );
}
