"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/shared/i18n/navigation";
import { esportsHomeHref, stoveLeagueHref } from "@/entities/esports";

export type EsportsSection = "teams" | "stoveLeague";

const SECTIONS: { key: EsportsSection; href: string }[] = [
  { key: "teams", href: esportsHomeHref() },
  { key: "stoveLeague", href: stoveLeagueHref() },
];

/** e스포츠 화면 위 탭 — 팀 리스트 / 스토브리그. */
export default function EsportsSectionTabs({ active }: Readonly<{ active: EsportsSection }>) {
  const t = useTranslations("esports.sections");

  return (
    <nav aria-label={t("label")} className="flex gap-6 border-b border-divider">
      {SECTIONS.map(({ key, href }) => {
        const current = key === active;
        return (
          <Link
            key={key}
            href={href}
            aria-current={current ? "page" : undefined}
            className={`-mb-px border-b-2 px-1 pb-2.5 text-sm font-bold transition-colors ${
              current
                ? "border-primary text-on-surface"
                : "border-transparent text-on-surface-medium hover:text-on-surface"
            }`}
          >
            {t(key)}
          </Link>
        );
      })}
    </nav>
  );
}
