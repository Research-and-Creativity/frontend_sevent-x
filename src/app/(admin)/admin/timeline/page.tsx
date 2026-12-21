"use client";

import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { CalendarClock, Plus, Save, Trash2, Pencil, X } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { getErrorMessageWithDefault } from "@/lib/errors";

type Competition = {
  id: string; name: string; slug: string; series: string; year: number; isActive: boolean;
};
type Edition = {
  year: number;
  config: {
    year: number; label: string | null; autoPublishEnabled: boolean; zoomEmailEnabled: boolean;
    preliminaryPublishAt: string | null; finalPublishAt: string | null;
    technicalMeetingAt: string | null; finalAt: string | null;
    finalZoomUrl: string | null; finalZoomSendAt: string | null; finalZoomStopAt: string | null;
  } | null;
  competitions: Competition[];
};
type Timeline = { id: string; competitionId: string; stageName: string; phase: string; startDate: string; endDate: string; description: string | null };

const PHASES = ["REGISTRATION", "UPLOAD_KARYA", "PENJURIAN", "FINAL"] as const;
const PHASE_LABEL: Record<string, string> = { REGISTRATION: "Registrasi", UPLOAD_KARYA: "Upload Karya", PENJURIAN: "Penjurian", FINAL: "Final" };
const glass = "rounded-2xl border border-white/10 bg-white/[0.03] p-6";
const inputClass = "w-full rounded-xl border border-white/15 bg-[#15161A] px-4 py-2.5 text-sm text-white outline-none transition-colors focus:border-white/40 [color-scheme:dark]";
const labelClass = "block text-xs font-medium text-white/50 mb-1";

const pad = (n: number) => String(n).padStart(2, "0");
/** ISO(UTC) -> nilai input datetime-local yang ditampilkan sebagai WIB. */
function toInputValue(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso); if (Number.isNaN(d.getTime())) return "";
  const wib = new Date(d.getTime() + 7 * 60 * 60 * 1000);
  return `${wib.getUTCFullYear()}-${pad(wib.getUTCMonth() + 1)}-${pad(wib.getUTCDate())}T${pad(wib.getUTCHours())}:${pad(wib.getUTCMinutes())}`;
}
/** Nilai datetime-local (diisi sebagai WIB) -> ISO UTC. */
function toIso(local: string): string | null {
  if (!local) return null;
  const m = local.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  if (!m) return null;
  const [, y, mo, da, h, mi] = m;
  const utcMs = Date.UTC(Number(y), Number(mo) - 1, Number(da), Number(h) - 7, Number(mi));
  const d = new Date(utcMs);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}
function fmtWib(iso: string | null | undefined) {
  if (!iso) return "-"; const d = new Date(iso); if (Number.isNaN(d.getTime())) return "-";
  return d.toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short", timeZone: "Asia/Jakarta" }) + " WIB";
}

const EDITIONS_QUERY_KEY = ["admin-editions"] as const;

export default function AdminTimelinePage() {
  const queryClient = useQueryClient();
  const [year, setYear] = useState<number | null>(null);

  const {
    data: editions = [],
    isLoading: loading,
    isError,
    refetch,
  } = useQuery<Edition[]>({
    queryKey: EDITIONS_QUERY_KEY,
    queryFn: async () => {
      const res = await apiClient.get("/api/admin/editions");
      return res.data?.data ?? [];
    },
    staleTime: 30 * 1000,
  });

  const activeYear =
    editions.find((e) => e.competitions.some((c) => c.isActive))?.year ??
    editions[0]?.year ??
    null;
  const selectedYear =
    year !== null && editions.some((e) => e.year === year) ? year : activeYear;
  const edition = editions.find((e) => e.year === selectedYear) ?? null;

  const refreshEditions = () =>
    queryClient.invalidateQueries({ queryKey: EDITIONS_QUERY_KEY });

  if (loading) return <div className="flex min-h-[40vh] items-center justify-center"><p className="text-white/60">Memuat timeline...</p></div>;
  if (isError && editions.length === 0) {
    return (
      <div className={glass}>
        <p className="text-sm text-rose-300/80">Gagal memuat data edisi. Pastikan backend terbaru sudah berjalan.</p>
        <button onClick={() => refetch()} className="mt-4 rounded-xl border border-white/15 px-4 py-2 text-sm text-white hover:bg-white/5">Coba Lagi</button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-2xl font-bold text-white"><CalendarClock className="size-6" /> Timeline & Jadwal</h1>
        <p className="mt-1 text-sm text-white/60">Atur jadwal edisi dan timeline fase per kompetisi. Semua jam diisi sebagai WIB (Asia/Jakarta).</p>
      </div>

      <div className={glass}>
        <label className={labelClass}>Edisi</label>
        <select className={inputClass} value={selectedYear ?? ""} onChange={(e) => setYear(Number(e.target.value))}>
          {editions.map((e) => (
            <option key={e.year} value={e.year}>
              {e.config?.label || `SEVENT X ${e.year}`} {e.competitions.some((c) => c.isActive) ? "(Aktif)" : ""}
            </option>
          ))}
        </select>
      </div>

      {edition && (
        <EditionManagementCard
          key={`manage-${edition.year}`}
          editions={editions}
          selectedYear={edition.year}
          onDone={refreshEditions}
        />
      )}
      {edition && (
        <EditionScheduleCard
          key={`schedule-${edition.year}-${JSON.stringify(edition.config)}`}
          edition={edition}
          onSaved={refreshEditions}
        />
      )}
      {edition && <TimelinePhaseCard key={`timeline-${edition.year}`} edition={edition} />}
    </div>
  );
}

function EditionScheduleCard({ edition, onSaved }: { edition: Edition; onSaved: () => void }) {
  const c = edition.config;
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    label: c?.label ?? `SEVENT X ${edition.year}`,
    autoPublishEnabled: c?.autoPublishEnabled ?? true,
    zoomEmailEnabled: c?.zoomEmailEnabled ?? true,
    preliminaryPublishAt: toInputValue(c?.preliminaryPublishAt),
    finalPublishAt: toInputValue(c?.finalPublishAt),
    technicalMeetingAt: toInputValue(c?.technicalMeetingAt),
    finalAt: toInputValue(c?.finalAt),
    finalZoomUrl: c?.finalZoomUrl ?? "",
    finalZoomSendAt: toInputValue(c?.finalZoomSendAt),
    finalZoomStopAt: toInputValue(c?.finalZoomStopAt),
  });

  const set = (k: string, v: unknown) => setForm((p) => ({ ...p, [k]: v }));

  const save = async () => {
    const finalZoomUrl = form.finalZoomUrl.trim();
    if (finalZoomUrl && !/^https?:\/\//i.test(finalZoomUrl)) {
      toast.error("Link Zoom Final harus diawali http:// atau https://");
      return;
    }
    setSaving(true);
    try {
      await apiClient.put(`/api/admin/editions/${edition.year}/config`, {
        label: form.label || null,
        autoPublishEnabled: form.autoPublishEnabled,
        zoomEmailEnabled: form.zoomEmailEnabled,
        preliminaryPublishAt: toIso(form.preliminaryPublishAt),
        finalPublishAt: toIso(form.finalPublishAt),
        technicalMeetingAt: toIso(form.technicalMeetingAt),
        finalAt: toIso(form.finalAt),
        finalZoomUrl: finalZoomUrl || null,
        finalZoomSendAt: toIso(form.finalZoomSendAt),
        finalZoomStopAt: toIso(form.finalZoomStopAt),
      });
      toast.success("Jadwal edisi disimpan");
      onSaved();
    } catch (e) { toast.error(getErrorMessageWithDefault(e, "Gagal menyimpan jadwal edisi")); }
    finally { setSaving(false); }
  };

  return (
    <div className={glass}>
      <div className="mb-4 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-semibold text-white">Jadwal Edisi (berlaku untuk semua kompetisi)</h2>
          <p className="text-sm text-white/50">Sumber jadwal untuk pengumuman otomatis, email TM, email Zoom final, dan link Zoom Final di landing.</p>
        </div>
        <button onClick={save} disabled={saving} className="inline-flex items-center gap-2 rounded-xl bg-[#C02228] px-4 py-2 text-sm font-medium text-white hover:bg-[#a81c22] disabled:opacity-60">
          <Save className="size-4" /> {saving ? "Menyimpan..." : "Simpan Jadwal"}
        </button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <div><label className={labelClass}>Label edisi</label><input className={inputClass} value={form.label} onChange={(e) => set("label", e.target.value)} /></div>
        <div><label className={labelClass}>Link Zoom Final (publik di landing)</label><input className={inputClass} value={form.finalZoomUrl} onChange={(e) => set("finalZoomUrl", e.target.value)} placeholder="https://..." /></div>
        <div><label className={labelClass}>Pengumuman Penyisihan (auto-publish, WIB)</label><input type="datetime-local" className={inputClass} value={form.preliminaryPublishAt} onChange={(e) => set("preliminaryPublishAt", e.target.value)} /></div>
        <div><label className={labelClass}>Pengumuman Final (jadwal referensi, WIB)</label><input type="datetime-local" className={inputClass} value={form.finalPublishAt} onChange={(e) => set("finalPublishAt", e.target.value)} /></div>
        <div><label className={labelClass}>Technical Meeting Final (WIB)</label><input type="datetime-local" className={inputClass} value={form.technicalMeetingAt} onChange={(e) => set("technicalMeetingAt", e.target.value)} /></div>
        <div><label className={labelClass}>Pelaksanaan Final (WIB)</label><input type="datetime-local" className={inputClass} value={form.finalAt} onChange={(e) => set("finalAt", e.target.value)} /></div>
        <div><label className={labelClass}>Mulai kirim email Zoom (WIB)</label><input type="datetime-local" className={inputClass} value={form.finalZoomSendAt} onChange={(e) => set("finalZoomSendAt", e.target.value)} /></div>
        <div><label className={labelClass}>Batas akhir kirim email Zoom (WIB)</label><input type="datetime-local" className={inputClass} value={form.finalZoomStopAt} onChange={(e) => set("finalZoomStopAt", e.target.value)} /></div>
      </div>
      <div className="mt-4 flex flex-wrap gap-6">
        <label className="flex items-center gap-2 text-sm text-white/80"><input type="checkbox" checked={form.autoPublishEnabled} onChange={(e) => set("autoPublishEnabled", e.target.checked)} /> Auto-publish pengumuman penyisihan</label>
        <label className="flex items-center gap-2 text-sm text-white/80"><input type="checkbox" checked={form.zoomEmailEnabled} onChange={(e) => set("zoomEmailEnabled", e.target.checked)} /> Kirim email Zoom final otomatis</label>
      </div>
      <p className="mt-3 text-xs text-white/40">Isi waktu dalam WIB (Asia/Jakarta). Nilai disimpan sebagai UTC dan ditampilkan kembali sebagai WIB.</p>
    </div>
  );
}

function TimelinePhaseCard({ edition }: { edition: Edition }) {
  const queryClient = useQueryClient();
  const comps = edition.competitions;
  const [slug, setSlug] = useState(comps[0]?.slug ?? "");
  const [modal, setModal] = useState<{ mode: "create" | "edit"; row?: Timeline } | null>(null);

  const activeSlug = comps.some((c) => c.slug === slug) ? slug : comps[0]?.slug ?? "";

  const {
    data: rows = [],
    isLoading: loading,
    isError,
  } = useQuery<Timeline[]>({
    queryKey: ["admin-competition-timeline", activeSlug],
    queryFn: async () => {
      if (!activeSlug) return [];
      const res = await apiClient.get(`/api/competitions/${activeSlug}/timeline`);
      return res.data?.data ?? [];
    },
    enabled: Boolean(activeSlug),
    staleTime: 0,
  });

  const refreshTimeline = () =>
    queryClient.invalidateQueries({ queryKey: ["admin-competition-timeline", activeSlug] });

  const remove = async (id: string) => {
    if (!confirm("Hapus timeline ini?")) return;
    try {
      await apiClient.delete(`/api/competitions/timelines/${id}`);
      toast.success("Timeline dihapus");
      await refreshTimeline();
    }
    catch (e) { toast.error(getErrorMessageWithDefault(e, "Gagal menghapus timeline")); }
  };

  return (
    <div className={glass}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-white">Timeline Fase per Kompetisi</h2>
          <p className="text-sm text-white/50">Dipakai untuk gating peserta/juri dan tampilan timeline landing.</p>
        </div>
        <button onClick={() => setModal({ mode: "create" })} className="inline-flex items-center gap-2 rounded-xl border border-white/15 px-4 py-2 text-sm text-white hover:bg-white/5"><Plus className="size-4" /> Tambah Fase</button>
      </div>
      <div className="mb-4 flex flex-wrap gap-2">
        {comps.map((c) => (
          <button key={c.slug} onClick={() => setSlug(c.slug)} className={`rounded-lg px-3 py-1.5 text-sm ${activeSlug === c.slug ? "bg-white text-black" : "bg-white/5 text-white/70 hover:bg-white/10"}`}>
            {c.name}
          </button>
        ))}
      </div>
      {loading ? <p className="text-white/60">Memuat...</p> : isError ? (
        <p className="text-sm text-rose-300/80">Gagal memuat timeline kompetisi.</p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-white/50"><tr><th className="py-2 pr-3">Fase</th><th className="py-2 pr-3">Nama Stage</th><th className="py-2 pr-3">Mulai</th><th className="py-2 pr-3">Selesai</th><th className="py-2 pr-3">Deskripsi</th><th className="py-2">Aksi</th></tr></thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.id} className="border-t border-white/10 text-white/85">
                  <td className="py-2 pr-3"><span className="rounded-md bg-white/10 px-2 py-0.5 text-xs">{PHASE_LABEL[r.phase] ?? r.phase}</span></td>
                  <td className="py-2 pr-3">{r.stageName}</td>
                  <td className="py-2 pr-3 whitespace-nowrap">{fmtWib(r.startDate)}</td>
                  <td className="py-2 pr-3 whitespace-nowrap">{fmtWib(r.endDate)}</td>
                  <td className="py-2 pr-3 text-white/60">{r.description || "-"}</td>
                  <td className="py-2">
                    <div className="flex gap-2">
                      <button onClick={() => setModal({ mode: "edit", row: r })} className="rounded-md p-1.5 text-white/70 hover:bg-white/10"><Pencil className="size-4" /></button>
                      <button onClick={() => remove(r.id)} className="rounded-md p-1.5 text-red-300 hover:bg-red-500/10"><Trash2 className="size-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {rows.length === 0 && <tr><td colSpan={6} className="py-6 text-center text-white/40">Belum ada timeline.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {modal && <TimelineModal slug={activeSlug} mode={modal.mode} row={modal.row} onClose={() => setModal(null)} onSaved={() => { setModal(null); refreshTimeline(); }} />}
    </div>
  );
}

function TimelineModal({ slug, mode, row, onClose, onSaved }: { slug: string; mode: "create" | "edit"; row?: Timeline; onClose: () => void; onSaved: () => void }) {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    stageName: row?.stageName ?? "",
    phase: row?.phase ?? "REGISTRATION",
    startDate: toInputValue(row?.startDate),
    endDate: toInputValue(row?.endDate),
    description: row?.description ?? "",
  });
  const set = (k: string, v: string) => setForm((p) => ({ ...p, [k]: v }));

  const save = async () => {
    const startDate = toIso(form.startDate); const endDate = toIso(form.endDate);
    if (!form.stageName || !startDate || !endDate) { toast.error("Nama stage, mulai, dan selesai wajib diisi"); return; }
    if (new Date(endDate) <= new Date(startDate)) { toast.error("Waktu selesai harus setelah waktu mulai"); return; }
    setSaving(true);
    try {
      const payload = { stageName: form.stageName, phase: form.phase, startDate, endDate, description: form.description || null };
      if (mode === "edit" && row) await apiClient.put(`/api/competitions/timelines/${row.id}`, payload);
      else await apiClient.post(`/api/competitions/${slug}/timelines`, payload);
      toast.success(mode === "edit" ? "Timeline diperbarui" : "Timeline ditambahkan");
      onSaved();
    } catch (e) { toast.error(getErrorMessageWithDefault(e, "Gagal menyimpan timeline")); }
    finally { setSaving(false); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="w-full max-w-lg rounded-2xl border border-white/10 bg-[#15161A] p-6">
        <div className="mb-4 flex items-center justify-between"><h3 className="text-lg font-semibold text-white">{mode === "edit" ? "Edit Timeline" : "Tambah Timeline"}</h3><button onClick={onClose} className="text-white/60 hover:text-white"><X className="size-5" /></button></div>
        <div className="space-y-3">
          <div><label className={labelClass}>Nama stage (tampil di landing)</label><input className={inputClass} value={form.stageName} onChange={(e) => set("stageName", e.target.value)} placeholder="Contoh: Pendaftaran Gelombang 1" /></div>
          <div><label className={labelClass}>Fase</label><select className={inputClass} value={form.phase} onChange={(e) => set("phase", e.target.value)}>{PHASES.map((p) => <option key={p} value={p}>{PHASE_LABEL[p]} ({p})</option>)}</select></div>
          <div className="grid gap-3 md:grid-cols-2">
            <div><label className={labelClass}>Mulai (WIB)</label><input type="datetime-local" className={inputClass} value={form.startDate} onChange={(e) => set("startDate", e.target.value)} /></div>
            <div><label className={labelClass}>Selesai (WIB)</label><input type="datetime-local" className={inputClass} value={form.endDate} onChange={(e) => set("endDate", e.target.value)} /></div>
          </div>
          <div><label className={labelClass}>Deskripsi (opsional)</label><textarea className={inputClass} rows={3} value={form.description} onChange={(e) => set("description", e.target.value)} /></div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-xl border border-white/15 px-4 py-2 text-sm text-white/80 hover:bg-white/5">Batal</button>
          <button onClick={save} disabled={saving} className="rounded-xl bg-[#C02228] px-4 py-2 text-sm font-medium text-white hover:bg-[#a81c22] disabled:opacity-60">{saving ? "Menyimpan..." : "Simpan"}</button>
        </div>
      </div>
    </div>
  );
}

function EditionManagementCard({ editions, selectedYear, onDone }: { editions: Edition[]; selectedYear: number; onDone: () => void }) {
  const [fromYear, setFromYear] = useState<number>(selectedYear);
  const [toYear, setToYear] = useState<number>(selectedYear + 1);
  const [label, setLabel] = useState(`SEVENT X ${selectedYear + 1}`);
  const [confirmYear, setConfirmYear] = useState("");
  const [loading, setLoading] = useState<"clone" | "activate" | null>(null);
  const selected = editions.find((e) => e.year === selectedYear);
  const isActive = selected?.competitions.some((c) => c.isActive);

  const clone = async () => {
    if (!confirm(`Clone edisi ${fromYear} ke ${toYear}? Ini membuat kompetisi/timeline/kriteria draft (tidak aktif).`)) return;
    setLoading("clone");
    try {
      await apiClient.post(`/api/admin/editions/${fromYear}/clone`, { toYear, label });
      toast.success(`Edisi ${toYear} berhasil dibuat (draft)`);
      onDone();
    } catch (e) { toast.error(getErrorMessageWithDefault(e, "Gagal clone edisi")); }
    finally { setLoading(null); }
  };

  const activate = async () => {
    if (Number(confirmYear) !== selectedYear) { toast.error("Ketik tahun edisi untuk konfirmasi aktivasi"); return; }
    if (!confirm(`Aktifkan edisi ${selectedYear}? Kompetisi edisi lain akan dinonaktifkan.`)) return;
    setLoading("activate");
    try {
      await apiClient.post(`/api/admin/editions/${selectedYear}/activate`, { confirmYear: Number(confirmYear) });
      toast.success(`Edisi ${selectedYear} diaktifkan`);
      onDone();
    } catch (e) { toast.error(getErrorMessageWithDefault(e, "Gagal mengaktifkan edisi")); }
    finally { setLoading(null); }
  };

  return (
    <div className={glass}>
      <h2 className="text-lg font-semibold text-white">Manajemen Edisi</h2>
      <p className="mt-1 text-sm text-white/50">Clone membuat draft (kompetisi/timeline/kriteria/juri assignment dicopy, sertifikat direset, tidak aktif). Aktivasi memindahkan edisi aktif.</p>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
          <p className="mb-3 text-sm font-medium text-white">Clone edisi (buat draft)</p>
          <div className="grid gap-3">
            <div><label className={labelClass}>Sumber tahun</label>
              <select className={inputClass} value={fromYear} onChange={(e) => setFromYear(Number(e.target.value))}>
                {editions.map((e) => <option key={e.year} value={e.year}>{e.year}</option>)}
              </select>
            </div>
            <div><label className={labelClass}>Tahun baru</label><input type="number" className={inputClass} value={toYear} onChange={(e) => setToYear(Number(e.target.value))} /></div>
            <div><label className={labelClass}>Label</label><input className={inputClass} value={label} onChange={(e) => setLabel(e.target.value)} /></div>
            <button onClick={clone} disabled={loading !== null} className="rounded-xl border border-white/15 px-4 py-2 text-sm text-white hover:bg-white/5 disabled:opacity-60">{loading === "clone" ? "Memproses..." : `Clone ${fromYear} → ${toYear}`}</button>
          </div>
        </div>
        <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
          <p className="mb-3 text-sm font-medium text-white">Aktifkan edisi terpilih ({selectedYear})</p>
          <p className="mb-3 text-xs text-white/50">Status saat ini: {isActive ? <span className="text-green-300">Aktif</span> : <span className="text-yellow-200">Tidak aktif / draft</span>}. Aktivasi akan menonaktifkan edisi lain.</p>
          <div className="grid gap-3">
            <div><label className={labelClass}>Ketik tahun ({selectedYear}) untuk konfirmasi</label><input className={inputClass} value={confirmYear} onChange={(e) => setConfirmYear(e.target.value)} placeholder={String(selectedYear)} /></div>
            <button onClick={activate} disabled={loading !== null || isActive} className="rounded-xl bg-[#C02228] px-4 py-2 text-sm font-medium text-white hover:bg-[#a81c22] disabled:opacity-60">{loading === "activate" ? "Memproses..." : isActive ? "Edisi sudah aktif" : `Aktifkan Edisi ${selectedYear}`}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
