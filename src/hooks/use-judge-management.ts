import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiClient } from "@/lib/api-client";

export type JudgeRound = "PENYISIHAN" | "FINAL";

export interface AdminCompetitionOption {
  id: string;
  name: string;
  slug: string;
  activeRound?: JudgeRound;
  isActive?: boolean;
}

export interface ManagedJudge {
  id: string;
  userId: string;
  competitionId: string;
  competitionSlug: string;
  competition: {
    id: string;
    name: string;
    slug: string;
    activeRound?: JudgeRound;
  };
  user: {
    id: string;
    fullName: string;
    email: string;
    institution?: string | null;
    isActive: boolean;
    mustChangePassword: boolean;
    createdAt?: string;
  };
  progress: Record<JudgeRound, { evaluated: number; total: number }>;
  revision: {
    competition: Record<JudgeRound, boolean>;
    judge: Partial<Record<JudgeRound, boolean>> | null;
    effective: Record<JudgeRound, boolean>;
  };
}

export interface RevisionSettingsResponse {
  competition: { id: string; name: string; slug: string };
  settings: Array<{
    judgeId: string | null;
    round: JudgeRound;
    enabled: boolean;
  }>;
  published: Record<JudgeRound, boolean>;
}

export interface JudgeScoreCriterion {
  id: string;
  name: string;
  description?: string | null;
  group?: string | null;
  weight: number;
  maxScore: number;
  order: number;
  round: JudgeRound;
}

export interface JudgeEvaluationScore {
  id: string;
  judgeId: string;
  criteriaId: string;
  score: number;
  note: string | null;
  isLocked: boolean;
}

export interface JudgeEvaluationRecord {
  id: string;
  judgeId: string;
  feedback: string | null;
  recommendation: "FINALIST" | "WAITLIST" | null;
}

export interface JudgeScoreSubmission {
  id: string;
  projectTitle: string;
  team: {
    id: string;
    teamName: string;
    teamCode: string;
    members: Array<{
      role: string;
      user: { id: string; fullName: string };
    }>;
  };
  scores: JudgeEvaluationScore[];
  judgeEvaluations: JudgeEvaluationRecord[];
}

export interface JudgeScoreMatrix {
  competition: {
    id: string;
    name: string;
    slug: string;
    activeRound: JudgeRound;
  };
  round: JudgeRound;
  published: boolean;
  criteria: JudgeScoreCriterion[];
  judges: Array<{
    id: string;
    userId: string;
    user: { id: string; fullName: string; email: string };
  }>;
  submissions: JudgeScoreSubmission[];
}

export interface SaveJudgeScoresPayload {
  submissionId: string;
  judgeId: string;
  round: JudgeRound;
  scores?: Array<{ criteriaId: string; score: number; note?: string }>;
  feedback?: string;
}

export function useAdminCompetitions() {
  return useQuery<AdminCompetitionOption[]>({
    queryKey: ["adminCompetitions"],
    queryFn: async () => {
      const res = await apiClient.get("/api/admin/competitions");
      const list = res.data?.data || res.data;
      return Array.isArray(list) ? list : [];
    },
    staleTime: 60 * 1000,
  });
}

export function useManagedJudges(competitionSlug?: string) {
  return useQuery<ManagedJudge[]>({
    queryKey: ["managedJudges", competitionSlug ?? "all"],
    queryFn: async () => {
      const res = await apiClient.get("/api/admin/judges", {
        params: competitionSlug ? { competitionSlug } : undefined,
      });
      const list = res.data?.data || res.data;
      return Array.isArray(list) ? list : [];
    },
    staleTime: 30 * 1000,
    refetchOnWindowFocus: true,
  });
}

export function useAdminJudgeUserSearch(search: string) {
  return useQuery({
    queryKey: ["judgeUserSearch", search],
    queryFn: async () => {
      const res = await apiClient.get("/api/admin/users", {
        params: { search, limit: 10 },
      });
      const payload = res.data?.data || res.data;
      const users = payload?.users ?? payload;
      return Array.isArray(users)
        ? (users as Array<{
            id: string;
            fullName: string;
            email: string;
            role: string;
            institution?: string | null;
          }>)
        : [];
    },
    enabled: search.trim().length >= 2,
    staleTime: 30 * 1000,
  });
}

export interface CreateJudgePayload {
  competitionSlug: string;
  userId?: string;
  fullName?: string;
  email?: string;
  institution?: string;
}

export function useCreateJudge() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: CreateJudgePayload) => {
      const res = await apiClient.post("/api/admin/judges", payload);
      return (res.data?.data || res.data) as {
        judge: ManagedJudge;
        temporaryPassword: string | null;
      };
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["managedJudges"] });
      queryClient.invalidateQueries({ queryKey: ["adminUsers"] });
      queryClient.invalidateQueries({ queryKey: ["judgeUserSearch"] });
    },
  });
}

export function useUpdateJudge() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({
      judgeId,
      ...payload
    }: {
      judgeId: string;
      fullName?: string;
      email?: string;
      institution?: string;
      competitionSlug?: string;
      isActive?: boolean;
    }) => {
      const res = await apiClient.patch(`/api/admin/judges/${judgeId}`, payload);
      return res.data?.data || res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["managedJudges"] });
      queryClient.invalidateQueries({ queryKey: ["adminUsers"] });
    },
  });
}

export function useResetJudgePassword() {
  return useMutation({
    mutationFn: async (judgeId: string) => {
      const res = await apiClient.post(`/api/admin/judges/${judgeId}/reset-password`);
      return (res.data?.data || res.data) as { temporaryPassword: string };
    },
  });
}

export function useDeleteJudge() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (judgeId: string) => {
      const res = await apiClient.delete(`/api/admin/judges/${judgeId}`);
      return res.data?.data || res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["managedJudges"] });
      queryClient.invalidateQueries({ queryKey: ["adminUsers"] });
    },
  });
}

export function useRevisionSettings(competitionSlug?: string) {
  return useQuery<RevisionSettingsResponse>({
    queryKey: ["revisionSettings", competitionSlug ?? "none"],
    queryFn: async () => {
      const res = await apiClient.get("/api/admin/revision-settings", {
        params: { competitionSlug },
      });
      return res.data?.data || res.data;
    },
    enabled: Boolean(competitionSlug),
    staleTime: 15 * 1000,
  });
}

export function useSetRevisionSetting() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: {
      competitionSlug: string;
      round: JudgeRound;
      judgeId?: string | null;
      enabled: boolean | null;
    }) => {
      const res = await apiClient.put("/api/admin/revision-settings", payload);
      return res.data?.data || res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["revisionSettings"] });
      queryClient.invalidateQueries({ queryKey: ["managedJudges"] });
    },
  });
}

export function useJudgeScores(
  competitionSlug?: string,
  round?: JudgeRound,
  judgeId?: string
) {
  return useQuery<JudgeScoreMatrix>({
    queryKey: ["judgeScores", competitionSlug, round, judgeId ?? "all"],
    queryFn: async () => {
      const res = await apiClient.get("/api/admin/judge-scores", {
        params: {
          competitionSlug,
          round,
          ...(judgeId ? { judgeId } : {}),
        },
      });
      return res.data?.data || res.data;
    },
    enabled: Boolean(competitionSlug && round),
    staleTime: 15 * 1000,
    refetchOnWindowFocus: true,
  });
}

export function useSaveJudgeScores() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (payload: SaveJudgeScoresPayload) => {
      const res = await apiClient.patch("/api/admin/judge-scores", payload);
      return res.data?.data || res.data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["judgeScores"] });
      queryClient.invalidateQueries({ queryKey: ["managedJudges"] });
    },
  });
}
