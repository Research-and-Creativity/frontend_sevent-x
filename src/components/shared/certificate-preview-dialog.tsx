"use client";

import { useEffect, useRef, useState } from "react";
import { AlertCircle, Download, ExternalLink, Loader2, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
} from "@/components/ui/dialog";
import { apiClient } from "@/lib/api-client";
import { getErrorMessageWithDefault } from "@/lib/errors";

export type CertificatePreviewFile = {
  fileId: string;
  fileName: string;
};

type PreviewState =
  | { status: "idle" }
  | { status: "loading" }
  | { status: "ready"; url: string; mimeType: string }
  | { status: "error"; message: string };

// Tipe blob dari response lebih akurat daripada menebak dari ekstensi,
// tapi tetap ada fallback untuk response tanpa content-type.
export function resolveCertificateMimeType(contentType: unknown, fileName: string) {
  const header = String(contentType ?? "")
    .split(";")[0]
    .trim()
    .toLowerCase();
  if (header && header !== "application/octet-stream" && header !== "binary/octet-stream") {
    return header;
  }
  return fileName.toLowerCase().endsWith(".png") ? "image/png" : "application/pdf";
}

export function CertificatePreviewDialog({
  file,
  title = "Pratinjau Sertifikat",
  subtitle,
  downloadBase,
  footnote = "Pratinjau langsung dari folder sertifikat panitia.",
  onClose,
}: {
  file: CertificatePreviewFile | null;
  title?: string;
  subtitle?: string;
  downloadBase: string;
  footnote?: string;
  onClose: () => void;
}) {
  const [preview, setPreview] = useState<PreviewState>(() =>
    file ? { status: "loading" } : { status: "idle" },
  );
  const [attempt, setAttempt] = useState(0);
  const urlRef = useRef<string | null>(null);

  useEffect(() => {
    if (!file) return;

    let cancelled = false;

    (async () => {
      try {
        const res = await apiClient.get(`${downloadBase}/${file.fileId}/download`, {
          responseType: "blob",
        });
        if (cancelled) return;

        const mimeType = resolveCertificateMimeType(res.headers["content-type"], file.fileName);
        const url = URL.createObjectURL(new Blob([res.data], { type: mimeType }));
        urlRef.current = url;
        setPreview({ status: "ready", url, mimeType });
      } catch (loadError) {
        if (cancelled) return;
        setPreview({
          status: "error",
          message: getErrorMessageWithDefault(loadError, "Gagal membuka sertifikat. Coba lagi."),
        });
      }
    })();

    return () => {
      cancelled = true;
      if (urlRef.current) {
        URL.revokeObjectURL(urlRef.current);
        urlRef.current = null;
      }
    };
  }, [file, downloadBase, attempt]);

  const isReady = preview.status === "ready";
  const isImage =
    isReady &&
    (preview.mimeType.startsWith("image/") || Boolean(file?.fileName.toLowerCase().endsWith(".png")));

  const retry = () => {
    setPreview({ status: "loading" });
    setAttempt((value) => value + 1);
  };

  const handleDownload = () => {
    if (preview.status !== "ready" || !file) return;
    const anchor = document.createElement("a");
    anchor.href = preview.url;
    anchor.download = file.fileName;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  };

  return (
    <Dialog
      open={Boolean(file)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <DialogContent
        showCloseButton={false}
        className="max-h-[90vh] gap-0 overflow-y-auto rounded-2xl border border-white/10 bg-[#15161A] p-0 text-white ring-0 shadow-[0_24px_80px_rgba(0,0,0,0.65)] sm:max-w-4xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-white/10 px-5 py-4 sm:px-6">
          <div className="min-w-0">
            <DialogTitle className="font-display text-lg font-bold text-white">{title}</DialogTitle>
            <DialogDescription className="mt-1 truncate text-xs text-white/50">
              {subtitle ?? ""}
            </DialogDescription>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pratinjau"
            className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full border border-white/15 text-white/60 transition-colors hover:border-white/30 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="bg-[#0E0F12] px-4 py-4 sm:px-5">
          {preview.status === "loading" ? (
            <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 text-white/50 sm:min-h-[320px]">
              <Loader2 className="h-6 w-6 animate-spin" />
              <p className="text-sm">Menyiapkan pratinjau...</p>
            </div>
          ) : preview.status === "error" ? (
            <div className="flex min-h-[240px] flex-col items-center justify-center gap-3 px-6 text-center sm:min-h-[320px]">
              <AlertCircle className="h-7 w-7 text-rose-300" />
              <p className="text-sm text-rose-200/90">{preview.message}</p>
              <button
                type="button"
                onClick={retry}
                className="cursor-pointer rounded-lg border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white"
              >
                Coba lagi
              </button>
            </div>
          ) : isReady ? (
            isImage ? (
              <div className="flex justify-center">
                {/* Blob URL pratinjau tidak bisa dioptimasi next/image. */}
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={preview.url}
                  alt={title}
                  className="max-h-[52vh] w-auto max-w-full rounded-lg object-contain sm:max-h-[68vh]"
                />
              </div>
            ) : (
              <iframe
                src={preview.url}
                title={title}
                className="h-[52vh] min-h-[260px] w-full rounded-lg border border-white/10 bg-white sm:h-[68vh]"
              />
            )
          ) : null}
        </div>

        <div className="flex flex-col gap-3 border-t border-white/10 px-5 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <p className="text-[11px] text-white/40">{footnote}</p>
          <div className="flex flex-wrap items-center gap-2">
            {isReady && (
              <a
                href={preview.url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-white/15 bg-white/5 px-3.5 py-2 text-xs font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Buka tab baru
              </a>
            )}
            {file && (
              <button
                type="button"
                onClick={handleDownload}
                disabled={!isReady}
                className="inline-flex cursor-pointer items-center justify-center gap-2 rounded-lg bg-white px-3.5 py-2 text-xs font-semibold text-black transition-colors hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                Download
              </button>
            )}
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
