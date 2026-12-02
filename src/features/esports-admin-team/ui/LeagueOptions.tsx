import type { EsportsLeague, EsportsTeam } from "@/entities/esports";

/** <select> 안의 리그 선택지(정렬 순서대로). */
export function LeagueOptions({ leagues }: Readonly<{ leagues: readonly EsportsLeague[] }>) {
  return (
    <>
      {[...leagues]
        .sort((a, b) => a.sortOrder - b.sortOrder)
        .map((l) => (
          <option key={l.leagueId} value={l.leagueId}>
            {l.nameAcronym ?? l.name}
          </option>
        ))}
    </>
  );
}

export function TeamOptions({ teams }: Readonly<{ teams: readonly EsportsTeam[] }>) {
  return (
    <>
      {teams.map((x) => (
        <option key={x.teamId} value={x.teamId}>
          {x.name}
        </option>
      ))}
    </>
  );
}
