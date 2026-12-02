import type { EsportsLeague, EsportsSeason } from "../types";
import { esportsHomeHref } from "./routes";

/** 공개 화면의 리그 선택지 — 운영 중인 지역 리그(LCK, LCK CL …)만, sortOrder 순. 국제 대회는 팀 소속 리그가 아니다. */
export function publicLeagues(leagues: readonly EsportsLeague[]): EsportsLeague[] {
  return leagues
    .filter((league) => league.active && !league.international)
    .sort((a, b) => a.sortOrder - b.sortOrder);
}

/** `?league=` 로 고른 리그. 목록에 없거나 비어 있으면 첫 리그(기본 LCK). */
export function pickLeague(
  leagues: readonly EsportsLeague[],
  leagueId: string | undefined
): EsportsLeague | null {
  return leagues.find((league) => league.leagueId === leagueId) ?? leagues[0] ?? null;
}

/** 리그의 팀 리스트 주소 — 첫 공개 리그(또는 리그 없음)는 쿼리 없이, 그 밖은 `?league=`. 상세 화면의 "팀" 탭이 쓴다. */
export function teamListHref(leagueId: string | null | undefined, leagues: readonly EsportsLeague[]): string {
  if (!leagueId || leagueId === publicLeagues(leagues)[0]?.leagueId) return esportsHomeHref();
  return esportsHomeHref(leagueId);
}

export function leagueLabel(league: Pick<EsportsLeague, "name" | "nameAcronym">): string {
  return league.nameAcronym ?? league.name;
}

/** 머리글의 "2026 시즌". 시즌 목록은 시작일 내림차순으로 온다. */
export function latestSeasonYear(seasons: readonly EsportsSeason[]): number | null {
  return seasons.find((season) => season.year !== null)?.year ?? null;
}
