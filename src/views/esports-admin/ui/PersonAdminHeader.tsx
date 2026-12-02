"use client";

import type { ReactNode } from "react";
import { ChevronLeft, ExternalLink } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import {
  adminEsportsHref,
  dotDate,
  esportsPersonHref,
  type EsportsTeam,
  type PersonProfile,
  type PersonStatus,
} from "@/entities/esports";
import { Link } from "@/shared/i18n/navigation";
import { buttonClass } from "@/shared/ui/admin-form";
import { Badge, type BadgeTone } from "./AdminBits";

export const STATUS_TONE: Record<PersonStatus, BadgeTone> = {
  CONTRACTED: "success",
  ON_LOAN: "secondary",
  FREE_AGENT: "warning",
  RETIRED: "muted",
};

/** ISO alpha-2 → 표시 언어의 나라 이름. 모르는 코드는 코드 그대로. */
export function countryName(code: string | null, locale: string): string | null {
  if (!code) return null;
  try {
    return new Intl.DisplayNames([locale], { type: "region" }).of(code) ?? code;
  } catch {
    return code;
  }
}

export function PersonAvatar({ name, imageUrl, size = 28 }: Readonly<{ name: string; imageUrl: string | null; size?: number }>) {
  if (imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- 관리자 미리보기, 외부 URL 그대로
      <img src={imageUrl} alt="" width={size} height={size} className="shrink-0 rounded-full object-cover" />
    );
  }
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className={`inline-flex shrink-0 items-center justify-center rounded-full bg-surface-8 font-bold text-on-surface-medium ${size >= 40 ? "text-xl" : "text-xs"}`}
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  );
}

/** 인물 관리 화면 머리: 돌아가기·사진·활동명·상태·한 줄 요약·공개 페이지 링크(+ 탭). */
export function PersonAdminHeader({
  profile,
  teamsById,
  tabs,
}: Readonly<{
  profile: PersonProfile;
  teamsById: Map<string, EsportsTeam>;
  tabs?: ReactNode;
}>) {
  const t = useTranslations("esportsAdmin.person");
  const tc = useTranslations("esportsAdmin.common");
  const tStatus = useTranslations("domain.esports.personStatus");
  const tRole = useTranslations("domain.esports.role");
  const tPosition = useTranslations("domain.esports.position");
  const locale = useLocale();
  const s = profile.status;
  const team = s?.teamId ? (teamsById.get(s.teamId)?.name ?? s.teamId) : null;
  const meta = [
    profile.personId,
    profile.realName,
    countryName(profile.nationality, locale),
    dotDate(profile.birthDate),
    [team, s?.role ? tRole(s.role) : null, s?.position ? tPosition(s.position) : null].filter(Boolean).join(" "),
  ]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="mb-5">
      <Link
        href={adminEsportsHref.persons}
        className="mb-3 inline-flex items-center gap-1 text-[13px] text-on-surface-medium hover:text-primary"
      >
        <ChevronLeft aria-hidden="true" className="size-3.5" />
        {t("back")}
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3.5">
          <PersonAvatar name={profile.nickName} imageUrl={profile.imageUrl} size={56} />
          <div className="min-w-0">
            <h2 className="flex flex-wrap items-center gap-2 text-xl font-bold text-on-surface">
              {profile.nickName}
              {s ? (
                <Badge tone={STATUS_TONE[s.status]}>{tStatus(s.status)}</Badge>
              ) : (
                <Badge>{t("noHistory")}</Badge>
              )}
            </h2>
            <p className="mt-0.5 text-[13px] text-on-surface-medium">{meta}</p>
          </div>
        </div>
        <a
          href={esportsPersonHref(profile.personId)}
          target="_blank"
          rel="noreferrer"
          className={buttonClass("secondary", "sm")}
        >
          <ExternalLink aria-hidden="true" className="size-3.5" />
          {tc("publicPage")}
        </a>
      </div>
      {tabs}
    </div>
  );
}
