import { createElement as h, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import ko from "@/shared/i18n/messages/ko.json";
import type { EsportsTeam, RosterEntry } from "@/entities/esports";
import TeamHero from "./TeamHero";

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
  foundedAt: "2012-12-13",
  disbandedAt: null,
  nameSince: null,
};

function staff(personId: string, nickName: string, role: RosterEntry["role"]): RosterEntry {
  return {
    personId,
    nickName,
    imageUrl: null,
    nationality: null,
    role,
    position: null,
    contractType: "SIGN",
    startDate: "2025-01-01",
    lastDay: null,
    onLoan: false,
    loanFromTeamId: null,
    inactive: false,
    inactiveReason: null,
  };
}

function render(headCoaches: RosterEntry[], coaches: RosterEntry[]) {
  const html = renderToStaticMarkup(
    h(NextIntlClientProvider, {
      locale: "ko",
      messages: ko,
      children: h(TeamHero, { team, headCoaches, coaches, organizationTeams: [], disbanded: false }),
    })
  );
  const doc = new DOMParser().parseFromString(html, "text/html");
  return doc;
}

describe("TeamHero", () => {
  it("로고 다음에 감독 → 코치 순서로 인물 링크를 나열한다", () => {
    const doc = render([staff("kkoma", "kkOma", "HEAD_COACH")], [staff("tom", "Tom", "COACH"), staff("mata", "Mata", "COACH")]);

    const list = doc.querySelector('ul[aria-label="감독과 코치진"]');
    expect(list).not.toBeNull();
    const links = [...list!.querySelectorAll("a")];
    expect(links.map((a) => a.getAttribute("href"))).toEqual([
      "/esports/persons/kkoma",
      "/esports/persons/tom",
      "/esports/persons/mata",
    ]);
    expect(links[0].textContent).toBe("감독kkOma");
    expect(doc.querySelector("h1")?.textContent).toBe("T1");
  });

  it("감독·코치가 없으면 목록을 그리지 않는다", () => {
    const doc = render([], []);

    expect(doc.querySelector("ul")).toBeNull();
    expect(doc.body.textContent).toContain("창단 2012");
  });
});
