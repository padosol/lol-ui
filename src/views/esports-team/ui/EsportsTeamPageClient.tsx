"use client";

import { useTranslations } from "next-intl";
import { Footer, Header, Navigation } from "@/widgets/layout";
import { BenchBar, StartingFive, TeamHero, type OrganizationTeamLink } from "@/widgets/esports-team";
import { EsportsSectionTabs } from "@/widgets/esports-teams";
import {
  currentTenureStarts,
  isDisbanded,
  leagueLabel,
  splitStaff,
  startingLineup,
  teamListHref,
  todayInSeoul,
  type EsportsLeague,
  type EsportsTeamDetail,
  type TeamMember,
  type TeamRoster,
} from "@/entities/esports";

interface EsportsTeamPageClientProps {
  detail: EsportsTeamDetail;
  roster: TeamRoster;
  /** 합류일 계산용. 못 받았으면 빈 배열(합류일은 지금 계약 시작일로 대신한다). */
  members: TeamMember[];
  leagues: EsportsLeague[];
}

/** 팀 상세 — 주전 다섯 명을 크게 세우고, 감독·코치와 후보는 벤치 한 줄로 둔다(시안 2-F). */
export default function EsportsTeamPageClient({
  detail,
  roster,
  members,
  leagues,
}: EsportsTeamPageClientProps) {
  const t = useTranslations("esports.team");
  const { team, organizationTeams } = detail;
  const today = todayInSeoul();
  const labelOf = (leagueId: string | null) => {
    const league = leagues.find((item) => item.leagueId === leagueId);
    return league ? leagueLabel(league) : null;
  };
  const orgLinks: OrganizationTeamLink[] = organizationTeams.map((other) => ({
    team: other,
    leagueLabel: labelOf(other.homeLeagueId),
  }));
  const joinDates = currentTenureStarts(members, today);
  const lineup = startingLineup(roster.players, joinDates);
  const { headCoaches, coaches } = splitStaff(roster.staff);
  const disbanded = isDisbanded(team, today);

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <Header />
      <Navigation />
      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-5 px-4 py-8 sm:px-6">
        <EsportsSectionTabs active="teams" hrefs={{ teams: teamListHref(team.homeLeagueId, leagues) }} />
        <TeamHero
          team={team}
          headCoaches={headCoaches}
          coaches={coaches}
          organizationTeams={orgLinks}
          disbanded={disbanded}
        />
        {disbanded ? (
          <p className="rounded-xl border border-divider bg-surface-1 px-4 py-12 text-center text-sm text-on-surface-medium">
            {t("disbandedNotice")}
          </p>
        ) : (
          <StartingFive lineup={lineup} joinDates={joinDates} today={today} />
        )}
        <BenchBar subs={lineup.subs} organizationTeams={orgLinks} />
      </main>
      <Footer />
    </div>
  );
}
