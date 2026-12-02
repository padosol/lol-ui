"use client";

import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import { Link } from "@/shared/i18n/navigation";
import {
  PersonPhoto,
  TeamLogo,
  esportsPersonHref,
  esportsTeamHref,
  formatDotDate,
  formatDotYearMonth,
  stoveFilterOf,
  type EsportsPosition,
  type EsportsRole,
  type EsportsTeam,
  type StoveRow,
} from "@/entities/esports";

interface StoveRowListProps {
  rows: StoveRow[];
  teamsById: Map<string, EsportsTeam>;
}

type BadgeKind = "TRANSFER" | "RENEWAL" | "CALL_UP" | "FREE_AGENT" | "RETIRE";

const BADGE_CLASS: Record<BadgeKind, string> = {
  TRANSFER: "bg-primary/15 text-primary",
  RENEWAL: "bg-success/15 text-success",
  CALL_UP: "bg-warning/15 text-warning",
  FREE_AGENT: "bg-surface-8 text-on-surface-medium",
  RETIRE: "bg-error/15 text-error",
};

/** 스토브리그 목록 — 날짜 · 인물 · 유형 · 이전 팀 → 새 팀 · 계약 기간. 줄마다 인물 상세로 간다. */
export default function StoveRowList({ rows, teamsById }: Readonly<StoveRowListProps>) {
  return (
    <>
      {rows.map((row) => (
        <StoveRowItem key={row.key} row={row} teamsById={teamsById} />
      ))}
    </>
  );
}

type StoveMove = Extract<StoveRow, { kind: "move" }>["move"];

/** 줄의 인물. 은퇴 기록에는 역할·포지션이 없다. */
function personOf(row: StoveRow) {
  if (row.kind === "move") return row.move;
  if (row.kind === "retire") return { ...row.retirement, role: null, position: null };
  return row.agent;
}

function StoveRowItem({ row, teamsById }: Readonly<{ row: StoveRow; teamsById: Map<string, EsportsTeam> }>) {
  const t = useTranslations("esports.stoveLeague");

  const person = personOf(row);

  let badge: { kind: BadgeKind; label: string };
  let teams: ReactNode;
  let detail: string;
  if (row.kind === "move") {
    const { move } = row;
    badge = { kind: stoveFilterOf(move.type), label: t(`type.${move.type}`) };
    teams = <MoveTeams move={move} teamsById={teamsById} />;
    detail = move.lastDay ? t("until", { date: formatDotYearMonth(move.lastDay) }) : t("untilUnknown");
  } else if (row.kind === "retire") {
    badge = { kind: "RETIRE", label: t("type.RETIRE") };
    teams = <TeamChip teamId={row.retirement.lastTeamId} teamsById={teamsById} muted />;
    detail = t("retiredOn", { date: formatDotDate(row.retirement.date) });
  } else {
    badge = { kind: "FREE_AGENT", label: t("type.FREE_AGENT") };
    teams = <TeamChip teamId={row.agent.lastTeamId} teamsById={teamsById} muted />;
    detail = t(row.agent.endReason === "RELEASED" ? "released" : "expired", {
      date: formatDotDate(row.agent.lastDay),
    });
  }

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3">
      <time dateTime={row.date} className="w-[78px] shrink-0 text-xs tabular-nums text-on-surface-medium">
        {formatDotDate(row.date)}
      </time>
      <Link
        href={esportsPersonHref(person.personId)}
        className="flex min-w-[150px] flex-1 items-center gap-2.5 text-on-surface hover:text-primary"
      >
        <PersonPhoto imageUrl={person.imageUrl} name={person.nickName} className="size-9" />
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-sm font-extrabold uppercase">{person.nickName}</span>
          <PersonRoleLabel role={person.role} position={person.position} />
        </span>
      </Link>
      <span
        className={`inline-flex h-5 shrink-0 items-center rounded-full px-2 text-xs font-semibold ${BADGE_CLASS[badge.kind]}`}
      >
        {badge.label}
      </span>
      <span className="flex min-w-[180px] flex-[1.3]">{teams}</span>
      <span className="w-full text-xs text-on-surface-medium sm:w-32 sm:text-right">{detail}</span>
    </li>
  );
}

/** 재계약은 한 팀(역할이 바뀌었으면 함께), 그 밖의 이동은 이전 팀 → 새 팀. */
function MoveTeams({ move, teamsById }: Readonly<{ move: StoveMove; teamsById: Map<string, EsportsTeam> }>) {
  const t = useTranslations("esports.stoveLeague");
  const tRole = useTranslations("domain.esports.role");

  if (move.type === "RENEWAL") {
    const roleChanged = move.fromRole && move.fromRole !== move.role;
    return (
      <span className="inline-flex min-w-0 items-center gap-2">
        <TeamChip teamId={move.toTeamId} teamsById={teamsById} />
        {roleChanged && (
          <span className="whitespace-nowrap text-xs text-on-surface-medium">
            {t("roleChange", { from: tRole(move.fromRole!), to: tRole(move.role) })}
          </span>
        )}
      </span>
    );
  }
  return (
    <span className="inline-flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
      {move.fromTeamId ? (
        <TeamChip teamId={move.fromTeamId} teamsById={teamsById} muted />
      ) : (
        <span className="text-xs text-on-surface-medium">{t("newcomer")}</span>
      )}
      <ArrowRight aria-hidden="true" className="size-3.5 shrink-0 text-on-surface-medium" />
      <TeamChip teamId={move.toTeamId} teamsById={teamsById} />
    </span>
  );
}

function PersonRoleLabel({ role, position }: Readonly<{ role: EsportsRole | null; position: EsportsPosition | null }>) {
  const tRole = useTranslations("domain.esports.role");
  const tPosition = useTranslations("domain.esports.position");
  if (!role) return null;
  return (
    <span className="text-[11px] font-bold tracking-[0.08em] text-on-surface-medium">
      {position ? tPosition(position) : tRole(role)}
    </span>
  );
}

function TeamChip({
  teamId,
  teamsById,
  muted = false,
}: Readonly<{
  teamId: string;
  teamsById: Map<string, EsportsTeam>;
  muted?: boolean;
}>) {
  const team = teamsById.get(teamId);
  return (
    <Link
      href={esportsTeamHref(teamId)}
      className={`inline-flex min-w-0 items-center gap-1.5 text-sm hover:text-primary ${
        muted ? "text-on-surface-medium" : "font-bold text-on-surface"
      }`}
    >
      <TeamLogo team={team} size="sm" />
      <span className="truncate">{team?.name ?? teamId}</span>
    </Link>
  );
}
