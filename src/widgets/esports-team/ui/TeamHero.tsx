"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/shared/i18n/navigation";
import { TeamLogo, esportsTeamHref, formatDotDate, type EsportsTeam } from "@/entities/esports";

export interface OrganizationTeamLink {
  team: EsportsTeam;
  leagueLabel: string | null;
}

interface TeamHeroProps {
  team: EsportsTeam;
  /** 같은 조직의 다른 팀(LCK ↔ LCK CL) */
  organizationTeams: OrganizationTeamLink[];
  disbanded: boolean;
}

/** 팀 상세 머리 — 로고, 창단 연도(·해체일)·같은 조직 팀. 팀명은 낭독기용 제목으로만 둔다. */
export default function TeamHero({ team, organizationTeams, disbanded }: TeamHeroProps) {
  const t = useTranslations("esports.team");

  return (
    <header className="border-b-4 border-primary pb-4">
      <h1 className="sr-only">{team.name}</h1>
      <div className="flex items-center gap-3">
        <TeamLogo team={team} size="xl" />
        <div className="flex flex-col gap-0.5 text-xs text-on-surface-medium">
          {team.foundedAt && <span>{t("founded", { year: team.foundedAt.slice(0, 4) })}</span>}
          {disbanded && team.disbandedAt && (
            <span className="font-semibold text-on-surface">
              {t("disbanded", { date: formatDotDate(team.disbandedAt) })}
            </span>
          )}
          {organizationTeams.map(({ team: other, leagueLabel: otherLeague }) => (
            <Link key={other.teamId} href={esportsTeamHref(other.teamId)} className="hover:text-on-surface">
              {otherLeague ? `${otherLeague} · ${other.name}` : other.name}
            </Link>
          ))}
        </div>
      </div>
    </header>
  );
}
