import { createElement as h, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import ko from "@/shared/i18n/messages/ko.json";
import type { EsportsLeague, EsportsTeam, PersonProfile, StoveQuery } from "@/entities/esports";
import EsportsPersonPageClient from "./EsportsPersonPageClient";

vi.mock("@/widgets/layout", () => ({ Header: () => null, Navigation: () => null, Footer: () => null }));
vi.mock("@/shared/i18n/navigation", () => ({
  Link: ({ href, children, ...rest }: { href: string; children: ReactNode }) => h("a", { href, ...rest }, children),
}));

function league(leagueId: string, sortOrder: number): EsportsLeague {
  return {
    leagueId,
    name: leagueId.toUpperCase(),
    nameAcronym: leagueId.toUpperCase(),
    region: "KR",
    international: false,
    imageUrl: null,
    darkImageUrl: null,
    sortOrder,
    active: true,
  };
}

const leagues = [league("lck", 0), league("lck_cl", 1)];

const t1: EsportsTeam = {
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

function profile(teamId: string | null): PersonProfile {
  return {
    personId: "zeus",
    nickName: "Zeus",
    realName: "최우제",
    realNameEng: null,
    birthDate: null,
    nationality: "KR",
    imageUrl: null,
    summoners: [],
    status: teamId
      ? {
          status: "CONTRACTED",
          teamId,
          contractTeamId: teamId,
          role: "PLAYER",
          position: "TOP",
          contractLastDay: "2029-11-19",
          inactive: false,
          inactiveReason: null,
          retiredAsPlayer: false,
          nextTeamId: null,
          nextStartDate: null,
          rightsTeamId: null,
          rightsUntil: null,
        }
      : null,
  };
}

function render(teamId: string | null, from: StoveQuery | null) {
  const html = renderToStaticMarkup(
    h(NextIntlClientProvider, {
      locale: "ko",
      messages: ko,
      children: h(EsportsPersonPageClient, {
        profile: profile(teamId),
        career: { personId: "zeus", tenures: [], contracts: [], events: [] },
        teams: [t1],
        leagues,
        roster: null,
        from,
      }),
    })
  );
  return new DOMParser().parseFromString(html, "text/html");
}

function tab(doc: Document, label: string) {
  const nav = doc.querySelector('nav[aria-label="e스포츠 메뉴"]')!;
  return [...nav.querySelectorAll("a")].find((a) => a.textContent === label)!;
}

describe("EsportsPersonPageClient 탭", () => {
  it("보통은 팀 탭이 켜지고, 팀 탭은 소속 리그의 팀 리스트, 스토브리그 탭은 기본 주소", () => {
    const doc = render("t1", null);

    expect(tab(doc, "팀").getAttribute("aria-current")).toBe("page");
    expect(tab(doc, "팀").getAttribute("href")).toBe("/esports");
    expect(tab(doc, "스토브리그").getAttribute("href")).toBe("/esports/stove-league");
  });

  it("스토브리그에서 왔으면 스토브리그 탭이 켜지고, 그 목록(칸·구단)으로 돌아간다", () => {
    const doc = render("t1", { filter: "TRANSFER", organizationId: "t1" });

    expect(tab(doc, "스토브리그").getAttribute("aria-current")).toBe("page");
    expect(tab(doc, "스토브리그").getAttribute("href")).toBe("/esports/stove-league?type=TRANSFER&team=t1");
    expect(tab(doc, "팀").getAttribute("aria-current")).toBeNull();
  });

  it("소속이 없으면 팀 탭은 e스포츠 첫 화면", () => {
    const doc = render(null, null);

    expect(tab(doc, "팀").getAttribute("href")).toBe("/esports");
  });

  it("돌아가는 길은 탭이 맡는다 — 경로 줄(브레드크럼)은 없다", () => {
    const doc = render("t1", null);

    expect(doc.querySelector('nav[aria-label="현재 위치"]')).toBeNull();
    expect(doc.querySelector("ol")).toBeNull();
  });

  it("팀 리스트·스토브리그·팀 상세와 같은 너비", () => {
    const doc = render("t1", null);

    expect(doc.querySelector("main")!.className).toContain("max-w-[1200px]");
  });
});
