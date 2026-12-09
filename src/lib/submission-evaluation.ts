import type {
  EvaluationCriteriaScore,
  EvaluationJudgeBreakdown,
  Submission,
  TeamAnnouncementEvaluation,
} from "@/types/api";
import type { ScoringRound } from "@/components/peserta/round-scoring-tabs";

export function buildSubmissionEvaluation(
  submission: Submission | null | undefined,
  round: ScoringRound = "PENYISIHAN"
): TeamAnnouncementEvaluation | null {
  const rawScores = submission?.scores;
  if (!rawScores || rawScores.length === 0) return null;

  const roundScores = rawScores.filter((s) => {
    const scoreRound = s.round ?? s.criteria.round ?? "PENYISIHAN";
    const criteriaRound = s.criteria.round ?? round;
    return scoreRound === round && criteriaRound === round;
  });
  if (roundScores.length === 0) return null;

  const scores = roundScores;

  const feedbackByJudgeId = new Map<string, string | null>();
  const feedbackByJudgeName = new Map<string, string | null>();
  for (const ev of submission?.judgeEvaluations ?? []) {
    if ((ev.round ?? "PENYISIHAN") !== round) continue;
    const jId = ev.judge?.id ?? ev.judgeId;
    if (jId) feedbackByJudgeId.set(jId, ev.feedback ?? null);
    if (ev.judge?.user?.fullName) {
      feedbackByJudgeName.set(ev.judge.user.fullName, ev.feedback ?? null);
    }
  }

  const byJudge = new Map<string, { judgeName: string; items: typeof scores }>();
  for (const item of scores) {
    const jId =
      item.judge?.id ||
      item.judgeId ||
      item.judge?.user?.fullName ||
      item.id;
    if (!byJudge.has(jId)) {
      byJudge.set(jId, {
        judgeName: item.judge?.user?.fullName || "Juri",
        items: [],
      });
    }
    byJudge.get(jId)!.items.push(item);
  }

  const judgeBreakdown: EvaluationJudgeBreakdown[] = [];
  let sumJudgeAvg = 0;

  for (const [jId, group] of byJudge.entries()) {
    const sorted = group.items
      .slice()
      .sort((a, b) => (a.criteria.order ?? 0) - (b.criteria.order ?? 0));
    const hasWeights = sorted.some((s) => (s.criteria.weight ?? 0) > 0);
    const totalWeight = sorted.reduce(
      (acc, s) => acc + (s.criteria.weight ?? 0),
      0
    );

    const rawWeighted = hasWeights
      ? sorted.reduce((acc, s) => {
          const maxScore = s.criteria.maxScore > 0 ? s.criteria.maxScore : 1;
          const weight = s.criteria.weight ?? 0;
          return acc + (s.score / maxScore) * weight;
        }, 0)
      : sorted.reduce((acc, s) => acc + s.score, 0) / sorted.length;

    const normalized =
      hasWeights && totalWeight > 0 && totalWeight !== 100
        ? (rawWeighted / totalWeight) * 100
        : rawWeighted;
    const roundedAvg = parseFloat(normalized.toFixed(2));
    sumJudgeAvg += roundedAvg;

    const criteriaScores: EvaluationCriteriaScore[] = sorted.map((s) => ({
      criteriaId: s.criteria.id,
      criteriaName: s.criteria.name,
      score: s.score,
      maxScore: s.criteria.maxScore,
      weight: s.criteria.weight ?? 0,
      note: s.note ?? null,
    }));

    judgeBreakdown.push({
      judgeId: jId,
      judgeName: group.judgeName,
      criteriaCount: criteriaScores.length,
      averageScore: roundedAvg,
      feedback:
        feedbackByJudgeId.get(jId) ??
        feedbackByJudgeName.get(group.judgeName) ??
        null,
      criteriaScores,
    });
  }

  if (judgeBreakdown.length === 0) return null;

  return {
    finalScore: parseFloat((sumJudgeAvg / judgeBreakdown.length).toFixed(2)),
    isFullyScored: scores.every((s) => s.isLocked),
    judgeBreakdown,
  };
}
