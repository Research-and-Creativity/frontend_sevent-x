"use client";

import { useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import { AlertCircle, Loader2 } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { ConfirmModal } from "@/components/confirm-modal";
import { toast } from "sonner";

import { SubmissionAccordion } from "@/components/juri/submission-accordion";
import {
  useJudgeSubmissionDetail,
  useSubmitJudgeScore,
  useUpdateJudgeFeedback,
} from "@/hooks/use-juri";
import type {
  JudgeSubmissionDetailResponse,
  JudgeSubmissionScore,
} from "@/hooks/use-juri";
import {
  competitionName,
  externalLinks,
  memberNames,
  proposalFile,
  originalityFile,
} from "@/lib/juri-submission";
import { getErrorMessage } from "@/lib/errors";

const glass =
  "relative overflow-hidden rounded-2xl border border-white/10 bg-white/[0.025] " +
  "backdrop-blur-xl shadow-[0_8px_32px_rgba(0,0,0,0.45),inset_0_1px_0_rgba(255,255,255,0.06)] " +
  "before:pointer-events-none before:absolute before:inset-0 before:rounded-2xl " +
  "before:bg-gradient-to-br before:from-white/[0.04] before:to-transparent";

const glassInput =
  "h-14 rounded-full px-6 bg-white/[0.03] border border-white/30 backdrop-blur-md " +
  "text-white placeholder:text-white/40 focus-visible:border-[#7D8CFF]/70 " +
  "focus-visible:ring-0 disabled:opacity-60";

type Criteria = JudgeSubmissionDetailResponse["criteriaList"];

// Batas minimal catatan FINAL (setelah trim) agar tidak sekadar "-".
const FINAL_FEEDBACK_MIN_LENGTH = 10;
const FINAL_CRITERIA_NOTE_MIN_LENGTH = 5;

interface ScoringFormProps {
  submissionId: string;
  teamName: string;
  criteriaList: Criteria;
  existingScores: JudgeSubmissionScore[];
  feedback: string | null;
  isLocked: boolean;
  revisionMode: boolean;
  round: "PENYISIHAN" | "FINAL";
  rubric: { totalWeight: number; isValid: boolean; criteriaCount: number };
}

// Dipisah dari halaman agar state form bisa diinisialisasi sekali dari data
// yang sudah dimuat, tanpa efek setelah render.
function ScoringForm({
  submissionId,
  teamName,
  criteriaList,
  existingScores,
  feedback,
  isLocked,
  revisionMode,
  round,
  rubric,
}: ScoringFormProps) {
  const router = useRouter();
  const submitScore = useSubmitJudgeScore(submissionId);
  const updateFeedback = useUpdateJudgeFeedback(submissionId);

  const [scores, setScores] = useState<Record<string, string>>(() => {
    const seeded: Record<string, string> = {};
    for (const s of existingScores) seeded[s.criteriaId] = String(s.score);
    return seeded;
  });
  const [criteriaNotes, setCriteriaNotes] = useState<Record<string, string>>(() => {
    const seeded: Record<string, string> = {};
    for (const s of existingScores) {
      if (s.note) seeded[s.criteriaId] = s.note;
    }
    return seeded;
  });
  const [notes, setNotes] = useState(() => feedback ?? "");
  const [isEditingNotes, setIsEditingNotes] = useState(false);
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);

  const missing = useMemo(
    () =>
      criteriaList.filter((c) => {
        const raw = scores[c.id];
        return raw === undefined || raw === "" || Number.isNaN(Number(raw));
      }),
    [criteriaList, scores]
  );

  const outOfRange = useMemo(
    () =>
      criteriaList.filter((c) => {
        const raw = scores[c.id];
        if (raw === undefined || raw === "") return false;
        const n = Number(raw);
        return n < 0 || n > c.maxScore;
      }),
    [criteriaList, scores]
  );

  const missingCriteriaNotes = useMemo(
    () =>
      criteriaList.filter(
        (c) =>
          (criteriaNotes[c.id] ?? "").trim().length <
          FINAL_CRITERIA_NOTE_MIN_LENGTH
      ),
    [criteriaList, criteriaNotes]
  );

  const requiresFinalNotes = round === "FINAL";

  const weightedTotal = useMemo(() => {
    let total = 0;
    for (const c of criteriaList) {
      const raw = scores[c.id];
      if (raw === undefined || raw === "") continue;
      const n = Number(raw);
      if (Number.isNaN(n)) continue;
      const maxScore = c.maxScore || 1;
      const weight = c.weight || 0;
      total += (n / maxScore) * weight;
    }
    return parseFloat(total.toFixed(2));
  }, [criteriaList, scores]);

  const groups = useMemo(() => {
    const map = new Map<string, Criteria>();
    for (const c of criteriaList) {
      const key = c.group || "";
      if (!map.has(key)) map.set(key, []);
      map.get(key)!.push(c);
    }
    return Array.from(map.entries());
  }, [criteriaList]);

  const canSubmit =
    criteriaList.length > 0 &&
    rubric.isValid &&
    missing.length === 0 &&
    outOfRange.length === 0 &&
    (
      !requiresFinalNotes ||
      (notes.trim().length >= FINAL_FEEDBACK_MIN_LENGTH &&
        missingCriteriaNotes.length === 0)
    );

  const handleConfirmSubmit = async () => {
    if (!canSubmit) return;

    try {
      await submitScore.mutateAsync({
        scores: criteriaList.map((c) => ({
          criteriaId: c.id,
          score: Number(scores[c.id]),
          note: criteriaNotes[c.id]?.trim() || undefined,
        })),
        feedback: notes.trim(),
        isDraft: false,
      });
      setIsConfirmOpen(false);
      toast.success(`Penilaian untuk "${teamName}" berhasil dikirim!`);
      router.push("/juri/already-submitted");
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal mengirim penilaian."));
    }
  };

  const handleSaveNotes = async () => {
    try {
      const updated = await updateFeedback.mutateAsync(notes.trim());
      setNotes(updated.feedback ?? "");
      setIsEditingNotes(false);
      toast.success("Catatan tim berhasil diperbarui.");
    } catch (err) {
      toast.error(getErrorMessage(err, "Gagal memperbarui catatan tim."));
    }
  };

  const handleCancelNotes = () => {
    setNotes(feedback ?? "");
    setIsEditingNotes(false);
  };

  return (
    <>
      <div className={`${glass} p-6 lg:p-8`}>
        <h2 className="relative font-display text-2xl font-bold tracking-tight text-white mb-2 flex items-center gap-3">
          Judgement {round === "FINAL" ? "Final" : "Preliminary"}
          <span className="inline-flex items-center rounded-full border border-white/15 bg-white/[0.04] px-3 py-0.5 text-xs font-medium text-white/75">
            {round}
          </span>
        </h2>
        <p className="relative text-xs text-white/50 mb-6">
          Kolom bertanda <span className="text-[#7D8CFF] font-bold">*</span> wajib diisi oleh juri sebelum mengirim penilaian.
        </p>

        {revisionMode && (
          <div className="relative mb-5 rounded-xl border border-emerald-400/20 bg-emerald-500/[0.06] px-4 py-3 text-sm text-emerald-100/80">
            Mode revisi aktif. Nilai yang sudah dikunci bisa diperbaiki untuk babak ini.
          </div>
        )}

        {!rubric.isValid && criteriaList.length > 0 && (
          <div className="relative mb-5 rounded-xl border border-white/10 bg-white/[0.025] px-4 py-3 text-sm text-rose-300">
            Rubrik penilaian belum sah (total bobot {rubric.totalWeight}%, wajib 100%).
            Hubungi panitia sebelum mengirim penilaian.
          </div>
        )}

        {criteriaList.length === 0 ? (
          <p className="text-sm text-white/60">
            Kriteria penilaian belum disiapkan panitia.
          </p>
        ) : (
          <div className="relative space-y-6">
            {groups.map(([group, items]) => (
              <div key={group || "default"} className="space-y-4">
                {group && (
                  <div className="text-xs font-semibold uppercase tracking-wider text-white/50">
                    {group}
                  </div>
                )}
                <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
                  {items.map((c) => {
                    const invalid =
                      scores[c.id] !== undefined &&
                      scores[c.id] !== "" &&
                      (Number(scores[c.id]) < 0 || Number(scores[c.id]) > c.maxScore);
                    return (
                      <div
                        key={c.id}
                        className="p-5 rounded-2xl border border-white/10 bg-white/[0.02] space-y-3.5 transition-colors hover:border-white/20"
                      >
                        <div>
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label htmlFor={c.id} className="text-white font-semibold text-sm sm:text-base">
                              {c.name}{" "}
                              <span className="text-[#7D8CFF] font-bold" title="Wajib diisi">*</span>
                            </label>
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-mono text-white/70 bg-white/[0.04] border border-white/10">
                              0–{c.maxScore} (Bobot {c.weight}%)
                            </span>
                          </div>
                          {c.description && (
                            <p className="text-xs text-white/50 leading-relaxed whitespace-pre-line mt-1.5">
                              {c.description}
                            </p>
                          )}
                        </div>

                        <div className="space-y-2">
                          <Input
                            id={c.id}
                            type="number"
                            min={0}
                            max={c.maxScore}
                            disabled={isLocked || submitScore.isPending}
                            value={scores[c.id] ?? ""}
                            onChange={(e) =>
                              setScores((prev) => ({ ...prev, [c.id]: e.target.value }))
                            }
                            placeholder="0"
                            className={`${glassInput} ${invalid ? "border-rose-400/70" : ""}`}
                          />
                          <Textarea
                            rows={2}
                            maxLength={2000}
                            minLength={
                              requiresFinalNotes
                                ? FINAL_CRITERIA_NOTE_MIN_LENGTH
                                : undefined
                            }
                            required={requiresFinalNotes}
                            disabled={isLocked || submitScore.isPending}
                            value={criteriaNotes[c.id] ?? ""}
                            onChange={(e) =>
                              setCriteriaNotes((prev) => ({ ...prev, [c.id]: e.target.value }))
                            }
                            placeholder={
                              requiresFinalNotes
                                ? `Catatan untuk kriteria "${c.name}" (wajib, min ${FINAL_CRITERIA_NOTE_MIN_LENGTH} karakter)`
                                : `Catatan untuk kriteria "${c.name}" (opsional)`
                            }
                            className="w-full text-xs rounded-xl px-4 py-2.5 bg-white/[0.03] border border-white/20 text-white placeholder:text-white/40 focus-visible:border-[#7D8CFF]/70 focus-visible:ring-0 resize-none disabled:opacity-60 transition-colors min-h-[58px]"
                          />
                          {invalid && (
                            <p className="text-xs text-rose-400">
                              Nilai maksimal {c.maxScore}
                            </p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="relative mt-5 flex items-center justify-between text-sm text-white/60">
          <span>Skor berbobot (0–100)</span>
          <span className="font-bold text-white">{weightedTotal}</span>
        </div>

        <div className="relative mt-5 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label htmlFor="notes" className="block text-sm text-white/60">
              Notes for the Team{" "}
              <span className="text-xs text-white/40 font-normal">
                {requiresFinalNotes
                  ? `(Wajib diisi di FINAL, min ${FINAL_FEEDBACK_MIN_LENGTH} karakter)`
                  : "(Opsional)"}
              </span>
            </label>
            {isLocked && !isEditingNotes && (
              <button
                type="button"
                onClick={() => setIsEditingNotes(true)}
                className="cursor-pointer rounded-full border border-white/15 bg-white/[0.04] px-4 py-1.5 text-xs font-semibold text-white/80 transition-colors hover:border-white/30 hover:text-white"
              >
                Edit Catatan
              </button>
            )}
          </div>
          <Textarea
            id="notes"
            rows={4}
            maxLength={2000}
            minLength={requiresFinalNotes ? FINAL_FEEDBACK_MIN_LENGTH : undefined}
            required={requiresFinalNotes}
            disabled={
              (isLocked && !isEditingNotes) ||
              submitScore.isPending ||
              updateFeedback.isPending
            }
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Notes"
            className="min-h-32 rounded-2xl px-6 py-4 bg-white/[0.03] border border-white/30 backdrop-blur-md text-white placeholder:text-white/40 focus-visible:border-[#7D8CFF]/70 focus-visible:ring-0 resize-none disabled:opacity-60"
          />
          {isLocked && isEditingNotes && (
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={handleCancelNotes}
                disabled={updateFeedback.isPending}
                className="cursor-pointer rounded-full border border-white/15 px-5 py-2 text-xs font-semibold text-white/70 transition-colors hover:text-white disabled:opacity-50"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleSaveNotes}
                disabled={updateFeedback.isPending}
                className="cursor-pointer rounded-full bg-white px-6 py-2 text-xs font-bold text-[#3B5BFF] transition-colors hover:bg-white/90 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {updateFeedback.isPending ? "Menyimpan..." : "Simpan Catatan"}
              </button>
            </div>
          )}
        </div>

        {isLocked ? (
          <p className="relative mt-6 text-sm text-white/60">
            Penilaian ini sudah dikunci. Nilai tidak dapat diubah, tetapi catatan
            tim masih bisa diperbarui.
          </p>
        ) : (
          <>
            {missing.length > 0 && criteriaList.length > 0 && (
              <p className="relative mt-4 text-xs text-white/60">
                <span className="text-[#7D8CFF] font-bold">*</span> Harap isi semua nilai kriteria yang bertanda bintang ({missing.length} kriteria belum diisi) sebelum mengirim penilaian.
              </p>
            )}
            {requiresFinalNotes && criteriaList.length > 0 && missingCriteriaNotes.length > 0 && (
              <p className="relative mt-2 text-xs text-rose-300">
                Catatan per kriteria wajib diisi minimal {FINAL_CRITERIA_NOTE_MIN_LENGTH} karakter untuk FINAL ({missingCriteriaNotes.length} kriteria belum memenuhi).
              </p>
            )}
            {requiresFinalNotes && notes.trim().length < FINAL_FEEDBACK_MIN_LENGTH && (
              <p className="relative mt-2 text-xs text-rose-300">
                Catatan umum untuk tim wajib diisi minimal {FINAL_FEEDBACK_MIN_LENGTH} karakter untuk FINAL.
              </p>
            )}
            <div className="relative mt-6 flex justify-end">
              <button
                type="button"
                disabled={!canSubmit || submitScore.isPending}
                onClick={() => setIsConfirmOpen(true)}
                className="cursor-pointer px-10 py-3 rounded-full bg-white text-[#3B5BFF] text-sm font-bold shadow-[0_0_30px_rgba(59,91,255,0.35)] hover:bg-white/90 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitScore.isPending ? "Mengirim..." : "Submit"}
              </button>
            </div>
          </>
        )}
      </div>

      <ConfirmModal
        open={isConfirmOpen}
        onOpenChange={setIsConfirmOpen}
        title="Konfirmasi Submit"
        description={`Apakah Anda yakin ingin mengirimkan penilaian untuk "${teamName}"? Penilaian yang sudah dikirim tidak dapat diubah kembali.`}
        confirmText="Ya, Submit"
        cancelText="Batal"
        onConfirm={handleConfirmSubmit}
      />
    </>
  );
}

export default function AlreadySubmittedDetailPage() {
  const params = useParams<{ submissionId: string }>();
  const submissionId = params.submissionId;

  const { data, isLoading, isError, refetch } =
    useJudgeSubmissionDetail(submissionId);

  const submission = data?.submission;
  const criteriaList = data?.criteriaList ?? [];
  const existingScores = data?.existingScores ?? [];
  const feedback = data?.evaluation?.feedback ?? null;
  const revisionMode = data?.revisionMode ?? false;
  const isLocked = (data?.evaluationStatus?.isLocked ?? false) && !revisionMode;
  const teamName = submission?.team?.teamName ?? "-";

  if (isLoading) {
    return (
      <div className={`${glass} p-10 flex items-center justify-center gap-3 text-white/70`}>
        <Loader2 className="w-5 h-5 animate-spin" />
        <span className="text-sm">Memuat detail karya...</span>
      </div>
    );
  }

  if (isError || !submission) {
    return (
      <div className={`${glass} p-10 text-center space-y-4`}>
        <AlertCircle className="w-8 h-8 text-rose-400 mx-auto" />
        <p className="text-sm font-semibold text-white">
          Gagal memuat detail karya
        </p>
        <p className="text-xs text-white/60">
          Pastikan karya ini memang dinilai oleh Anda.
        </p>
        <Button
          size="sm"
          onClick={() => refetch()}
          className="bg-primary text-white text-xs h-8 rounded-lg"
        >
          Coba Lagi
        </Button>
      </div>
    );
  }

  return (
    <div className="relative isolate space-y-6">
      <div className="pointer-events-none absolute inset-0 -z-10" aria-hidden>
        <div className="absolute -top-10 left-[5%] h-72 w-72 rounded-full bg-[#7D8CFF]/15 blur-[110px]" />
        <div className="absolute top-1/3 right-[0%] h-80 w-80 rounded-full bg-[#8B5CF6]/12 blur-[120px]" />
        <div className="absolute bottom-0 left-[30%] h-72 w-72 rounded-full bg-[#2A3568]/35 blur-[110px]" />
      </div>

      <div className="flex items-center justify-between mb-4">
        <Link
          href="/juri/already-submitted"
          className="text-sm text-text-secondary hover:text-white transition-colors"
        >
          ← Back to Already Submitted
        </Link>
      </div>

      <div className={`${glass} px-6 py-5 lg:px-8 lg:py-6`}>
        <h1 className="relative font-display text-3xl lg:text-4xl font-bold tracking-tight text-white break-words">
          {competitionName(submission)}
        </h1>
      </div>

      <SubmissionAccordion
        team={{ name: teamName, members: memberNames(submission) }}
        product={{
          title: submission.projectTitle ?? "-",
          description: submission.description ?? "-",
        }}
        externalLinks={externalLinks(submission)}
        proposal={proposalFile(submission)}
        originalityProposal={originalityFile(submission)}
      />

      {/* key memaksa form dibangun ulang bila juri/data berganti, sehingga
          nilai draft lama tidak terbawa ke submission berikutnya. */}
      <ScoringForm
        key={submissionId}
        submissionId={submissionId}
        teamName={teamName}
        criteriaList={criteriaList}
        existingScores={existingScores}
        feedback={feedback}
        isLocked={isLocked}
        revisionMode={revisionMode}
        round={data?.round ?? "PENYISIHAN"}
        rubric={data?.rubric ?? { totalWeight: 0, isValid: false, criteriaCount: 0 }}
      />
    </div>
  );
}
