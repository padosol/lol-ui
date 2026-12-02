import { z } from "zod";
import {
  ADMIN_ID_PATTERNS,
  blankToNull,
  isOnOrAfter,
  type AdminValidationT,
  type CorrectTeamNameRequest,
  type CreateTeamRequest,
  type EsportsTeam,
  type EsportsTeamName,
  type RenameTeamRequest,
  type TeamNameHistoryRequest,
  type UpdateTeamRequest,
} from "@/entities/esports";

const TEAM_CODE_MAX = 20;

function teamCodeSchema(t: AdminValidationT) {
  return z.string().trim().min(1, t("required")).max(TEAM_CODE_MAX, t("tooLong"));
}

// --- 등록 ---------------------------------------------------------------------

export interface TeamCreateFormValues {
  teamId: string;
  teamCode: string;
  name: string;
  nameEng: string;
  imageUrl: string;
  darkImageUrl: string;
  homeLeagueId: string;
  parentTeamId: string;
  foundedAt: string;
  nameSince: string;
}

export function teamCreateDefaults(): TeamCreateFormValues {
  return {
    teamId: "",
    teamCode: "",
    name: "",
    nameEng: "",
    imageUrl: "",
    darkImageUrl: "",
    homeLeagueId: "",
    parentTeamId: "",
    foundedAt: "",
    nameSince: "",
  };
}

export function createTeamCreateSchema(t: AdminValidationT) {
  return z.object({
    teamId: z.string().trim().regex(ADMIN_ID_PATTERNS.team, t("idPattern")),
    teamCode: teamCodeSchema(t),
    name: z.string().trim().min(1, t("required")),
    nameEng: z.string(),
    imageUrl: z.string(),
    darkImageUrl: z.string(),
    homeLeagueId: z.string(),
    parentTeamId: z.string(),
    foundedAt: z.string(),
    nameSince: z.string(),
  });
}

export function toCreateTeamRequest(v: TeamCreateFormValues): CreateTeamRequest {
  return {
    teamId: v.teamId.trim(),
    teamCode: v.teamCode.trim(),
    name: v.name.trim(),
    nameEng: blankToNull(v.nameEng),
    imageUrl: blankToNull(v.imageUrl),
    darkImageUrl: blankToNull(v.darkImageUrl),
    homeLeagueId: blankToNull(v.homeLeagueId),
    parentTeamId: blankToNull(v.parentTeamId),
    foundedAt: blankToNull(v.foundedAt),
    nameSince: blankToNull(v.nameSince),
  };
}

// --- 기본 정보(PUT 은 리그·상위 팀·창단일만) --------------------------------------

export interface TeamBasicFormValues {
  homeLeagueId: string;
  parentTeamId: string;
  foundedAt: string;
}

export function teamBasicDefaults(team: EsportsTeam): TeamBasicFormValues {
  return {
    homeLeagueId: team.homeLeagueId ?? "",
    parentTeamId: team.parentTeamId ?? "",
    foundedAt: team.foundedAt ?? "",
  };
}

export function toUpdateTeamRequest(v: TeamBasicFormValues): UpdateTeamRequest {
  return {
    homeLeagueId: blankToNull(v.homeLeagueId),
    parentTeamId: blankToNull(v.parentTeamId),
    foundedAt: blankToNull(v.foundedAt),
  };
}

// --- 상위 팀(1단계만) -----------------------------------------------------------

const byName = (a: EsportsTeam, b: EsportsTeam) => a.name.localeCompare(b.name);

/**
 * 상위 팀으로 고를 수 있는 팀: 자기 자신이 아니고, 상위 팀이 없고, 해체되지 않은 팀.
 * 지금 지정된 상위 팀은 해체됐어도 남긴다(선택이 사라지면 저장할 때 null 로 덮인다).
 */
export function parentTeamCandidates(
  teams: readonly EsportsTeam[],
  selfId?: string,
  currentParentId?: string | null
): EsportsTeam[] {
  return teams
    .filter(
      (x) =>
        x.teamId !== selfId &&
        x.parentTeamId === null &&
        (x.disbandedAt === null || x.teamId === currentParentId)
    )
    .sort(byName);
}

/** 이 팀을 상위 팀으로 둔 팀들. 있으면 이 팀에는 상위 팀을 지정할 수 없다. */
export function childTeams(teams: readonly EsportsTeam[], teamId: string): EsportsTeam[] {
  return teams.filter((x) => x.parentTeamId === teamId).sort(byName);
}

// --- 목록 거르기 ----------------------------------------------------------------

/** 리그 필터에서 "리그 없음"을 뜻하는 값. */
export const NO_LEAGUE = "__none";

export interface TeamFilter {
  q: string;
  /** "" = 전체, NO_LEAGUE = 리그 없음, 그 밖에는 leagueId */
  league: string;
}

/** 검색·리그로 거르고, 조직끼리 묶어(상위 팀 다음 하위 팀) 이름순, 해체한 팀은 뒤로. */
export function filterTeams(teams: readonly EsportsTeam[], filter: TeamFilter): EsportsTeam[] {
  const q = filter.q.trim().toLowerCase();
  const byId = new Map(teams.map((x) => [x.teamId, x]));
  const orgName = (x: EsportsTeam) => (x.parentTeamId ? byId.get(x.parentTeamId)?.name : undefined) ?? x.name;

  return teams
    .filter((x) => {
      if (filter.league === NO_LEAGUE ? x.homeLeagueId !== null : filter.league && x.homeLeagueId !== filter.league) {
        return false;
      }
      if (!q) return true;
      return [x.teamId, x.teamCode, x.name, x.nameEng ?? ""].some((s) => s.toLowerCase().includes(q));
    })
    .sort(
      (a, b) =>
        Number(a.disbandedAt !== null) - Number(b.disbandedAt !== null) ||
        orgName(a).localeCompare(orgName(b)) ||
        Number(a.parentTeamId !== null) - Number(b.parentTeamId !== null) ||
        a.name.localeCompare(b.name)
    );
}

// --- 현재 이름: 개명·오입력 정정 ---------------------------------------------------

export type TeamNameMode = "rename" | "correct";

export interface TeamNameFormValues {
  /** 개명일(새 이름 시작일). 개명에서만 */
  renamedOn: string;
  teamCode: string;
  name: string;
  nameEng: string;
  imageUrl: string;
  darkImageUrl: string;
  /** 지금 이름을 쓰기 시작한 날. 정정에서만 */
  nameSince: string;
  /** 개명에서, 지금 이름 시작일(nameSince·foundedAt)을 모를 때만 */
  previousNameFrom: string;
  note: string;
}

export function teamNameDefaults(team: EsportsTeam): TeamNameFormValues {
  return {
    renamedOn: "",
    teamCode: team.teamCode,
    name: team.name,
    nameEng: team.nameEng ?? "",
    imageUrl: team.imageUrl ?? "",
    darkImageUrl: team.darkImageUrl ?? "",
    nameSince: team.nameSince ?? "",
    previousNameFrom: "",
    note: "",
  };
}

export function needsPreviousNameFrom(team: Pick<EsportsTeam, "nameSince" | "foundedAt">): boolean {
  return team.nameSince === null && team.foundedAt === null;
}

export function createTeamNameSchema(t: AdminValidationT, mode: TeamNameMode) {
  return z
    .object({
      renamedOn: mode === "rename" ? z.string().min(1, t("required")) : z.string(),
      teamCode: teamCodeSchema(t),
      name: z.string().trim().min(1, t("required")),
      nameEng: z.string(),
      imageUrl: z.string(),
      darkImageUrl: z.string(),
      nameSince: z.string(),
      previousNameFrom: z.string(),
      note: z.string(),
    })
    .refine((v) => mode !== "rename" || !v.previousNameFrom || !v.renamedOn || v.previousNameFrom < v.renamedOn, {
      message: t("endBeforeStart"),
      path: ["previousNameFrom"],
    });
}

export function toRenameRequest(v: TeamNameFormValues): RenameTeamRequest {
  return {
    renamedOn: v.renamedOn,
    teamCode: v.teamCode.trim(),
    name: v.name.trim(),
    nameEng: blankToNull(v.nameEng),
    imageUrl: blankToNull(v.imageUrl),
    darkImageUrl: blankToNull(v.darkImageUrl),
    previousNameFrom: blankToNull(v.previousNameFrom),
    note: blankToNull(v.note),
  };
}

export function toCorrectNameRequest(v: TeamNameFormValues): CorrectTeamNameRequest {
  return {
    teamCode: v.teamCode.trim(),
    name: v.name.trim(),
    nameEng: blankToNull(v.nameEng),
    imageUrl: blankToNull(v.imageUrl),
    darkImageUrl: blankToNull(v.darkImageUrl),
    nameSince: blankToNull(v.nameSince),
  };
}

// --- 지나간 이름 ----------------------------------------------------------------

export interface PastNameFormValues {
  teamCode: string;
  name: string;
  nameEng: string;
  imageUrl: string;
  darkImageUrl: string;
  validFrom: string;
  validTo: string;
  note: string;
}

export function pastNameDefaults(h: EsportsTeamName & { note?: string | null }): PastNameFormValues {
  return {
    teamCode: h.teamCode,
    name: h.name,
    nameEng: h.nameEng ?? "",
    imageUrl: h.imageUrl ?? "",
    darkImageUrl: h.darkImageUrl ?? "",
    validFrom: h.validFrom,
    validTo: h.validTo,
    note: h.note ?? "",
  };
}

export function createPastNameSchema(t: AdminValidationT) {
  return z
    .object({
      teamCode: teamCodeSchema(t),
      name: z.string().trim().min(1, t("required")),
      nameEng: z.string(),
      imageUrl: z.string(),
      darkImageUrl: z.string(),
      validFrom: z.string().min(1, t("required")),
      validTo: z.string().min(1, t("required")),
      note: z.string(),
    })
    .refine((v) => isOnOrAfter(v.validFrom, v.validTo), { message: t("endBeforeStart"), path: ["validTo"] });
}

export function toNameHistoryRequest(v: PastNameFormValues): TeamNameHistoryRequest {
  return {
    teamCode: v.teamCode.trim(),
    name: v.name.trim(),
    nameEng: blankToNull(v.nameEng),
    imageUrl: blankToNull(v.imageUrl),
    darkImageUrl: blankToNull(v.darkImageUrl),
    validFrom: v.validFrom,
    validTo: v.validTo,
    note: blankToNull(v.note),
  };
}

// --- 해체 ---------------------------------------------------------------------

export interface DisbandFormValues {
  disbandedAt: string;
}

export function createDisbandSchema(t: AdminValidationT) {
  return z.object({ disbandedAt: z.string().min(1, t("required")) });
}
