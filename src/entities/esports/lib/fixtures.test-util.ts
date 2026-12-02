import type { EsportsLeague } from "../types";

/** 테스트용 리그. 이름·약칭은 id 를 대문자로 쓴다. */
export function leagueFixture(leagueId: string, sortOrder: number): EsportsLeague {
  return {
    leagueId,
    name: leagueId.toUpperCase(),
    nameAcronym: leagueId.toUpperCase(),
    region: "KR",
    international: false,
    imageUrl: null,
    darkImageUrl: null,
    sortOrder,
    active: true,
  };
}
