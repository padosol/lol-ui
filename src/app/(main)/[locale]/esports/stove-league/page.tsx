import type { Metadata } from "next";
import { getTranslations, setRequestLocale } from "next-intl/server";
import {
  getEsportsLeagues,
  getStoveLeague,
  parseStoveQuery,
  pickLeague,
  publicLeagues,
  stoveLeagueHref,
  type StoveLeague,
} from "@/entities/esports";
import { serverApiClient } from "@/shared/api/server-client";
import { localeAlternates } from "@/shared/i18n/alternates";
import { toLocale } from "@/shared/i18n/locale";
import { StoveLeaguePageClient } from "@/views/esports-stove-league";

interface PageProps {
  params: Promise<{ locale: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale: toLocale(locale), namespace: "meta.stoveLeague" });
  return {
    title: t("title"),
    description: t("description"),
    alternates: localeAlternates(locale, stoveLeagueHref()),
  };
}

export default async function StoveLeaguePage({ params, searchParams }: PageProps) {
  const { locale } = await params;
  setRequestLocale(toLocale(locale));
  const query = await searchParams;

  const leagues = publicLeagues(await getEsportsLeagues(serverApiClient));
  // 칸·구단(type·team)은 주소에서 읽는다 — 선수 상세에서 돌아와도 보던 목록 그대로
  const { leagueId: requested, filter, organizationId } = parseStoveQuery(query);
  const league = pickLeague(leagues, requested);

  // 리그가 없으면 끝난 시즌이 없는 빈 스토브리그로 그린다. 조회 실패는 null — 화면이 안내한다.
  const stove: StoveLeague | null = league
    ? await getStoveLeague(league.leagueId, serverApiClient).catch(() => null)
    : { leagueId: "", from: null, to: null, moves: [], freeAgents: [], retirements: [], teams: [] };

  return (
    <StoveLeaguePageClient
      leagues={leagues}
      leagueId={league?.leagueId ?? null}
      stove={stove}
      initialFilter={filter ?? "ALL"}
      initialOrganizationId={organizationId ?? null}
    />
  );
}
