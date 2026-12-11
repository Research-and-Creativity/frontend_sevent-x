"use client";

import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Award,
  Download,
  Eye,
  ExternalLink,
  Loader2,
  Search,
  X,
} from "lucide-react";
import { toast } from "sonner";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { apiClient } from "@/lib/api-client";
import { getErrorMessageWithDefault } from "@/lib/errors";
import { useCertificateSearch } from "@/hooks/use-certificate";
import type {
  CertificateFile,
  CertificateItem,
  CertificateMemberResult,
} from "@/hooks/use-certificate";

type PreviewTarget = {
  file: CertificateFile;
  label: string;
  memberName: string;
};

// Tipe blob dari response lebih akurat daripada menebak dari ekstensi,
// tapi tetap ada fallback untuk response tanpa content-type.
function resolveMimeType(contentType: unknown, fileName: string) {
  const header = String(contentType ?? "")
    .split(";")[0]
    .trim()
    .toLowerCase();
  if (header && header !== "application/octet-stream" && header !== "binary/octet-stream") {
    return header;
  }
  return fileName.toLowerCase().endsWith(".png") ? "image/png" : "application/pdf";
}

function CertificateRow({
  item,
  downloadingFileId,
  onDownload,
  onPreview,
}: {
  item: CertificateItem;
  downloadingFileId: string | null;
  onDownload: (file: CertificateFile) => void;
  onPreview: (file: CertificateFile) => void;
}) {
  if (item.status === "missing") {
    return (
      <div className="flex flex-col gap-1 rounded-lg border border-white/10 bg-white/[0.02] p-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-medium text-white/70">{item.label}</p>
          <p className="text-xs text-white/40">Belum tersedia</p>
        </div>
        <span className="text-xs text-white/30">Menunggu panitia</span>
      </div>
    );
  }

  if (item.status === "ambiguous") {
    return (
      <div className="rounded-lg border border-amber-400/30 bg-amber-400/5 p-3">
        <p className="text-sm font-medium text-white">{item.label}</p>
        <p className="mt-1 text-xs text-amber-200/80">
          Ada lebih dari satu file untuk jenis ini. Hubungi panitia untuk memastikan file yang
          benar.
        </p>
        <ul className="mt-2 space-y-1 text-[11px] text-white/40">
          {item.files.map((file) => (
            <li key={file.fileId} className="break-all">
              {file.fileName}
            </li>
          ))}
        </ul>
      </div>
    );
  }

  const file = item.files[0];
  const isDownloading = downloadingFileId === file.fileId;

  return (
    <div className="flex flex-col gap-3 rounded-lg border border-white/10 bg-white/[0.02] p-3 sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <p className="text-sm font-medium text-white">{item.label}</p>
        <p className="mt-0.5 truncate text-xs text-white/40">{file.fileName}</p>
      </div>
      <div className="flex shrink-0 flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onPreview(file)}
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

function MemberResult({
  result,
  downloadingFileId,
  onDownload,
  onPreview,
}: {
  result: CertificateMemberResult;
  downloadingFileId: string | null;
  onDownload: (file: CertificateFile) => void;
  onPreview: (target: PreviewTarget) => void;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
      <div className="mb-3 flex items-center gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/10 text-xs font-bold text-white">
          {result.memberName.charAt(0).toUpperCase()}
        </div>
        <p className="font-medium text-white">{result.memberName}</p>
      </div>
      <div className="space-y-2">
        {result.certificates.map((item) => (
          <CertificateRow
            key={`${item.type}-${item.rank ?? 0}`}
            item={item}
            downloadingFileId={downloadingFileId}
            onDownload={onDownload}
            onPreview={(file) =>
              onPreview({ file, label: item.label, memberName: result.memberName })
            }
          />
        ))}
      </div>
    </div>
  );
}

export default function CertificatePage() {
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [downloadingFileId, setDownloadingFileId] = useState<string | null>(null);
  const [previewTarget, setPreviewTarget] = useState<PreviewTarget | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [previewMime, setPreviewMime] = useState<string | null>(null);
  const [previewError, setPreviewError] = useState("");
  const [isPreviewLoading, setIsPreviewLoading] = useState(false);
  const previewUrlRef = useRef<string | null>(null);
  const previewRequestRef = useRef(0);

  const { data, isFetching, isError, error } = useCertificateSearch(submittedQuery);

  const setPreviewObjectUrl = (url: string | null) => {
    if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    previewUrlRef.current = url;
    setPreviewUrl(url);
  };

  useEffect(() => {
    return () => {
      if (previewUrlRef.current) URL.revokeObjectURL(previewUrlRef.current);
    };
  }, []);

  const closePreview = () => {
    previewRequestRef.current += 1;
    setPreviewTarget(null);
    setPreviewError("");
    setIsPreviewLoading(false);
    setPreviewMime(null);
    setPreviewObjectUrl(null);
  };

  const openPreview = async (target: PreviewTarget) => {
    const requestId = previewRequestRef.current + 1;
    previewRequestRef.current = requestId;
    setPreviewTarget(target);
    setPreviewError("");
    setPreviewMime(null);
    setPreviewObjectUrl(null);
    setIsPreviewLoading(true);

    try {
      const res = await apiClient.get(`/api/certificates/${target.file.fileId}/download`, {
        responseType: "blob",
      });
      if (previewRequestRef.current !== requestId) return;

      const mimeType = resolveMimeType(res.headers["content-type"], target.file.fileName);
      setPreviewMime(mimeType);
      setPreviewObjectUrl(URL.createObjectURL(new Blob([res.data], { type: mimeType })));
    } catch (previewLoadError) {
      if (previewRequestRef.current !== requestId) return;
      setPreviewError(
        getErrorMessageWithDefault(previewLoadError, "Gagal membuka sertifikat. Coba lagi."),
      );
    } finally {
      if (previewRequestRef.current === requestId) setIsPreviewLoading(false);
    }
  };

  const handleSearch = (event: React.FormEvent) => {
    event.preventDefault();
    const nextQuery = query.trim();
    if (!nextQuery) {
      setSubmittedQuery("");
      return;
    }
    setSubmittedQuery(nextQuery);
  };

  const handleDownload = async (file: CertificateFile) => {
    setDownloadingFileId(file.fileId);
    try {
      const res = await apiClient.get(`/api/certificates/${file.fileId}/download`, {
        responseType: "blob",
      });
      const mimeType = resolveMimeType(res.headers["content-type"], file.fileName);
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

  const isImagePreview =
    previewMime?.startsWith("image/") ||
    Boolean(previewTarget?.file.fileName.toLowerCase().endsWith(".png"));

  return (
    <div className="p-6">
      <div className="mb-6">
        <div className="mb-2 flex items-center gap-2 text-white/50">
          <Award className="h-4 w-4" />
          <span className="text-xs font-medium uppercase tracking-wider">Sertifikat Peserta</span>
        </div>
        <h1 className="font-display text-2xl font-bold text-white">Cari Sertifikat</h1>
        <p className="mt-1 text-sm text-white/50">
          Masukkan nama tim atau nama lengkap peserta untuk mengunduh sertifikat.
        </p>
      </div>

      <form onSubmit={handleSearch} className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
          <input
            type="text"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Contoh: Tim Alpha atau Budi Santoso"
            className="w-full rounded-xl border border-white/20 bg-[#15161A] py-3 pl-10 pr-4 text-sm text-white placeholder:text-white/30 focus:border-white/50 focus:outline-none"
          />
        </div>
        <button
          type="submit"
          disabled={isFetching || !query.trim()}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-white px-5 py-3 text-sm font-semibold text-black transition-colors hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {isFetching ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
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
            {getErrorMessageWithDefault(
              error,
              "Sertifikat belum dapat diakses. Pastikan panitia sudah mengaktifkannya.",
            )}
          </p>
        </div>
      ) : !data ? null : data.results.length === 0 ? (
        <div className="mt-6 rounded-xl border border-white/10 bg-white/[0.02] p-10 text-center">
          <p className="text-white/70">
            Tidak ada nama yang cocok dengan <strong className="text-white">{submittedQuery}</strong>.
          </p>
          <p className="mt-2 text-sm text-white/40">
            Pencarian hanya mencakup diri Anda dan anggota satu tim. Periksa kembali ejaan nama.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          <div className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.02] p-5">
            <div>
              <p className="text-xs text-white/50">{data.competitionName}</p>
              <p className="mt-0.5 font-display text-lg font-bold text-white">{data.teamName}</p>
            </div>
            <span
              className={`shrink-0 rounded-full border px-3 py-1 text-xs font-semibold ${
                data.winnerRank != null
                  ? "border-amber-400/40 bg-amber-400/10 text-amber-200"
                  : data.isFinalist
                    ? "border-sky-400/40 bg-sky-400/10 text-sky-200"
                    : "border-white/15 bg-white/5 text-white/60"
              }`}
            >
              {data.winnerRank != null
                ? `Juara ${data.winnerRank}`
                : data.isFinalist
                  ? "Finalis"
                  : "Peserta"}
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3">
            {data.results.map((result) => (
              <MemberResult
                key={result.memberName}
                result={result}
                downloadingFileId={downloadingFileId}
                onDownload={handleDownload}
                onPreview={openPreview}
              />
            ))}
          </div>
        </div>
      )}
      <Dialog
        open={Boolean(previewTarget)}
        onOpenChange={(open) => {
          if (!open) closePreview();
        }}
      >
        <DialogContent
          showCloseButton={false}
          className="max-h-[90vh] gap-0 overflow-y-auto rounded-2xl border border-white/10 bg-[#15161A] p-0 text-white ring-0 shadow-[0_24px_80px_rgba(0,0,0,0.65)] sm:max-w-4xl"
        >
          <div className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-6">
            <div className="min-w-0">
              <DialogTitle className="font-display text-lg font-bold text-white">
                {previewTarget?.label ?? "Pratinjau Sertifikat"}
              </DialogTitle>
              <DialogDescription className="mt-1 truncate text-xs text-white/50">
                {previewTarget
                  ? `${previewTarget.memberName} · ${previewTarget.file.fileName}`
                  : ""}
              </DialogDescription>
            </div>
            <button
              type="button"
              onClick={closePreview}
              aria-label="Tutup pratinjau"
              className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 text-white/60 transition-colors hover:border-white/30 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="bg-[#0E0F12] px-4 py-4 sm:px-5">
            {isPreviewLoading ? (
              <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 text-white/50">
                <Loader2 className="h-6 w-6 animate-spin" />
                <p className="text-sm">Menyiapkan pratinjau...</p>
              </div>
            ) : previewError ? (
              <div className="flex min-h-[320px] flex-col items-center justify-center gap-3 px-6 text-center">
                <AlertCircle className="h-7 w-7 text-rose-300" />
                <p className="text-sm text-rose-200/90">{previewError}</p>
                {previewTarget && (
                  <button
                    type="button"
                    onClick={() => openPreview(previewTarget)}
                    className="cursor-pointer rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                  >
                    Coba lagi
                  </button>
                )}
              </div>
            ) : previewUrl ? (
              isImagePreview ? (
                <div className="flex justify-center">
                  {/* Blob URL pratinjau tidak bisa dioptimasi next/image. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={previewUrl}
                    alt={`Sertifikat ${previewTarget?.memberName ?? ""}`}
                    className="max-h-[52vh] w-auto max-w-full rounded-lg object-contain sm:max-h-[68vh]"
                  />
                </div>
              ) : (
                <iframe
                  src={previewUrl}
                  title={`Sertifikat ${previewTarget?.memberName ?? ""}`}
                  className="h-[52vh] min-h-[260px] w-full rounded-lg border border-white/10 bg-white sm:h-[68vh]"
                />
              )
            ) : null}
          </div>

          <div className="flex flex-col gap-3 border-t border-white/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
            <p className="text-[11px] text-white/40">
              Pratinjau langsung dari folder sertifikat panitia.
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {previewUrl && (
                <a
                  href={previewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  Buka tab baru
                </a>
              )}
              {previewTarget && (
                <button
                  type="button"
                  onClick={() => handleDownload(previewTarget.file)}
                  disabled={downloadingFileId === previewTarget.file.fileId}
                  className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-black transition-colors hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {downloadingFileId === previewTarget.file.fileId ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Download className="h-3.5 w-3.5" />
                  )}
                  Download
                </button>
              )}
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
