/**
 * e스포츠 화면 경로(로케일 prefix 없이 — `@/shared/i18n/navigation` 의 Link 가 붙인다).
 *
 * 화면을 만드는 이슈보다 링크를 거는 이슈가 먼저 끝날 수 있어 경로를 여기서 먼저 정한다.
 * 예: 배지(MP-194)·로스터(MP-192)가 인물 프로필(MP-193)로 링크한다.
 */

import { STOVE_FILTERS, type StoveFilter } from "./stove";

const enc = encodeURIComponent;

/** 스토브리그 목록의 리그·칸·구단 — 주소 쿼리 league·type·team. 기본값(기본 리그·전체·모든 팀)은 비운다. */
export interface StoveQuery {
  leagueId?: string;
  filter?: StoveFilter;
  organizationId?: string;
}

type SearchParams = Record<string, string | string[] | undefined>;

function single(value: string | string[] | undefined): string | undefined {
  return typeof value === "string" && value !== "" ? value : undefined;
}

/** 주소 쿼리 → 스토브리그 필터. 모르는 칸·배열·빈 값은 버리고, 기본 리그는 비운다. */
export function parseStoveQuery(params: SearchParams, defaultLeagueId?: string): StoveQuery {
  const query: StoveQuery = {};
  const league = single(params.league);
  if (league && league !== defaultLeagueId) query.leagueId = league;
  const type = single(params.type);
  if (type && type !== "ALL" && (STOVE_FILTERS as readonly string[]).includes(type)) query.filter = type as StoveFilter;
  const team = single(params.team);
  if (team) query.organizationId = team;
  return query;
}

/** 스토브리그 필터 → `league=…&type=…&team=…` (? 없이, 비면 ""). */
export function stoveQueryString({ leagueId, filter, organizationId }: StoveQuery): string {
  const parts: string[] = [];
  if (leagueId) parts.push(`league=${enc(leagueId)}`);
  if (filter && filter !== "ALL") parts.push(`type=${enc(filter)}`);
  if (organizationId) parts.push(`team=${enc(organizationId)}`);
  return parts.join("&");
}

/** 인물 상세를 스토브리그에서 열었는가(`from=stove`). */
export function isFromStove(params: SearchParams): boolean {
  return params.from === "stove";
}

/** e-sports 메뉴 첫 화면(리그별 팀 리스트). 리그를 고르지 않으면 기본 리그를 보여준다. */
export function esportsHomeHref(leagueId?: string): string {
  return leagueId ? `/esports?league=${enc(leagueId)}` : "/esports";
}

/** 팀 페이지(현재 로스터·역대 인원·시즌 로스터) — MP-192 */
export function esportsTeamHref(teamId: string): string {
  return `/esports/teams/${enc(teamId)}`;
}

/** 인물 프로필·커리어 — MP-193. 스토브리그 목록에서 열면 from=stove 와 그 목록의 쿼리를 붙인다(돌아가는 탭용). */
export function esportsPersonHref(personId: string, from?: StoveQuery): string {
  const path = `/esports/persons/${enc(personId)}`;
  if (!from) return path;
  const rest = stoveQueryString(from);
  return rest ? `${path}?from=stove&${rest}` : `${path}?from=stove`;
}

/** 스토브리그(이적·재계약·FA) — MP-195. 리그를 고르지 않으면 기본 리그, 칸·구단은 type·team 쿼리 */
export function stoveLeagueHref(
  leagueId?: string,
  query: { filter?: StoveFilter; organizationId?: string | null } = {},
): string {
  const qs = stoveQueryString({ leagueId, filter: query.filter, organizationId: query.organizationId ?? undefined });
  return qs ? `/esports/stove-league?${qs}` : "/esports/stove-league";
}

/** 관리자 화면 — MP-188~191 */
export const adminEsportsHref = {
  root: "/admin/esports",
  /** 리그·시즌 — MP-189 */
  leagues: "/admin/esports/leagues",
  /** 팀 목록 — MP-189 */
  teams: "/admin/esports/teams",
  team: (teamId: string) => `/admin/esports/teams/${enc(teamId)}`,
  /** 인물 검색·등록 — MP-190 */
  persons: "/admin/esports/persons",
  /** 인물 수정·소환사 연결 — MP-190 */
  person: (personId: string) => `/admin/esports/persons/${enc(personId)}`,
  /** 계약 사건 입력·정정 — MP-191 */
  personContracts: (personId: string) => `/admin/esports/persons/${enc(personId)}/contracts`,
  /** 검증 결과 — MP-191 */
  rosterIssues: "/admin/esports/roster-issues",
} as const;
