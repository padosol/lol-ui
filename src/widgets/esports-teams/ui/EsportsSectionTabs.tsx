"use client";

import { useTranslations } from "next-intl";
import { Link } from "@/shared/i18n/navigation";
import { esportsHomeHref, stoveLeagueHref } from "@/entities/esports";

export type EsportsSection = "teams" | "stoveLeague";

const SECTIONS: { key: EsportsSection; href: string }[] = [
  { key: "teams", href: esportsHomeHref() },
  { key: "stoveLeague", href: stoveLeagueHref() },
];

interface EsportsSectionTabsProps {
  active: EsportsSection;
  /** 탭별 주소를 바꾼다 — 상세 화면에서 보던 리그·스토브리그 목록으로 돌아가게 할 때. 없으면 각 구역 첫 화면 */
  hrefs?: Partial<Record<EsportsSection, string>>;
}

/** e스포츠 화면 위 탭 — 팀 리스트 / 스토브리그. 팀 상세·선수 상세에서는 돌아가는 길이기도 하다. */
export default function EsportsSectionTabs({ active, hrefs }: Readonly<EsportsSectionTabsProps>) {
  const t = useTranslations("esports.sections");

  return (
    <nav aria-label={t("label")} className="flex gap-6 border-b border-divider">
      {SECTIONS.map(({ key, href: fallback }) => {
        const href = hrefs?.[key] ?? fallback;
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
