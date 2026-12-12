"use client";

import { useMemo, useState } from "react";
import { Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { getErrorMessageWithDefault } from "@/lib/errors";
import {
  AdminCompetitionOption,
  JudgeEvaluationScore,
  JudgeRound,
  JudgeScoreCriterion,
  JudgeScoreMatrix,
  JudgeScoreSubmission,
  useJudgeScores,
  useManagedJudges,
  useSaveJudgeScores,
} from "@/hooks/use-judge-management";

const selectClass =
  "h-10 rounded-lg border border-white/15 bg-[#101115] px-3 text-sm text-white outline-none transition-colors focus:border-white/40";

const rounds: JudgeRound[] = ["PENYISIHAN", "FINAL"];

function roundLabel(round: JudgeRound) {
  return round === "FINAL" ? "Final" : "Penyisihan";
}

function formatScore(value: number) {
  return Number.isInteger(value) ? String(value) : value.toFixed(2);
}

interface EvaluationEditorProps {
  submission: JudgeScoreSubmission;
  judge: JudgeScoreMatrix["judges"][number];
  criteria: JudgeScoreCriterion[];
  existingScores: JudgeEvaluationScore[];
  feedback: string;
  published: boolean;
  round: JudgeRound;
}

function EvaluationEditor({
  submission,
  judge,
  criteria,
  existingScores,
  feedback,
  published,
  round,
}: EvaluationEditorProps) {
  const saveScores = useSaveJudgeScores();
  const [scores, setScores] = useState<Record<string, string>>(() => {
    const seeded: Record<string, string> = {};
    for (const item of existingScores) seeded[item.criteriaId] = String(item.score);
    return seeded;
  });
  const [notes, setNotes] = useState<Record<string, string>>(() => {
    const seeded: Record<string, string> = {};
    for (const item of existingScores) {
      if (item.note) seeded[item.criteriaId] = item.note;
    }
    return seeded;
  });
  const [teamFeedback, setTeamFeedback] = useState(feedback);

  const total = useMemo(() => {
    let result = 0;
    for (const criterion of criteria) {
      const raw = scores[criterion.id];
      if (raw === undefined || raw === "") continue;
      const value = Number(raw);
      if (Number.isNaN(value)) continue;
      result += (value / (criterion.maxScore || 1)) * criterion.weight;
    }
    return Number(result.toFixed(2));
  }, [criteria, scores]);

  const hasExistingScores = existingScores.length > 0;
  const scoreInputDisabled = published;

  const handleSave = async () => {
    const payloadScores = criteria.flatMap((criterion) => {
      const raw = scores[criterion.id];
      if (raw === undefined || raw === "") return [];
      const value = Number(raw);
      if (Number.isNaN(value)) return [];
      if (value < 0 || value > criterion.maxScore) {
        throw new Error(`Nilai "${criterion.name}" harus 0–${criterion.maxScore}`);
      }
      return [
        {
          criteriaId: criterion.id,
          score: value,
          note: notes[criterion.id]?.trim() || undefined,
        },
      ];
    });

    try {
      await saveScores.mutateAsync({
        submissionId: submission.id,
        judgeId: judge.id,
        round,
        ...(payloadScores.length > 0 ? { scores: payloadScores } : {}),
        feedback: teamFeedback,
      });
      toast.success(`Nilai ${submission.team.teamName} oleh ${judge.user.fullName} disimpan`);
    } catch (err) {
      toast.error(getErrorMessageWithDefault(err, "Gagal menyimpan nilai"));
    }
  };

  return (
    <div className="rounded-xl border border-white/10 bg-[#101115] p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-white">{judge.user.fullName}</p>
          <p className="text-[11px] text-white/35">
            {hasExistingScores ? "Sudah menilai" : "Belum menilai"}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[10px] uppercase tracking-wide text-white/30">Total</p>
          <p className="font-mono text-sm text-white">{formatScore(total)}</p>
        </div>
      </div>

      {criteria.length === 0 ? (
        <p className="mt-4 text-xs text-white/40">
          Belum ada kriteria untuk babak ini.
        </p>
      ) : (
        <div className="mt-4 space-y-3">
          {criteria.map((criterion) => {
            const raw = scores[criterion.id] ?? "";
            const invalid =
              raw !== "" &&
              (Number(raw) < 0 || Number(raw) > criterion.maxScore);
            return (
              <div
                key={criterion.id}
                className="rounded-lg border border-white/5 bg-white/[0.015] p-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-xs font-medium text-white/80">
                      {criterion.name}
                    </p>
                    <p className="mt-0.5 text-[10px] text-white/30">
                      0–{criterion.maxScore} · bobot {criterion.weight}%
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <input
                      type="number"
                      min={0}
                      max={criterion.maxScore}
                      value={raw}
                      disabled={scoreInputDisabled || saveScores.isPending}
                      onChange={(event) =>
                        setScores((current) => ({
                          ...current,
                          [criterion.id]: event.target.value,
                        }))
                      }
                      className={`h-8 w-20 rounded-md border bg-[#15161A] px-2 text-right font-mono text-xs text-white outline-none transition-colors disabled:opacity-50 ${
                        invalid ? "border-rose-400/60" : "border-white/15 focus:border-white/40"
                      }`}
                    />
                    <span className="text-[10px] text-white/30">
                      /{criterion.maxScore}
                    </span>
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={notes[criterion.id] ?? ""}
                  disabled={saveScores.isPending}
                  onChange={(event) =>
                    setNotes((current) => ({
                      ...current,
                      [criterion.id]: event.target.value,
                    }))
                  }
                  placeholder="Catatan kriteria"
                  className="mt-2 w-full resize-none rounded-md border border-white/10 bg-[#15161A] px-2.5 py-2 text-xs text-white placeholder:text-white/25 outline-none transition-colors focus:border-white/30 disabled:opacity-50"
                />
              </div>
            );
          })}
        </div>
      )}

      <div className="mt-3">
        <label className="mb-1.5 block text-[11px] text-white/45">
          Catatan untuk tim
        </label>
        <textarea
          rows={3}
          value={teamFeedback}
          disabled={saveScores.isPending}
          onChange={(event) => setTeamFeedback(event.target.value)}
          placeholder="Catatan evaluasi"
          className="w-full resize-none rounded-lg border border-white/10 bg-[#15161A] px-3 py-2 text-xs text-white placeholder:text-white/25 outline-none transition-colors focus:border-white/30 disabled:opacity-50"
        />
      </div>

      <div className="mt-3 flex items-center justify-between gap-3 border-t border-white/5 pt-3">
        <p className="text-[10px] text-white/30">
          {published && hasExistingScores
            ? "Nilai terkunci. Catatan masih bisa diubah."
            : "Nilai tersimpan dan dikunci setelah disimpan."}
        </p>
        <button
          type="button"
          onClick={handleSave}
          disabled={saveScores.isPending || (published && !hasExistingScores)}
          className="cursor-pointer rounded-lg bg-white px-3 py-1.5 text-xs font-semibold text-[#15161A] transition-colors hover:bg-white/90 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saveScores.isPending ? "Menyimpan..." : "Simpan"}
        </button>
      </div>
    </div>
  );
}

interface ScoresTabProps {
  competitions: AdminCompetitionOption[];
}

export function ScoresTab({ competitions }: ScoresTabProps) {
  const [competitionSlug, setCompetitionSlug] = useState("");
  const [round, setRound] = useState<JudgeRound | null>(null);
  const [judgeId, setJudgeId] = useState("all");
  const [search, setSearch] = useState("");

  const activeCompetition = competitions.find(
    (competition) => competition.slug === (competitionSlug || competitions[0]?.slug)
  );
  const effectiveCompetitionSlug = activeCompetition?.slug ?? "";
  const effectiveRound: JudgeRound =
    round ?? activeCompetition?.activeRound ?? "PENYISIHAN";

  const { data: judges = [] } = useManagedJudges(
    effectiveCompetitionSlug || undefined
  );
  const { data, isLoading } = useJudgeScores(
    effectiveCompetitionSlug || undefined,
    effectiveRound,
    judgeId === "all" ? undefined : judgeId
  );

  const submissions = useMemo(() => {
    const keyword = search.trim().toLowerCase();
    const list = data?.submissions ?? [];
    if (!keyword) return list;
    return list.filter((submission) => {
      return (
        submission.team.teamName.toLowerCase().includes(keyword) ||
        submission.team.teamCode.toLowerCase().includes(keyword) ||
        submission.projectTitle.toLowerCase().includes(keyword)
      );
    });
  }, [data?.submissions, search]);

  if (competitions.length === 0) {
    return (
      <div className="rounded-2xl border border-white/10 bg-[#15161A] p-8 text-center text-sm text-white/50">
        Belum ada kompetisi.
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-white/10 bg-[#15161A] p-4 sm:p-5">
        <div className="flex flex-col gap-3 xl:flex-row xl:items-center xl:justify-between">
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={effectiveCompetitionSlug}
              onChange={(event) => {
                const nextSlug = event.target.value;
                setCompetitionSlug(nextSlug);
                const nextCompetition = competitions.find(
                  (competition) => competition.slug === nextSlug
                );
                setRound(nextCompetition?.activeRound ?? "PENYISIHAN");
                setJudgeId("all");
              }}
              className={selectClass}
              aria-label="Filter kompetisi"
            >
              {competitions.map((competition) => (
                <option key={competition.id} value={competition.slug}>
                  {competition.name}
                </option>
              ))}
            </select>

            <div className="inline-flex rounded-lg border border-white/10 bg-[#101115] p-0.5">
              {rounds.map((item) => (
                <button
                  key={item}
                  type="button"
                  onClick={() => setRound(item)}
                  className={`rounded-md px-3 py-1.5 text-xs transition-colors ${
                    effectiveRound === item
                      ? "bg-white text-[#15161A]"
                      : "text-white/50 hover:text-white"
                  }`}
                >
                  {roundLabel(item)}
                </button>
              ))}
            </div>

            <select
              value={judgeId}
              onChange={(event) => setJudgeId(event.target.value)}
              className={selectClass}
              aria-label="Filter juri"
            >
              <option value="all">Semua juri</option>
              {judges.map((judge) => (
                <option key={judge.id} value={judge.id}>
                  {judge.user.fullName}
                </option>
              ))}
            </select>
          </div>

          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/30" />
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Cari tim"
              className="h-10 w-full rounded-lg border border-white/15 bg-[#101115] pl-9 pr-3 text-sm text-white placeholder:text-white/30 outline-none transition-colors focus:border-white/40 sm:w-64"
            />
          </div>
        </div>
      </div>

      {data?.published && (
        <div className="rounded-xl border border-amber-400/15 bg-amber-400/[0.04] px-4 py-3 text-xs leading-relaxed text-amber-100/70">
          Hasil {roundLabel(effectiveRound).toLowerCase()} sudah dipublikasikan. Nilai
          dikunci; catatan tim dan catatan kriteria tetap bisa diperbarui.
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-2 px-1">
        <p className="text-xs text-white/40">
          {activeCompetition?.name ?? "Kompetisi"} · {roundLabel(effectiveRound)} ·{" "}
          {data?.submissions.length ?? 0} karya
        </p>
        {data && (
          <p className="text-xs text-white/30">
            {data.criteria.length} kriteria · {data.judges.length} juri
          </p>
        )}
      </div>

      {isLoading ? (
        <div className="rounded-2xl border border-white/10 bg-[#15161A] p-10 text-center">
          <Loader2 className="mx-auto h-5 w-5 animate-spin text-white/40" />
          <p className="mt-3 text-sm text-white/45">Memuat nilai...</p>
        </div>
      ) : !data || data.submissions.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#15161A] p-10 text-center text-sm text-white/45">
          {effectiveRound === "FINAL"
            ? "Belum ada karya finalis untuk dinilai."
            : "Belum ada karya yang dikirim."}
        </div>
      ) : submissions.length === 0 ? (
        <div className="rounded-2xl border border-white/10 bg-[#15161A] p-10 text-center text-sm text-white/45">
          Tidak ada tim yang cocok dengan pencarian.
        </div>
      ) : (
        <div className="space-y-4">
          {submissions.map((submission) => {
            const judgesForSubmission =
              judgeId === "all"
                ? data.judges
                : data.judges.filter((judge) => judge.id === judgeId);

            return (
              <div
                key={submission.id}
                className="overflow-hidden rounded-2xl border border-white/10 bg-[#15161A]"
              >
                <div className="flex flex-col gap-2 border-b border-white/10 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-white">
                      {submission.team.teamName}
                    </p>
                    <p className="mt-0.5 text-xs text-white/40">
                      {submission.projectTitle}
                    </p>
                    <p className="mt-1 text-[11px] text-white/30">
                      {submission.team.members
                        .map((member) => member.user.fullName)
                        .join(" · ")}
                    </p>
                  </div>
                  <span className="font-mono text-[11px] text-white/30">
                    {submission.team.teamCode}
                  </span>
                </div>

                <div className="grid gap-3 p-4 xl:grid-cols-2">
                  {judgesForSubmission.length === 0 ? (
                    <p className="text-xs text-white/40">
                      Tidak ada juri pada kompetisi ini.
                    </p>
                  ) : (
                    judgesForSubmission.map((judge) => {
                      const existingScores = submission.scores.filter(
                        (score) => score.judgeId === judge.id
                      );
                      const evaluation = submission.judgeEvaluations.find(
                        (item) => item.judgeId === judge.id
                      );
                      const signature = existingScores
                        .map((score) => `${score.criteriaId}:${score.score}:${score.note ?? ""}`)
                        .join("|");

                      return (
                        <EvaluationEditor
                          key={`${submission.id}:${judge.id}:${signature}`}
                          submission={submission}
                          judge={judge}
                          criteria={data.criteria}
                          existingScores={existingScores}
                          feedback={evaluation?.feedback ?? ""}
                          published={data.published}
                          round={effectiveRound}
                        />
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
