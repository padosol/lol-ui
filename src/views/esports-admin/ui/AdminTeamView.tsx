"use client";

import { useMemo } from "react";
import { ChevronLeft, ExternalLink } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  adminEsportsHref,
  dotDate,
  esportsTeamHref,
  indexTeams,
  todayInSeoul,
  useEsportsLeagues,
  useEsportsTeams,
  useTeamDetail,
  type EsportsLeague,
  type EsportsTeam,
  type EsportsTeamDetail,
} from "@/entities/esports";
import {
  DisbandCard,
  PastNamesCard,
  TeamBasicForm,
  TeamNameCard,
  childTeams,
} from "@/features/esports-admin-team";
import { getApiErrorStatus } from "@/shared/api/error";
import { Link } from "@/shared/i18n/navigation";
import { buttonClass } from "@/shared/ui/admin-form";
import { Badge, LoadState, TeamTile } from "./AdminBits";

/** 팀 편집: 기본 정보·현재 이름(개명·정정)·지나간 이름·해체. */
export default function AdminTeamView({ teamId }: Readonly<{ teamId: string }>) {
  const t = useTranslations("esportsAdmin.team");
  const detailQuery = useTeamDetail(teamId);
  const teamsQuery = useEsportsTeams({ includeDisbanded: true });
  const leaguesQuery = useEsportsLeagues();
  const teams = useMemo(() => teamsQuery.data ?? [], [teamsQuery.data]);
  const leagues = leaguesQuery.data ?? [];

  const back = (
    <Link
      href={adminEsportsHref.teams}
      className="mb-3 inline-flex items-center gap-1 text-[13px] text-on-surface-medium hover:text-primary"
    >
      <ChevronLeft aria-hidden="true" className="size-3.5" />
      {t("back")}
    </Link>
  );

  if (getApiErrorStatus(detailQuery.error) === 404) {
    return (
      <div>
        {back}
        <p className="rounded-lg border border-divider bg-surface-1 px-5 py-10 text-center text-sm text-on-surface">
          {t("notFound")}
        </p>
      </div>
    );
  }

  const detail = detailQuery.data;
  return (
    <div>
      {back}
      {/* 상위 팀·리그 선택지가 폼보다 늦게 오면 select 가 첫 선택지("없음")를 보여 준다 → 셋 다 받은 뒤에 그린다. */}
      <LoadState query={detailQuery} empty={false} emptyText="">
        <LoadState query={teamsQuery} empty={false} emptyText="">
          <LoadState query={leaguesQuery} empty={false} emptyText="">
            {detail && (
              <TeamBody key={teamId} detail={detail} teams={teams} leagues={leagues} />
            )}
          </LoadState>
        </LoadState>
      </LoadState>
    </div>
  );
}

function TeamBody({
  detail,
  teams,
  leagues,
}: Readonly<{
  detail: EsportsTeamDetail;
  teams: EsportsTeam[];
  leagues: EsportsLeague[];
}>) {
  const t = useTranslations("esportsAdmin.team");
  const tt = useTranslations("esportsAdmin.teams");
  const tc = useTranslations("esportsAdmin.common");
  const leagueLabel = (id: string) => {
    const l = leagues.find((x) => x.leagueId === id);
    return l ? (l.nameAcronym ?? l.name) : id;
  };
  const { team, pastNames } = detail;
  const today = todayInSeoul();
  const gone = team.disbandedAt !== null && team.disbandedAt <= today;
  const parent = team.parentTeamId ? indexTeams(teams).get(team.parentTeamId) : undefined;
  const children = childTeams(teams, team.teamId);

  const meta = [
    team.teamId,
    team.teamCode,
    team.homeLeagueId ? leagueLabel(team.homeLeagueId) : null,
    team.foundedAt ? t("founded", { date: dotDate(team.foundedAt) ?? "" }) : null,
    parent ? t("parent", { name: parent.name }) : null,
    children.length > 0 ? t("children", { names: children.map((c) => c.name).join(", ") }) : null,
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3.5">
          <TeamTile code={team.teamCode} imageUrl={team.imageUrl} size={48} dim={gone} />
          <div className="min-w-0">
            <h2 className="flex flex-wrap items-center gap-2 text-xl font-bold text-on-surface">
              {team.name}
              {team.disbandedAt ? (
                <Badge tone="muted">{tt("status.disbanded", { date: dotDate(team.disbandedAt) ?? "" })}</Badge>
              ) : (
                <Badge tone="success">{tt("status.active")}</Badge>
              )}
            </h2>
            <p className="mt-0.5 text-[13px] text-on-surface-medium">{meta}</p>
          </div>
        </div>
        <a
          href={esportsTeamHref(team.teamId)}
          target="_blank"
          rel="noreferrer"
          className={buttonClass("secondary", "sm")}
        >
          <ExternalLink aria-hidden="true" className="size-3.5" />
          {tc("publicPage")}
        </a>
      </div>
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="flex min-w-0 flex-col gap-6">
          <TeamBasicForm
            key={`${team.homeLeagueId}-${team.parentTeamId}-${team.foundedAt}`}
            team={team}
            teams={teams}
            leagues={leagues}
          />
          <TeamNameCard team={team} />
        </div>
        <div className="flex min-w-0 flex-col gap-6">
          <PastNamesCard teamId={team.teamId} pastNames={pastNames} />
          <DisbandCard key={team.disbandedAt ?? "active"} team={team} />
        </div>
      </div>
    </>
  );
}
