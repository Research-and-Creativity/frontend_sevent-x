export type TeamMemberLimits = {
  min: number;
  max: number;
};

const TEAM_MEMBER_LIMITS: Record<string, TeamMemberLimits> = {
  "software-development": { min: 3, max: 5 },
  "ui-ux": { min: 1, max: 3 },
};

/**
 * Ambil batas anggota berdasarkan series kompetisi (software-development / ui-ux).
 * Fallback ke {min:1,max:5} kalau series tidak dikenali.
 */
export function getTeamMemberLimits(series: string): TeamMemberLimits {
  return TEAM_MEMBER_LIMITS[series] ?? { min: 1, max: 5 };
}
