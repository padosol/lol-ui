"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/shared/i18n/navigation";
import {
  TeamLogo,
  esportsPersonHref,
  esportsTeamHref,
  formatDotDate,
  type EsportsTeam,
  type RosterEntry,
} from "@/entities/esports";

export interface OrganizationTeamLink {
  team: EsportsTeam;
  leagueLabel: string | null;
}

interface TeamHeroProps {
  team: EsportsTeam;
  /** 감독(먼저)과 코치 — 로고 오른쪽에 나열한다 */
  headCoaches: RosterEntry[];
  coaches: RosterEntry[];
  /** 같은 조직의 다른 팀(LCK ↔ LCK CL) */
  organizationTeams: OrganizationTeamLink[];
  disbanded: boolean;
}

/** 팀 상세 머리 — 로고 오른쪽에 감독 → 코치, 오른쪽 끝에 창단 연도(·해체일)·같은 조직 팀. 팀명은 낭독기용 제목으로만 둔다. */
export default function TeamHero({ team, headCoaches, coaches, organizationTeams, disbanded }: Readonly<TeamHeroProps>) {
  const t = useTranslations("esports.team");
  const tList = useTranslations("esports.list");
  const tRole = useTranslations("domain.esports.role");
  const staff = [...headCoaches, ...coaches];

  return (
    <header className="flex flex-wrap items-center gap-x-6 gap-y-3 border-b-4 border-primary pb-4">
      <h1 className="sr-only">{team.name}</h1>
      <TeamLogo team={team} size="xl" />
      {staff.length > 0 && (
        <ul aria-label={tList("staffGroup")} className="flex flex-wrap items-baseline gap-x-8 gap-y-2">
          {staff.map((person) => (
            <li key={person.personId}>
              <Link
                href={esportsPersonHref(person.personId)}
                className="inline-flex items-baseline gap-2 text-on-surface hover:text-primary"
              >
                <span className="text-[11px] font-bold tracking-[0.12em] text-on-surface-medium">
                  {tRole(person.role)}
                </span>
                <span className="text-lg font-extrabold uppercase leading-6">{person.nickName}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <div className="ml-auto flex flex-col items-end gap-0.5 text-right text-xs text-on-surface-medium">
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
    </header>
  );
}
