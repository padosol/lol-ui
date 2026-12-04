import type {
  EsportsTeam,
  LocalDate,
  StoveFreeAgent,
  StoveLeague,
  StoveMove,
  StoveMoveType,
  StoveRetirement,
} from "../types";

/** 스토브리그 화면의 칸. ALL 은 이동과 은퇴(FA 는 FREE_AGENT 칸에서 따로 본다). */
export const STOVE_FILTERS = ["ALL", "TRANSFER", "RENEWAL", "CALL_UP", "FREE_AGENT", "RETIRE"] as const;
export type StoveFilter = (typeof STOVE_FILTERS)[number];

export type StoveRow =
  | { kind: "move"; key: string; date: LocalDate; move: StoveMove }
  | { kind: "retire"; key: string; date: LocalDate; retirement: StoveRetirement }
  | { kind: "freeAgent"; key: string; date: LocalDate; agent: StoveFreeAgent };

/** 이동 유형 → 칸. 영입(직전 소속 없음)은 이적 칸에, 2군행은 콜업 칸에 함께 둔다. */
export function stoveFilterOf(type: StoveMoveType): Exclude<StoveFilter, "ALL" | "FREE_AGENT" | "RETIRE"> {
  switch (type) {
    case "TRANSFER":
    case "JOIN":
      return "TRANSFER";
    case "RENEWAL":
      return "RENEWAL";
    case "CALL_UP":
    case "SEND_DOWN":
      return "CALL_UP";
  }
}

/** 구단 ID — 2군은 상위 팀으로 묶는다. 목록에 없는 팀이면 그 ID 그대로. */
function organizationOf(teamId: string | null, teamsById: Map<string, EsportsTeam>): string | null {
  if (!teamId) return null;
  return teamsById.get(teamId)?.parentTeamId ?? teamId;
}

function allRows(league: StoveLeague): StoveRow[] {
  return [
    ...league.moves.map((move): StoveRow => ({
      kind: "move",
      key: `move:${move.personId}:${move.date}`,
      date: move.date,
      move,
    })),
    ...league.retirements.map((retirement): StoveRow => ({
      kind: "retire",
      key: `retire:${retirement.personId}`,
      date: retirement.date,
      retirement,
    })),
    ...league.freeAgents.map((agent): StoveRow => ({
      kind: "freeAgent",
      key: `fa:${agent.personId}`,
      date: agent.lastDay,
      agent,
    })),
  ];
}

function filterOfRow(row: StoveRow): StoveFilter {
  if (row.kind === "freeAgent") return "FREE_AGENT";
  if (row.kind === "retire") return "RETIRE";
  return stoveFilterOf(row.move.type);
}

function touchesOrganization(row: StoveRow, organizationId: string, teamsById: Map<string, EsportsTeam>) {
  const teams =
    row.kind === "move"
      ? [row.move.fromTeamId, row.move.toTeamId]
      : [row.kind === "retire" ? row.retirement.lastTeamId : row.agent.lastTeamId];
  return teams.some((teamId) => organizationOf(teamId, teamsById) === organizationId);
}

function rowsFor(league: StoveLeague, organizationId: string | null): StoveRow[] {
  const teamsById = new Map(league.teams.map((team) => [team.teamId, team]));
  const rows = allRows(league);
  return organizationId ? rows.filter((row) => touchesOrganization(row, organizationId, teamsById)) : rows;
}

/**
 * 칸·구단으로 거른 목록, 날짜 내림차순(같은 날은 활동명순).
 * 구단은 1군·2군을 함께 본다 — 고른 구단으로 오거나 떠난 이동이 모두 나온다.
 */
export function stoveRows(league: StoveLeague, filter: StoveFilter, organizationId: string | null): StoveRow[] {
  return rowsFor(league, organizationId)
    .filter((row) => (filter === "ALL" ? row.kind !== "freeAgent" : filterOfRow(row) === filter))
    .sort((a, b) => b.date.localeCompare(a.date) || nickName(a).localeCompare(nickName(b)));
}

function nickName(row: StoveRow): string {
  if (row.kind === "move") return row.move.nickName;
  if (row.kind === "retire") return row.retirement.nickName;
  return row.agent.nickName;
}

/** 칸마다 개수. ALL 은 FA 를 뺀 수다. */
export function stoveCounts(league: StoveLeague, organizationId: string | null): Record<StoveFilter, number> {
  const counts: Record<StoveFilter, number> = {
    ALL: 0,
    TRANSFER: 0,
    RENEWAL: 0,
    CALL_UP: 0,
    FREE_AGENT: 0,
    RETIRE: 0,
  };
  for (const row of rowsFor(league, organizationId)) {
    counts[filterOfRow(row)] += 1;
    if (row.kind !== "freeAgent") counts.ALL += 1;
  }
  return counts;
}

/** 팀 필터 선택지 — 리그의 1군 팀만, 이름순. */
export function stoveTeamOptions(league: StoveLeague): EsportsTeam[] {
  return league.teams
    .filter((team) => team.homeLeagueId === league.leagueId && !team.parentTeamId)
    .sort((a, b) => a.name.localeCompare(b.name));
}
