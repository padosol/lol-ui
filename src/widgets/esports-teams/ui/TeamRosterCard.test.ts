import { createElement as h, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import ko from "@/shared/i18n/messages/ko.json";
import type { EsportsPosition, EsportsTeam, RosterEntry, TeamRoster } from "@/entities/esports";
import TeamRosterCard from "./TeamRosterCard";

vi.mock("@/shared/i18n/navigation", () => ({
  Link: ({ href, children, ...rest }: { href: string; children: ReactNode }) => h("a", { href, ...rest }, children),
}));

const team: EsportsTeam = {
  teamId: "t1",
  teamCode: "T1",
  name: "T1",
  nameEng: "T1",
  imageUrl: null,
  darkImageUrl: null,
  homeLeagueId: "lck",
  parentTeamId: null,
  foundedAt: null,
  disbandedAt: null,
  nameSince: null,
};

function entry(personId: string, role: RosterEntry["role"], position: EsportsPosition | null = null): RosterEntry {
  return {
    personId,
    nickName: personId,
    imageUrl: null,
    nationality: null,
    role,
    position,
    contractType: "SIGN",
    startDate: "2025-01-01",
    lastDay: null,
    onLoan: false,
    loanFromTeamId: null,
    inactive: false,
    inactiveReason: null,
  };
}

const players = [
  entry("zeus", "PLAYER", "TOP"),
  entry("oner", "PLAYER", "JGL"),
  entry("faker", "PLAYER", "MID"),
  entry("gumayusi", "PLAYER", "AD"),
  entry("keria", "PLAYER", "SPT"),
];

function roster(staff: RosterEntry[]): TeamRoster {
  return { teamId: "t1", players, staff, loanedOut: [] };
}

function render(value: TeamRoster | null) {
  const html = renderToStaticMarkup(
    h(NextIntlClientProvider, {
      locale: "ko",
      messages: ko,
      children: h("ul", null, h(TeamRosterCard, { team, roster: value })),
    })
  );
  return new DOMParser().parseFromString(html, "text/html");
}

describe("TeamRosterCard 칸 맞춤", () => {
  it.each([
    ["코치진이 있을 때", roster([entry("kkoma", "HEAD_COACH"), entry("tom", "COACH")])],
    ["코치진이 없을 때", roster([])],
    ["로스터를 못 불러왔을 때", null],
  ])("%s도 이름·코치진·주전·하단 네 칸 — 같은 줄 카드끼리 구역 높이를 맞춘다", (_label, value) => {
    const doc = render(value);
    const li = doc.querySelector("li")!;
    const card = li.querySelector("a")!;

    expect(li.className).toContain("grid-rows-subgrid");
    expect(li.className).toContain("row-span-4");
    expect(card.className).toContain("grid-rows-subgrid");
    expect(card.className).toContain("row-span-4");
    expect(card.children).toHaveLength(4);
  });

  it("주전 줄의 포지션 칸은 고정 너비 — 가장 긴 'Support' 가 들어간다", () => {
    const doc = render(roster([]));
    // 카드 안 마지막 목록이 주전 다섯 줄이다(코치진 목록이 있으면 그 앞에 온다)
    const rows = [...doc.querySelectorAll("a > ul:last-of-type > li")];

    expect(rows).toHaveLength(5);
    for (const row of rows) expect(row.className).toContain("grid-cols-[56px_minmax(0,1fr)]");
  });
});
