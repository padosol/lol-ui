import { createElement as h, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import ko from "@/shared/i18n/messages/ko.json";
import type { EsportsLeague, EsportsTeam } from "@/entities/esports";
import EsportsTeamPageClient from "./EsportsTeamPageClient";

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

function team(teamId: string, homeLeagueId: string): EsportsTeam {
  return {
    teamId,
    teamCode: teamId.toUpperCase(),
    name: teamId.toUpperCase(),
    nameEng: null,
    imageUrl: null,
    darkImageUrl: null,
    homeLeagueId,
    parentTeamId: null,
    foundedAt: null,
    disbandedAt: null,
    nameSince: null,
  };
}

function render(target: EsportsTeam) {
  const html = renderToStaticMarkup(
    h(NextIntlClientProvider, {
      locale: "ko",
      messages: ko,
      children: h(EsportsTeamPageClient, {
        detail: { team: target, pastNames: [], organizationTeams: [] },
        roster: { teamId: target.teamId, players: [], staff: [], loanedOut: [] },
        members: [],
        leagues: [league("lck", 0), league("lck_cl", 1)],
      }),
    })
  );
  return new DOMParser().parseFromString(html, "text/html");
}

function tab(doc: Document, label: string) {
  const nav = doc.querySelector('nav[aria-label="e스포츠 메뉴"]')!;
  return [...nav.querySelectorAll("a")].find((a) => a.textContent === label)!;
}

describe("EsportsTeamPageClient 탭", () => {
  it("팀 탭이 켜지고, 그 팀 리그의 팀 리스트로 돌아간다", () => {
    const cl = render(team("t1-a", "lck_cl"));
    expect(tab(cl, "팀").getAttribute("aria-current")).toBe("page");
    expect(tab(cl, "팀").getAttribute("href")).toBe("/esports?league=lck_cl");
    expect(tab(cl, "스토브리그").getAttribute("href")).toBe("/esports/stove-league");

    const lck = render(team("t1", "lck"));
    expect(tab(lck, "팀").getAttribute("href")).toBe("/esports");
    expect(lck.querySelector("main")!.className).toContain("max-w-[1200px]");
  });
});
