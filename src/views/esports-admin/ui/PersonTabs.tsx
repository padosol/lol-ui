"use client";

import { useTranslations } from "next-intl";
import { adminEsportsHref } from "@/entities/esports";
import { Link } from "@/shared/i18n/navigation";

/** 인물 관리 두 탭: 기본 정보·소환사 계정 / 계약(사건 입력·정정). */
export function PersonTabs({ personId, active }: Readonly<{ personId: string; active: "basic" | "contracts" }>) {
  const t = useTranslations("esportsAdmin.person.tabs");
  const items = [
    { key: "basic", href: adminEsportsHref.person(personId) },
    { key: "contracts", href: adminEsportsHref.personContracts(personId) },
  ] as const;
  return (
    <nav aria-label={t("label")} className="mt-5 flex gap-1">
      {items.map((item) => {
        const on = item.key === active;
        return (
          <Link
            key={item.key}
            href={item.href}
            aria-current={on ? "page" : undefined}
            className={`inline-flex h-8 items-center rounded-md px-3 text-sm ${
              on ? "bg-surface-4 font-semibold text-on-surface" : "font-medium text-on-surface-medium hover:text-primary"
            }`}
          >
            {t(item.key)}
          </Link>
        );
      })}
    </nav>
  );
}
