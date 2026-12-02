"use client";

import { useMemo, useState } from "react";
import { Plus, Search } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  adminEsportsHref,
  dotDate,
  indexTeams,
  todayInSeoul,
  useEsportsLeagues,
  useEsportsTeams,
} from "@/entities/esports";
import { NO_LEAGUE, TeamCreateForm, filterTeams } from "@/features/esports-admin-team";
import { Link, useRouter } from "@/shared/i18n/navigation";
import { AdminCard, Button, Checkbox, SelectInput, TABLE, TD, TH, TextInput } from "@/shared/ui/admin-form";
import { Badge, Dash, LoadState, TeamTile } from "./AdminBits";

/** 팀 목록·등록. 관리자 목록 API 가 없어 공개 목록(해체 포함)을 받아 화면에서 거른다. */
export default function AdminTeamsView() {
  const t = useTranslations("esportsAdmin.teams");
  const router = useRouter();
  const teamsQuery = useEsportsTeams({ includeDisbanded: true });
  const leaguesQuery = useEsportsLeagues();
  const leagues = useMemo(() => leaguesQuery.data ?? [], [leaguesQuery.data]);
  const allTeams = useMemo(() => teamsQuery.data ?? [], [teamsQuery.data]);

  const [q, setQ] = useState("");
  const [league, setLeague] = useState("");
  const [includeDisbanded, setIncludeDisbanded] = useState(true);
  const [creating, setCreating] = useState(false);

  const today = todayInSeoul();
  const byId = useMemo(() => indexTeams(allTeams), [allTeams]);
  const leagueLabel = useMemo(
    () => new Map(leagues.map((l) => [l.leagueId, l.nameAcronym ?? l.name])),
    [leagues]
  );
  const rows = filterTeams(allTeams, { q, league }).filter(
    (x) => includeDisbanded || x.disbandedAt === null || x.disbandedAt >= today
  );

  return (
    <div className={`grid items-start gap-6 ${creating ? "lg:grid-cols-[minmax(0,1fr)_380px]" : ""}`}>
      <div className="min-w-0">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <div className="relative w-72 max-w-full">
              <label htmlFor="team-q" className="sr-only">
                {t("search")}
              </label>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-on-surface-medium"
              />
              <TextInput
                id="team-q"
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder={t("searchPlaceholder")}
                className="pl-8"
              />
            </div>
            <div className="w-36">
              <label htmlFor="team-league" className="sr-only">
                {t("fields.homeLeagueId")}
              </label>
              <SelectInput id="team-league" value={league} onChange={(e) => setLeague(e.target.value)}>
                <option value="">{t("leagueAll")}</option>
                {[...leagues]
                  .sort((a, b) => a.sortOrder - b.sortOrder)
                  .map((l) => (
                    <option key={l.leagueId} value={l.leagueId}>
                      {l.nameAcronym ?? l.name}
                    </option>
                  ))}
                <option value={NO_LEAGUE}>{t("leagueNone")}</option>
              </SelectInput>
            </div>
            <Checkbox
              id="team-disbanded"
              label={t("includeDisbanded")}
              checked={includeDisbanded}
              onChange={(e) => setIncludeDisbanded(e.target.checked)}
            />
          </div>
          <Button variant={creating ? "selected" : "secondary"} aria-pressed={creating} onClick={() => setCreating(true)}>
            <Plus aria-hidden="true" className="size-4" />
            {t("add")}
          </Button>
        </div>

        <AdminCard id="teams-title" title={t("listTitle", { count: rows.length })} description={t("description")} flush>
          <LoadState query={teamsQuery} empty={rows.length === 0} emptyText={t("empty")}>
            <div className="overflow-x-auto">
              <table className={`${TABLE} min-w-[960px]`}>
                <caption className="sr-only">{t("title")}</caption>
                <colgroup>
                  <col />
                  <col className="w-[136px]" />
                  <col className="w-[80px]" />
                  <col className="w-[120px]" />
                  <col className="w-[140px]" />
                  <col className="w-[104px]" />
                  <col className="w-[184px]" />
                </colgroup>
                <thead>
                  <tr>
                    <th scope="col" className={TH}>{t("columns.team")}</th>
                    <th scope="col" className={TH}>{t("columns.id")}</th>
                    <th scope="col" className={TH}>{t("columns.code")}</th>
                    <th scope="col" className={TH}>{t("columns.league")}</th>
                    <th scope="col" className={TH}>{t("columns.parent")}</th>
                    <th scope="col" className={TH}>{t("columns.founded")}</th>
                    <th scope="col" className={TH}>{t("columns.status")}</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((team) => {
                    const gone = team.disbandedAt !== null && team.disbandedAt <= today;
                    const parent = team.parentTeamId ? byId.get(team.parentTeamId) : undefined;
                    return (
                      <tr key={team.teamId} className={gone ? "opacity-70" : ""}>
                        <td className={TD}>
                          <span className="flex min-w-0 items-center gap-2.5">
                            <TeamTile code={team.teamCode} imageUrl={team.imageUrl} dim={gone} />
                            <Link
                              href={adminEsportsHref.team(team.teamId)}
                              className="font-semibold text-on-surface hover:text-primary"
                            >
                              {team.name}
                            </Link>
                          </span>
                        </td>
                        <td className={TD}>{team.teamId}</td>
                        <td className={TD}>{team.teamCode}</td>
                        <td className={TD}>
                          {team.homeLeagueId ? (leagueLabel.get(team.homeLeagueId) ?? team.homeLeagueId) : <Dash />}
                        </td>
                        <td className={TD}>{parent?.name ?? team.parentTeamId ?? <Dash />}</td>
                        <td className={`${TD} whitespace-nowrap`}>{dotDate(team.foundedAt) ?? <Dash />}</td>
                        <td className={TD}>
                          {team.disbandedAt ? (
                            <Badge tone="muted">{t("status.disbanded", { date: dotDate(team.disbandedAt) ?? "" })}</Badge>
                          ) : (
                            <Badge tone="success">{t("status.active")}</Badge>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </LoadState>
        </AdminCard>
      </div>

      {creating && (
        <TeamCreateForm
          teams={allTeams}
          leagues={leagues}
          onCancel={() => setCreating(false)}
          onDone={(teamId) => router.push(adminEsportsHref.team(teamId))}
        />
      )}
    </div>
  );
}
