import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";
import { useAuthStore } from "@/store/auth-store";
import type {
  EvaluationJudgeBreakdown,
  TeamAnnouncementItem,
} from "@/types/api";

export interface JudgeSubmissionScore {
  id: string;
  criteriaId: string;
  score: number;
  note?: string | null;
  isLocked: boolean;
  criteria: {
    id: string;
    name: string;
    maxScore: number;
    order: number;
    weight: number;
    group?: string | null;
    description?: string | null;
    round: "PENYISIHAN" | "FINAL";
  };
}

export interface JudgeSubmissionItem {
  id: string;
  teamId: string;
  projectTitle: string;
  description: string;
  // Nullable: kompetisi UI/UX tidak mengisi GitHub/Demo Video, melainkan
  // figmaUrl dan prototypeUrl di bawah.
  githubUrl: string | null;
  demoVideoUrl: string | null;
  deploymentUrl?: string | null;
  figmaUrl?: string | null;
  prototypeUrl?: string | null;
  fileUrl?: string | null;
  originalityFileUrl?: string | null;
  submittedAt: string;
  updatedAt: string;
  team: {
    id: string;
    teamName: string;
    teamCode: string;
    competition: {
      id: string;
      name: string;
      slug: string;
      activeRound?: "PENYISIHAN" | "FINAL";
    };
    members: Array<{
      role: string;
      user: {
        id: string;
        fullName: string;
        email: string;
        institution: string;
      };
    }>;
  };
  scores: JudgeSubmissionScore[];
  evaluationStatus: {
    isEvaluated: boolean;
    isLocked: boolean;
    totalScore: number;
  };
}

export interface JudgeEvaluation {
  id: string;
  feedback: string | null;
  recommendation: JudgeRecommendation | null;
}

export interface JudgeSubmissionDetailResponse {
  submission: JudgeSubmissionItem;
  criteriaList: Array<{
    id: string;
    name: string;
    maxScore: number;
    order: number;
    weight: number;
    group?: string | null;
    description?: string | null;
    round: "PENYISIHAN" | "FINAL";
  }>;
  existingScores: JudgeSubmissionScore[];
  /** Catatan tim & rekomendasi milik juri ini (null bila belum pernah menilai). */
  evaluation: JudgeEvaluation | null;
  evaluationStatus: {
    isEvaluated: boolean;
    isLocked: boolean;
    totalScore: number;
  };
  /** Admin membuka revisi untuk juri + babak ini. */
  revisionMode: boolean;
  round: "PENYISIHAN" | "FINAL";
  rubric: {
    totalWeight: number;
    isValid: boolean;
    criteriaCount: number;
  };
}

export interface SubmitScorePayload {
  scores: Array<{
    criteriaId: string;
    score: number;
    note?: string;
  }>;
  /** Catatan untuk tim, disimpan sekali per karya-juri (bukan per kriteria). */
  feedback?: string;
  isDraft?: boolean;
}

export type JudgeRecommendation = "FINALIST" | "WAITLIST";

export interface JudgeRankingItem {
  rank: number;
  teamId: string;
  submissionId: string | null;
  teamName: string;
  teamCode: string;
  leaderName: string | null;
  submittedAt: string | null;
  projectTitle: string;
  finalScore: number;
  isFullyScored: boolean;
  /** null berarti panitia belum menghitung finalis. */
  isFinalist: boolean | null;
  recommendationTally: Record<JudgeRecommendation, number>;
  judgeBreakdown: EvaluationJudgeBreakdown[];
}

export interface JudgeRankingsResponse {
  competition: {
    id: string;
    name: string;
    slug: string;
    activeRound?: "PENYISIHAN" | "FINAL";
  };
  round: string | null;
  isCalculated: boolean;
  /** Apakah hasil babak aktif sudah dipublikasikan panitia. */
  resultsPublished: boolean;
  expectedJudgeCount?: number;
  rankings: JudgeRankingItem[];
}

// Hook 1: Fetch all submissions assigned to this Judge (GET /api/judge/submissions)
export function useJudgeSubmissions() {
  const userId = useAuthStore((state) => state.user?.id ?? "anon");
  return useQuery<JudgeSubmissionItem[]>({
    queryKey: ["judgeSubmissions", userId],
    queryFn: async () => {
      const res = await apiClient.get("/api/judge/submissions");
      const list = res.data?.data || res.data;
      return Array.isArray(list) ? list : [];
    },
    staleTime: 60 * 1000,
    refetchOnWindowFocus: true,
  });
}

// Hook 2: Fetch single submission detail for scoring (GET /api/judge/submissions/:id)
export function useJudgeSubmissionDetail(
  submissionId: string,
  round?: "PENYISIHAN" | "FINAL"
) {
  const userId = useAuthStore((state) => state.user?.id ?? "anon");
  return useQuery<JudgeSubmissionDetailResponse>({
    queryKey: ["judgeSubmissionDetail", userId, submissionId, round ?? "active"],
    queryFn: async () => {
      const res = await apiClient.get(`/api/judge/submissions/${submissionId}`, {
        params: round ? { round } : undefined,
      });
      return res.data?.data || res.data;
    },
    enabled: Boolean(submissionId),
    staleTime: 30 * 1000,
    refetchOnWindowFocus: true,
  });
}

// Hook 3: Submit or save draft scores for a submission (POST /api/judge/submissions/:id/score)
export function useSubmitJudgeScore(submissionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: SubmitScorePayload) => {
      const res = await apiClient.post(
        `/api/judge/submissions/${submissionId}/score`,
        payload
      );
      return res.data?.data || res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["judgeSubmissions"] });
      queryClient.invalidateQueries({ queryKey: ["judgeRankings"] });
      queryClient.invalidateQueries({
        queryKey: ["judgeSubmissionDetail"],
      });
    },
  });
}

// Hook 4: Simpan rekomendasi juri untuk sebuah karya (PATCH /api/judge/submissions/:id/recommendation)
export function useSubmitJudgeRecommendation(submissionId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (recommendation: JudgeRecommendation) => {
      const res = await apiClient.patch(
        `/api/judge/submissions/${submissionId}/recommendation`,
        { recommendation }
      );
      return res.data?.data || res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["judgeSubmissions"] });
      queryClient.invalidateQueries({ queryKey: ["judgeRankings"] });
      queryClient.invalidateQueries({
        queryKey: ["judgeSubmissionDetail"],
      });
    },
  });
}

// Hook 5: Perbarui catatan tim saja tanpa membuka nilai (PATCH /api/judge/submissions/:id/feedback)
export function useUpdateJudgeFeedback(
  submissionId: string,
  round?: "PENYISIHAN" | "FINAL"
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (feedback: string) => {
      const res = await apiClient.patch(
        `/api/judge/submissions/${submissionId}/feedback`,
        { feedback, round }
      );
      return (res.data?.data || res.data) as {
        id: string;
        feedback: string | null;
        recommendation: JudgeRecommendation | null;
        updatedAt: string;
      };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["judgeSubmissionDetail"],
      });
    },
  });
}

export interface UpdateJudgeNotesPayload {
  feedback?: string;
  criteriaNotes?: Array<{ criteriaId: string; note: string }>;
}

// Hook 6: Perbarui catatan tim dan/atau catatan per kriteria tanpa membuka nilai
// (PATCH /api/judge/submissions/:id/notes)
export function useUpdateJudgeNotes(
  submissionId: string,
  round?: "PENYISIHAN" | "FINAL"
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: UpdateJudgeNotesPayload) => {
      const res = await apiClient.patch(
        `/api/judge/submissions/${submissionId}/notes`,
        { ...payload, round }
      );
      return res.data?.data || res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: ["judgeSubmissionDetail"],
      });
    },
  });
}

// Hook 6: Pengumuman (finalis/pemenang) untuk kompetisi juri (GET /api/admin/announcements)
export function useJudgeAnnouncements(competitionSlug?: string) {
  return useQuery<TeamAnnouncementItem[]>({
    queryKey: ["judgeAnnouncements", competitionSlug],
    queryFn: async () => {
      const res = await apiClient.get("/api/admin/announcements", {
        params: { competitionSlug },
      });
      const list = res.data?.data || res.data;
      return Array.isArray(list) ? list : [];
    },
    enabled: Boolean(competitionSlug),
    staleTime: 60 * 1000,
    refetchOnWindowFocus: true,
  });
}

// Hook 5: Ranking karya pada kompetisi yang dinilai juri ini (GET /api/judge/rankings)
export function useJudgeRankings() {
  const userId = useAuthStore((state) => state.user?.id ?? "anon");
  return useQuery<JudgeRankingsResponse>({
    queryKey: ["judgeRankings", userId],
    queryFn: async () => {
      const res = await apiClient.get("/api/judge/rankings");
      return res.data?.data || res.data;
    },
    staleTime: 60 * 1000,
    refetchOnWindowFocus: true,
  });
}
