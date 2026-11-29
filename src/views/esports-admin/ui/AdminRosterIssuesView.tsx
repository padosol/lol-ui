"use client";

import { useMemo } from "react";
import { ArrowRight, Check, RefreshCw } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { adminEsportsHref, dotDate, indexTeams, useEsportsTeams, useRosterIssues } from "@/entities/esports";
import { groupRosterIssues, issueTarget } from "@/features/esports-admin-contract";
import { Link } from "@/shared/i18n/navigation";
import { AdminCard, Button, TABLE, TD, TH, buttonClass } from "@/shared/ui/admin-form";
import { Badge, Dash, LoadState, TeamTile } from "./AdminBits";

/** 검증 결과(roster-issues). 0건이 정상이다. 인물 문제는 인물 계약 화면으로, 팀 문제는 팀 화면으로 보낸다. */
export default function AdminRosterIssuesView() {
  const t = useTranslations("esportsAdmin.rosterIssues");
  const tProblem = useTranslations("domain.esports.rosterProblem");
  const locale = useLocale();
  const query = useRosterIssues();
  const teamsQuery = useEsportsTeams({ includeDisbanded: true });
  const teamsById = useMemo(() => indexTeams(teamsQuery.data ?? []), [teamsQuery.data]);
  const issues = useMemo(() => query.data ?? [], [query.data]);
  const groups = useMemo(() => groupRosterIssues(issues), [issues]);
  const checkedAt = query.dataUpdatedAt
    ? new Intl.DateTimeFormat(locale, { dateStyle: "medium", timeStyle: "short" }).format(query.dataUpdatedAt)
    : null;

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-base font-bold text-on-surface">
            {issues.length === 0 ? t("zero") : t("summary", { count: issues.length, kinds: groups.length })}
          </p>
          <p className="mt-0.5 text-xs text-on-surface-medium">
            {[issues.length > 0 ? t("description") : null, checkedAt ? t("checkedAt", { time: checkedAt }) : null]
              .filter(Boolean)
              .join(" ")}
          </p>
        </div>
        <Button onClick={() => query.refetch()} disabled={query.isFetching}>
          <RefreshCw aria-hidden="true" className={`size-4 ${query.isFetching ? "animate-spin" : ""}`} />
          {t("recheck")}
        </Button>
      </div>

      <LoadState query={query} empty={false} emptyText="">
        {issues.length === 0 ? (
          <div className="flex flex-col items-center gap-2 rounded-lg border border-divider bg-surface-1 px-4 py-12 text-center">
            <span className="flex rounded-full bg-success/15 p-2.5 text-success">
              <Check aria-hidden="true" className="size-5" />
            </span>
            <p className="text-sm font-semibold text-on-surface">{t("emptyTitle")}</p>
            <p className="text-xs text-on-surface-medium">{t("emptyBody")}</p>
          </div>
        ) : (
          <div className="flex flex-col gap-4">
            {groups.map((group) => (
              <AdminCard
                key={group.problem}
                id={`issue-${group.problem}`}
                title={
                  <span className="flex flex-wrap items-center gap-2">
                    {tProblem(group.problem)}
                    <Badge tone="error">{t("count", { count: group.issues.length })}</Badge>
                  </span>
                }
                flush
              >
                <div className="overflow-x-auto">
                  <table className={`${TABLE} table-fixed`}>
                    <caption className="sr-only">{tProblem(group.problem)}</caption>
                    <colgroup>
                      <col className="w-[30%]" />
                      <col className="w-[14%]" />
                      <col className="w-[24%]" />
                      <col className="w-[16%]" />
                      <col className="w-[16%]" />
                    </colgroup>
                    <thead>
                      <tr>
                        <th scope="col" className={TH}>{t("columns.target")}</th>
                        <th scope="col" className={TH}>{t("columns.contract")}</th>
                        <th scope="col" className={TH}>{t("columns.team")}</th>
                        <th scope="col" className={TH}>{t("columns.date")}</th>
                        <th scope="col" className={TH}><span className="sr-only">{t("go")}</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {group.issues.map((issue, i) => {
                        const target = issueTarget(issue);
                        const team = issue.teamId ? teamsById.get(issue.teamId) : undefined;
                        const href =
                          target?.kind === "person"
                            ? adminEsportsHref.personContracts(target.id)
                            : target
                              ? adminEsportsHref.team(target.id)
                              : null;
                        return (
                          <tr key={`${issue.personId}-${issue.contractId}-${issue.teamId}-${i}`}>
                            <td className={`${TD} truncate`}>
                              {target?.kind === "team" ? (
                                <span className="flex items-center gap-2.5">
                                  <TeamTile code={team?.teamCode ?? target.id} imageUrl={team?.imageUrl} />
                                  <span className="font-semibold">{team?.name ?? target.id}</span>
                                </span>
                              ) : (
                                <span className="font-semibold">{issue.personId ?? <Dash />}</span>
                              )}
                            </td>
                            <td className={TD}>{issue.contractId != null ? `#${issue.contractId}` : <Dash />}</td>
                            <td className={`${TD} truncate`}>
                              {target?.kind === "team" ? <Dash /> : (team?.name ?? issue.teamId ?? <Dash />)}
                            </td>
                            <td className={`${TD} whitespace-nowrap`}>{dotDate(issue.atDate) ?? <Dash />}</td>
                            <td className={`${TD} text-right`}>
                              {href && (
                                <Link href={href} className={buttonClass("text", "sm")}>
                                  {target?.kind === "team" ? t("goTeam") : t("goContracts")}
                                  <ArrowRight aria-hidden="true" className="size-3.5" />
                                </Link>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </AdminCard>
            ))}
          </div>
        )}
      </LoadState>
    </div>
  );
}
