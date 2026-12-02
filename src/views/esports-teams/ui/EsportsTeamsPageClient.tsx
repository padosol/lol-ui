"use client";

import { useTranslations } from "next-intl";
import { Footer, Header, Navigation } from "@/widgets/layout";
import { EsportsSectionTabs, LeagueTabs, TeamRosterCard } from "@/widgets/esports-teams";
import { leagueLabel, type EsportsLeague, type EsportsTeam, type TeamRoster } from "@/entities/esports";

interface EsportsTeamsPageClientProps {
  leagues: EsportsLeague[];
  leagueId: string | null;
  teams: EsportsTeam[];
  /** 팀 ID → 로스터(못 불러왔으면 null) */
  rosters: Record<string, TeamRoster | null>;
}

/** e-sports 첫 화면 — 리그의 팀마다 감독·코치진과 주전 다섯 명을 보여준다. */
export default function EsportsTeamsPageClient({
  leagues,
  leagueId,
  teams,
  rosters,
}: Readonly<EsportsTeamsPageClientProps>) {
  const t = useTranslations("esports.list");
  const league = leagues.find((item) => item.leagueId === leagueId) ?? null;
  const loaded = teams.flatMap((team) => rosters[team.teamId] ?? []);
  const players = loaded.reduce((sum, roster) => sum + roster.players.length, 0);
  const staff = loaded.reduce((sum, roster) => sum + roster.staff.length, 0);

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <Header />
      <Navigation />
      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-5 px-4 py-8 sm:px-6">
        <EsportsSectionTabs active="teams" />
        <header className="border-b-4 border-primary pb-4">
          {/* 화면에는 큰 제목을 두지 않는다 — 리그는 탭이 보여 주고, 제목은 낭독기에만 */}
          <h1 className="sr-only">
            {league ? t("title", { league: leagueLabel(league) }) : t("eyebrow")}
          </h1>
          <div className="flex flex-wrap items-center justify-between gap-4">
            {teams.length > 0 && (
              <span className="text-xs text-on-surface-medium">
                {t("summary", { teams: teams.length, players, staff })}
              </span>
            )}
            <LeagueTabs leagues={leagues} activeLeagueId={leagueId} />
          </div>
        </header>

        {teams.length === 0 ? (
          <p className="rounded-xl border border-divider bg-surface-1 px-4 py-12 text-center text-sm text-on-surface-medium">
            {t("empty")}
          </p>
        ) : (
          <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(210px,100%),1fr))] gap-4">
            {teams.map((team) => (
              <TeamRosterCard key={team.teamId} team={team} roster={rosters[team.teamId] ?? null} />
            ))}
          </ul>
        )}
      </main>
      <Footer />
    </div>
  );
}
