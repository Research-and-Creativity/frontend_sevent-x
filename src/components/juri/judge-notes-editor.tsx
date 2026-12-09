"use client";

import { useState } from "react";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { useUpdateJudgeFeedback } from "@/hooks/use-juri";
import { getErrorMessage } from "@/lib/errors";

// Batas minimal catatan tim FINAL (setelah trim) agar tidak sekadar "-".
const FINAL_FEEDBACK_MIN_LENGTH = 10;

interface JudgeNotesEditorProps {
  submissionId: string;
  feedback: string | null;
  round?: "PENYISIHAN" | "FINAL";
  title?: string;
}

export function JudgeNotesEditor({
  submissionId,
  feedback,
  round,
  title = "Notes For The Team",
}: JudgeNotesEditorProps) {
  const updateFeedback = useUpdateJudgeFeedback(submissionId, round);
  const [notes, setNotes] = useState(() => feedback ?? "");
  const [isEditing, setIsEditing] = useState(false);

  const handleSave = async () => {
    if (
      round === "FINAL" &&
      notes.trim().length < FINAL_FEEDBACK_MIN_LENGTH
    ) {
      toast.error(
        `Catatan/komentar untuk babak FINAL minimal ${FINAL_FEEDBACK_MIN_LENGTH} karakter.`
      );
      return;
    }
    try {
      const updated = await updateFeedback.mutateAsync(notes.trim());
      setNotes(updated.feedback ?? "");
      setIsEditing(false);
      toast.success("Catatan tim berhasil diperbarui.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal memperbarui catatan tim."));
    }
  };

  const handleCancel = () => {
    setNotes(feedback ?? "");
    setIsEditing(false);
  };

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <h3 className="text-sm font-semibold text-white/80">{title}</h3>
        {!isEditing && (
          <button
            type="button"
            onClick={() => setIsEditing(true)}
            className="cursor-pointer rounded-full border border-white/15 bg-white/[0.04] px-4 py-1.5 text-xs font-semibold text-white/80 transition-colors hover:border-white/30 hover:text-white"
          >
            Edit Catatan
          </button>
        )}
      </div>

      {isEditing ? (
        <>
          <Textarea
            rows={4}
            maxLength={2000}
            minLength={round === "FINAL" ? FINAL_FEEDBACK_MIN_LENGTH : undefined}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notes"
            required={round === "FINAL"}
            disabled={updateFeedback.isPending}
            className="min-h-32 rounded-2xl px-6 py-4 bg-white/[0.03] border border-white/30 backdrop-blur-md text-white placeholder:text-white/40 focus-visible:border-[#7D8CFF]/70 focus-visible:ring-0 resize-none disabled:opacity-60"
          />
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={handleCancel}
              disabled={updateFeedback.isPending}
              className="cursor-pointer rounded-full border border-white/15 px-5 py-2 text-xs font-semibold text-white/70 transition-colors hover:text-white disabled:opacity-50"
            >
              Batal
            </button>
            <button
              type="button"
              onClick={handleSave}
              disabled={updateFeedback.isPending}
              className="cursor-pointer rounded-full bg-white px-6 py-2 text-xs font-bold text-[#3B5BFF] transition-colors hover:bg-white/90 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {updateFeedback.isPending ? "Menyimpan..." : "Simpan Catatan"}
            </button>
          </div>
        </>
      ) : (
        <p className="text-white text-sm whitespace-pre-line">{feedback || "-"}</p>
      )}
    </div>
  );
}
