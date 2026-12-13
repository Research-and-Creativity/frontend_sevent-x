"use client";

import { useState } from "react";
import { AlertCircle, Award, Download, Eye, Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import {
  CertificatePreviewDialog,
  resolveCertificateMimeType,
} from "@/components/shared/certificate-preview-dialog";
import { apiClient } from "@/lib/api-client";
import { getErrorMessageWithDefault } from "@/lib/errors";
import { useAdminCertificateSearch } from "@/hooks/use-certificate";
import type {
  AdminCertificateEntry,
  AdminCertificateGroup,
  CertificateFile,
  CertificateType,
  PreviewTarget,
} from "@/hooks/use-certificate";

function certificateLabel(entry: AdminCertificateEntry) {
  if (entry.type === "JUARA") {
    return entry.rank ? `Juara ${entry.rank}` : "Juara";
  }
  if (entry.type === "FINALIS") {
    return "Finalis";
  }
  return "Peserta";
}

function badgeClass(type: CertificateType) {
  if (type === "JUARA") {
    return "border-amber-400/40 bg-amber-400/10 text-amber-200";
  }
  if (type === "FINALIS") {
    return "border-sky-400/40 bg-sky-400/10 text-sky-200";
  }
  return "border-white/15 bg-white/5 text-white/60";
}

function CertificateEntryRow({
  entry,
  downloadingFileId,
  onDownload,
  onPreview,
}: {
  entry: AdminCertificateEntry;
  downloadingFileId: string | null;
  onDownload: (file: CertificateFile) => void;
  onPreview: (target: PreviewTarget) => void;
}) {
  const file: CertificateFile = { fileId: entry.fileId, fileName: entry.fileName };
  const label = certificateLabel(entry);
  const isDownloading = downloadingFileId === entry.fileId;

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-white/10 bg-white/[0.02] p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-bold text-white">
          {entry.memberName.charAt(0).toUpperCase()}
        </div>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="truncate text-sm font-medium text-white">{entry.memberName}</p>
            <span
              className={`shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badgeClass(entry.type)}`}
            >
              {label}
            </span>
          </div>
          <p className="mt-0.5 truncate text-xs text-white/40">{entry.fileName}</p>
        </div>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onPreview({ file, label, memberName: entry.memberName })}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white"
        >
          <Eye className="h-3.5 w-3.5" />
          Lihat
        </button>
        <button
          type="button"
          onClick={() => onDownload(file)}
          disabled={isDownloading}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-black transition-colors hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isDownloading ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Download className="h-3.5 w-3.5" />
          )}
          {isDownloading ? "Mengunduh..." : "Download"}
        </button>
      </div>
    </div>
  );
}

function CompetitionGroup({
  group,
  downloadingFileId,
  onDownload,
  onPreview,
}: {
  group: AdminCertificateGroup;
  downloadingFileId: string | null;
  onDownload: (file: CertificateFile) => void;
  onPreview: (target: PreviewTarget) => void;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="font-display text-base font-bold text-white">{group.competitionName}</p>
        <span className="rounded-full border border-white/15 bg-white/5 px-2.5 py-0.5 text-[11px] text-white/60">
          {group.results.length} sertifikat
        </span>
      </div>

      <div className="space-y-2">
        {group.results.map((entry) => (
          <CertificateEntryRow
            key={entry.fileId}
            entry={entry}
            downloadingFileId={downloadingFileId}
            onDownload={onDownload}
            onPreview={onPreview}
          />
        ))}
      </div>

      {group.unrecognizedFiles.length > 0 && (
        <div className="mt-3 rounded-lg border border-amber-400/30 bg-amber-400/5 p-3">
          <p className="text-xs font-semibold text-amber-200/90">
            {group.unrecognizedFiles.length} file tidak dikenali pola penamaannya
          </p>
          <ul className="mt-1.5 space-y-1 text-[11px] text-white/40">
            {group.unrecognizedFiles.map((file) => (
              <li key={file.fileId} className="break-all">
                {file.fileName}
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

export default function AdminCertificatePage() {
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [downloadingFileId, setDownloadingFileId] = useState<string | null>(null);
  const [previewTarget, setPreviewTarget] = useState<PreviewTarget | null>(null);

  const { data, isFetching, isError, error, triggerSearch } =
    useAdminCertificateSearch(submittedQuery);

  const groups = data ? Object.entries(data.competitions) : [];

  const handleSearch = async (event: React.FormEvent) => {
    event.preventDefault();
    const nextQuery = query.trim();
    if (!nextQuery) return;
    setSubmittedQuery(nextQuery);
    await triggerSearch(nextQuery);
  };

  const handleDownload = async (file: CertificateFile) => {
    setDownloadingFileId(file.fileId);
    try {
      const res = await apiClient.get(`/api/admin/certificates/${file.fileId}/download`, {
        responseType: "blob",
      });
      const mimeType = resolveCertificateMimeType(res.headers["content-type"], file.fileName);
      const blob = new Blob([res.data], { type: mimeType });
      const url = window.URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = file.fileName;
      document.body.appendChild(anchor);
      anchor.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(anchor);
      toast.success("Sertifikat berhasil diunduh");
    } catch (downloadError) {
      toast.error(
        getErrorMessageWithDefault(downloadError, "Gagal mengunduh sertifikat. Silakan coba lagi."),
      );
    } finally {
      setDownloadingFileId(null);
    }
  };

  return (
    <div className="p-2 sm:p-0">
      <div className="mb-6">
        <div className="mb-2 flex items-center gap-2 text-white/50">
          <Award className="h-4 w-4" />
          <span className="text-xs font-medium uppercase tracking-wider">Sertifikat Admin</span>
        </div>
        <h1 className="font-display text-2xl font-bold text-white">Cari Sertifikat</h1>
        <p className="mt-1 text-sm text-white/50">
          Cari sertifikat seluruh kompetisi berdasarkan nama peserta.
        </p>
      </div>

      <form onSubmit={handleSearch} className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Contoh: Surya"
            className="w-full rounded-xl border border-white/20 bg-[#15161A] py-3 pl-10 pr-4 text-sm text-white placeholder:text-white/30 focus:border-white/50 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={isFetching || !query.trim()}
          className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-black transition-colors hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isFetching ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Search className="h-4 w-4" />
          )}
          Cari
        </button>
      </form>

      {!submittedQuery ? null : isFetching ? (
        <div className="flex items-center justify-center p-10">
          <p className="text-white/60">Mencari sertifikat...</p>
        </div>
      ) : isError ? (
        <div className="mt-6 flex items-start gap-3 rounded-xl border border-rose-500/30 bg-rose-500/5 p-5">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-300" />
          <p className="text-sm text-rose-200/90">
            {getErrorMessageWithDefault(error, "Gagal mencari sertifikat. Silakan coba lagi.")}
          </p>
        </div>
      ) : !data ? null : groups.length === 0 ? (
        <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.02] p-10 text-center">
          <p className="text-white/70">
            Tidak ada sertifikat yang cocok dengan{" "}
            <strong className="text-white">{submittedQuery}</strong>.
          </p>
          <p className="mt-2 text-sm text-white/40">Periksa kembali ejaan nama peserta.</p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          <p className="text-sm text-white/50">
            <span className="font-semibold text-white">{data.total}</span> sertifikat ditemukan di{" "}
            {groups.length} kompetisi
            {data.unrecognizedTotal > 0
              ? ` · ${data.unrecognizedTotal} file penamaannya tidak dikenali`
              : ""}
            .
          </p>

          {groups.map(([competitionId, group]) => (
            <CompetitionGroup
              key={competitionId}
              group={group}
              downloadingFileId={downloadingFileId}
              onDownload={handleDownload}
              onPreview={setPreviewTarget}
            />
          ))}
        </div>
      )}

      <CertificatePreviewDialog
        key={previewTarget?.file.fileId ?? "closed"}
        file={previewTarget?.file ?? null}
        title={previewTarget?.label}
        subtitle={
          previewTarget
            ? `${previewTarget.memberName} · ${previewTarget.file.fileName}`
            : undefined
        }
        downloadBase="/api/admin/certificates"
        onClose={() => setPreviewTarget(null)}
      />
    </div>
  );
}
