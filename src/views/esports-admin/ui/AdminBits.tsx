"use client";

import type { ReactNode } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@/shared/ui/admin-form";

const TONE = {
  success: "bg-success/15 text-success",
  warning: "bg-warning/15 text-warning",
  error: "bg-error/15 text-error",
  primary: "bg-primary/15 text-primary",
  secondary: "bg-secondary/15 text-secondary",
  muted: "bg-surface-8 text-on-surface-medium",
} as const;

export type BadgeTone = keyof typeof TONE;

export function Badge({ tone = "muted", children }: Readonly<{ tone?: BadgeTone; children: ReactNode }>) {
  return (
    <span
      className={`inline-flex h-5 items-center whitespace-nowrap rounded-full px-2 text-xs font-semibold ${TONE[tone]}`}
    >
      {children}
    </span>
  );
}

interface QueryLike {
  isPending: boolean;
  isError: boolean;
  refetch: () => unknown;
}

/** 표 자리의 불러오는 중·실패·빈 상태. 셋 다 아니면 children. */
export function LoadState({
  query,
  empty,
  emptyText,
  children,
}: Readonly<{
  query: QueryLike;
  empty: boolean;
  emptyText: ReactNode;
  children: ReactNode;
}>) {
  const tc = useTranslations("esportsAdmin.common");
  if (query.isPending) {
    return <p className="px-5 py-8 text-center text-sm text-on-surface-medium">{tc("loading")}</p>;
  }
  if (query.isError) {
    return (
      <div role="alert" className="flex flex-col items-center gap-2 px-5 py-8 text-center">
        <p className="text-sm text-on-surface">{tc("loadFailed")}</p>
        <Button size="sm" onClick={() => query.refetch()}>
          {tc("retry")}
        </Button>
      </div>
    );
  }
  if (empty) return <p className="px-5 py-8 text-center text-sm text-on-surface-medium">{emptyText}</p>;
  return <>{children}</>;
}

/** 팀 코드 타일(로고가 있으면 로고). */
export function TeamTile({
  code,
  imageUrl,
  size = 28,
  dim,
}: Readonly<{
  code: string;
  imageUrl?: string | null;
  size?: number;
  dim?: boolean;
}>) {
  if (imageUrl) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- 관리자 미리보기, 외부 URL 그대로
      <img src={imageUrl} alt="" width={size} height={size} className="shrink-0 rounded-md object-contain" />
    );
  }
  return (
    <span
      aria-hidden="true"
      style={{ minWidth: size, height: size }}
      className={`inline-flex shrink-0 items-center justify-center rounded-md bg-surface-8 px-[3px] text-[10px] font-bold tracking-wide ${dim ? "text-on-surface-medium" : "text-on-surface"}`}
    >
      {code}
    </span>
  );
}

export function Dash() {
  return <span className="text-on-surface-medium">—</span>;
}
