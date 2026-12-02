"use client";

import { Fragment, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/shared/i18n/navigation";
import { esportsPersonHref, esportsTeamHref, type RosterEntry } from "@/entities/esports";
import type { OrganizationTeamLink } from "./TeamHero";

interface BenchBarProps {
  /** 주전에 들지 않은 선수 */
  subs: RosterEntry[];
  organizationTeams: OrganizationTeamLink[];
}

/** 벤치 — 후보 선수, 같은 조직 팀(LCK CL 등) 로스터 링크. 감독·코치는 머리글(TeamHero)에 있다. */
export default function BenchBar({ subs, organizationTeams }: Readonly<BenchBarProps>) {
  const t = useTranslations("esports.team");
  const tPosition = useTranslations("domain.esports.position");

  // 한 줄: "후보 A (미드), B (정글) · LCK CL 로스터 보기"
  const extras: { key: string; node: ReactNode }[] = [];
  if (subs.length > 0) {
    extras.push({
      key: "subs",
      node: (
        <span>
          {t("subs")}{" "}
          {subs.map((sub, index) => (
            <Fragment key={sub.personId}>
              {index > 0 && ", "}
              <Link href={esportsPersonHref(sub.personId)} className="text-on-surface hover:text-primary">
                {sub.nickName}
              </Link>
              {sub.position && ` (${tPosition(sub.position)})`}
            </Fragment>
          ))}
        </span>
      ),
    });
  }
  for (const { team, leagueLabel } of organizationTeams) {
    extras.push({
      key: team.teamId,
      node: (
        <Link href={esportsTeamHref(team.teamId)} className="text-primary hover:underline">
          {t("viewOrgRoster", { league: leagueLabel ?? team.name })}
        </Link>
      ),
    });
  }

  if (extras.length === 0) return null;

  return (
    <section
      aria-label={t("benchGroup")}
      className="flex flex-wrap items-center gap-x-10 gap-y-3 rounded-xl border border-divider bg-surface-1 px-5 py-[18px]"
    >
      <span className="text-xs font-bold tracking-[0.16em] text-primary">{t("bench")}</span>
      <span className="text-xs text-on-surface-medium">
        {extras.map(({ key, node }, index) => (
          <Fragment key={key}>
            {index > 0 && " · "}
            {node}
          </Fragment>
        ))}
      </span>
    </section>
  );
}
