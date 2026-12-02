"use client";

import { useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { Footer, Header, Navigation } from "@/widgets/layout";
import { EsportsSectionTabs, LeagueTabs } from "@/widgets/esports-teams";
import { StoveRowList } from "@/widgets/esports-stove-league";
import {
  STOVE_FILTERS,
  formatDotDate,
  leagueLabel,
  parseStoveQuery,
  stoveCounts,
  stoveLeagueHref,
  stoveQueryString,
  stoveRows,
  stoveTeamOptions,
  type EsportsLeague,
  type StoveFilter,
  type StoveLeague,
  type StoveQuery,
} from "@/entities/esports";

interface StoveLeaguePageClientProps {
  leagues: EsportsLeague[];
  leagueId: string | null;
  /** null = 불러오지 못했다. 리그가 없으면 끝난 시즌이 없는 빈 스토브리그를 넘긴다 */
  stove: StoveLeague | null;
}

/** URLSearchParams → parseStoveQuery 가 읽는 모양(같은 키가 여러 번이면 배열 — 기본값으로 읽힌다) */
function toRecord(params: URLSearchParams): Record<string, string | string[]> {
  const record: Record<string, string | string[]> = {};
  for (const key of new Set(params.keys())) {
    const values = params.getAll(key);
    record[key] = values.length > 1 ? values : values[0];
  }
  return record;
}

/**
 * 스토브리그 — 이적·재계약·콜업·은퇴를 최신순으로, FA 는 따로. 종류와 구단으로 거른다.
 * 필터(type·team)는 주소가 기준이다: 바꿀 때는 history.replaceState 로 주소만 고치고(서버를 다시 부르지 않는다),
 * 탭·뒤로 가기처럼 쿼리만 바뀌는 이동에서는 화면 필터를 주소에 다시 맞춘다.
 */
export default function StoveLeaguePageClient({ leagues, leagueId, stove }: StoveLeaguePageClientProps) {
  const t = useTranslations("esports.stoveLeague");
  const searchParams = useSearchParams();
  const queryKey = searchParams.toString();
  const fromUrl = parseStoveQuery(toRecord(searchParams));

  const [syncedKey, setSyncedKey] = useState(queryKey);
  const [filter, setFilter] = useState<StoveFilter>(fromUrl.filter ?? "ALL");
  const [requestedOrganizationId, setOrganizationId] = useState<string | null>(fromUrl.organizationId ?? null);
  if (syncedKey !== queryKey) {
    // 쿼리만 바뀌면 Next 는 이 컴포넌트를 다시 마운트하지 않는다 — 렌더 중에 상태를 주소에 맞춘다
    setSyncedKey(queryKey);
    setFilter(fromUrl.filter ?? "ALL");
    setOrganizationId(fromUrl.organizationId ?? null);
  }

  const league = leagues.find((item) => item.leagueId === leagueId) ?? null;
  const label = league ? leagueLabel(league) : "";
  // 첫 리그는 쿼리 없는 주소로 둔다(리그 탭과 같은 규칙)
  const urlLeagueId = leagueId && leagueId !== leagues[0]?.leagueId ? leagueId : undefined;

  const teamsById = useMemo(() => new Map((stove?.teams ?? []).map((team) => [team.teamId, team])), [stove]);
  const teamOptions = useMemo(() => (stove ? stoveTeamOptions(stove) : []), [stove]);
  // 목록에 없는 구단(오래된 링크, 잘못된 주소)은 모든 팀으로 읽는다
  const organizationId =
    requestedOrganizationId && teamOptions.some((team) => team.teamId === requestedOrganizationId)
      ? requestedOrganizationId
      : null;
  const from: StoveQuery = { leagueId: urlLeagueId, filter, organizationId: organizationId ?? undefined };

  const applyFilters = (nextFilter: StoveFilter, nextOrganizationId: string | null) => {
    setFilter(nextFilter);
    setOrganizationId(nextOrganizationId);
    const qs = stoveQueryString({ leagueId: urlLeagueId, filter: nextFilter, organizationId: nextOrganizationId ?? undefined });
    // 경로(로케일 포함)는 그대로, 쿼리만 바꾼다. Next 는 이 호출을 useSearchParams 에 반영한다.
    window.history.replaceState(null, "", `${window.location.pathname}${qs ? `?${qs}` : ""}`);
  };
  const counts = useMemo(() => (stove ? stoveCounts(stove, organizationId) : null), [stove, organizationId]);
  const rows = useMemo(() => (stove ? stoveRows(stove, filter, organizationId) : []), [stove, filter, organizationId]);

  const period = stove?.from
    ? stove.to
      ? t("range", { from: formatDotDate(stove.from), to: formatDotDate(stove.to) })
      : t("since", { from: formatDotDate(stove.from) })
    : null;

  return (
    <div className="flex min-h-screen flex-col bg-surface">
      <Header />
      <Navigation />
      <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-5 px-4 py-8 sm:px-6">
        <EsportsSectionTabs active="stoveLeague" />
        <header className="flex flex-wrap items-center justify-between gap-4">
          <h1 className="sr-only">{t("title", { league: label })}</h1>
          {period && <p className="text-xs text-on-surface-medium">{period}</p>}
          <LeagueTabs leagues={leagues} activeLeagueId={leagueId} hrefFor={stoveLeagueHref} />
        </header>

        {!stove ? (
          <Notice>{t("unavailable")}</Notice>
        ) : !stove.from || !counts ? (
          <Notice>{t("noSeason")}</Notice>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div role="group" aria-label={t("filters")} className="inline-flex flex-wrap gap-1 rounded-lg bg-surface-2 p-1">
                {STOVE_FILTERS.map((key) => {
                  const active = key === filter;
                  return (
                    <button
                      key={key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => applyFilters(key, organizationId)}
                      className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                        active ? "bg-surface-8 text-on-surface" : "text-on-surface-medium hover:text-on-surface"
                      }`}
                    >
                      {t(`filter.${key}`)}
                      <span className="text-xs tabular-nums text-on-surface-medium">{counts[key]}</span>
                    </button>
                  );
                })}
              </div>
              <label className="inline-flex items-center gap-2 text-sm text-on-surface-medium">
                {t("teamFilter")}
                <select
                  value={organizationId ?? ""}
                  onChange={(event) => applyFilters(filter, event.target.value || null)}
                  className="h-9 rounded-md border border-divider bg-surface-1 px-2 text-sm text-on-surface"
                >
                  <option value="">{t("allTeams")}</option>
                  {teamOptions.map((team) => (
                    <option key={team.teamId} value={team.teamId}>
                      {team.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            {rows.length === 0 ? (
              <Notice>{t("empty")}</Notice>
            ) : (
              <ul
                aria-label={t("listLabel", { filter: t(`filter.${filter}`), count: rows.length })}
                className="divide-y divide-divider rounded-xl border border-divider bg-surface-1"
              >
                <StoveRowList rows={rows} teamsById={teamsById} from={from} />
              </ul>
            )}
          </>
        )}
      </main>
      <Footer />
    </div>
  );
}

function Notice({ children }: { children: ReactNode }) {
  return (
    <p className="rounded-xl border border-divider bg-surface-1 px-4 py-12 text-center text-sm text-on-surface-medium">
      {children}
    </p>
  );
}
