import { act, createElement as h, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ko from "@/shared/i18n/messages/ko.json";
import type { EsportsLeague, EsportsTeam, StoveFilter, StoveLeague } from "@/entities/esports";
import StoveLeaguePageClient from "./StoveLeaguePageClient";

vi.mock("@/widgets/layout", () => ({ Header: () => null, Navigation: () => null, Footer: () => null }));
const replace = vi.fn();
vi.mock("@/shared/i18n/navigation", () => ({
  Link: ({ href, children, ...rest }: { href: string; children: ReactNode }) => h("a", { href, ...rest }, children),
  useRouter: () => ({ replace }),
}));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

function team(teamId: string, name: string, parentTeamId: string | null = null): EsportsTeam {
  return {
    teamId,
    teamCode: teamId.toUpperCase(),
    name,
    nameEng: null,
    imageUrl: null,
    darkImageUrl: null,
    homeLeagueId: parentTeamId ? "lck_cl" : "lck",
    parentTeamId,
    foundedAt: null,
    disbandedAt: null,
    nameSince: null,
  };
}

const leagues: EsportsLeague[] = [
  {
    leagueId: "lck",
    name: "LoL Champions Korea",
    nameAcronym: "LCK",
    region: "KR",
    international: false,
    imageUrl: null,
    darkImageUrl: null,
    sortOrder: 0,
    active: true,
  },
];

const stove: StoveLeague = {
  leagueId: "lck",
  from: "2026-09-14",
  to: null,
  moves: [
    {
      personId: "zeus",
      nickName: "Zeus",
      imageUrl: null,
      role: "PLAYER",
      position: "TOP",
      type: "TRANSFER",
      date: "2026-11-25",
      fromTeamId: "hle",
      fromRole: "PLAYER",
      toTeamId: "t1",
      lastDay: "2029-11-19",
    },
    {
      personId: "mowgli",
      nickName: "Mowgli",
      imageUrl: null,
      role: "HEAD_COACH",
      position: null,
      type: "RENEWAL",
      date: "2026-11-17",
      fromTeamId: "hle",
      fromRole: "COACH",
      toTeamId: "hle",
      lastDay: null,
    },
  ],
  freeAgents: [
    {
      personId: "duro",
      nickName: "Duro",
      imageUrl: null,
      role: "PLAYER",
      position: "SPT",
      lastTeamId: "gen",
      lastDay: "2026-11-24",
      endReason: "RELEASED",
    },
  ],
  retirements: [],
  teams: [team("t1", "T1"), team("hle", "한화생명e스포츠"), team("gen", "젠지")],
};

let container: HTMLDivElement;
let root: Root;

function render(props: { stove: StoveLeague | null; initialFilter?: StoveFilter; initialOrganizationId?: string | null }) {
  act(() => {
    root.render(
      h(NextIntlClientProvider, {
        locale: "ko",
        messages: ko,
        children: h(StoveLeaguePageClient, {
          leagues,
          leagueId: "lck",
          stove: props.stove,
          initialFilter: props.initialFilter ?? "ALL",
          initialOrganizationId: props.initialOrganizationId ?? null,
        }),
      })
    );
  });
}

function items() {
  return [...container.querySelectorAll("ul > li")].map((li) => li.textContent ?? "");
}

function click(label: string) {
  const button = [...container.querySelectorAll("button")].find((b) => b.textContent?.startsWith(label))!;
  act(() => button.click());
}

beforeEach(() => {
  replace.mockClear();
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("StoveLeaguePageClient", () => {
  it("전체는 이동을 최신순으로 — 이적은 이전 팀 → 새 팀, 재계약은 역할 변화와 만료일 미공개", () => {
    render({ stove });

    const rows = items();
    expect(rows).toHaveLength(2);
    expect(rows[0]).toContain("Zeus");
    expect(rows[0]).toContain("한화생명e스포츠");
    expect(rows[0]).toContain("~2029.11");
    expect(rows[1]).toContain("코치 → 감독");
    expect(rows[1]).toContain("만료일 미공개");
    expect(container.textContent).toContain("2026.09.14부터");
  });

  it("FA 칸을 누르면 FA 만 — 해지는 계약 해지로", () => {
    render({ stove });

    click("FA");

    expect(items()).toEqual([expect.stringContaining("2026.11.24 계약 해지")]);
  });

  it("팀을 고르면 그 구단이 관련된 줄만, 칸 개수도 함께 바뀐다", () => {
    render({ stove });
    const select = container.querySelector("select")!;

    act(() => {
      select.value = "t1";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });

    expect(items()).toHaveLength(1);
    expect(items()[0]).toContain("Zeus");
    const renewal = [...container.querySelectorAll("button")].find((b) => b.textContent?.startsWith("재계약"))!;
    expect(renewal.textContent).toBe("재계약0");
  });

  it("칸을 바꾸면 주소의 type 을 바꾸고, 전체로 되돌리면 뺀다 — 스크롤은 그대로", () => {
    render({ stove });

    click("이적");
    expect(replace).toHaveBeenLastCalledWith("/esports/stove-league?type=TRANSFER", { scroll: false });

    click("전체");
    expect(replace).toHaveBeenLastCalledWith("/esports/stove-league", { scroll: false });
  });

  it("팀을 고르면 주소에 team 을 붙인다", () => {
    render({ stove });
    const select = container.querySelector("select")!;

    act(() => {
      select.value = "t1";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });

    expect(replace).toHaveBeenLastCalledWith("/esports/stove-league?team=t1", { scroll: false });
  });

  it("주소에서 받은 칸으로 시작하고, 인물 링크에 from=stove 와 지금 필터를 싣는다", () => {
    render({ stove, initialFilter: "TRANSFER", initialOrganizationId: "t1" });

    expect(items()).toHaveLength(1);
    const zeus = [...container.querySelectorAll("a")].find((a) => a.textContent?.includes("Zeus"))!;
    expect(zeus.getAttribute("href")).toBe("/esports/persons/zeus?from=stove&type=TRANSFER&team=t1");
  });

  it("끝난 시즌이 없으면 안내만, 불러오지 못하면 실패 안내", () => {
    render({ stove: { ...stove, from: null, moves: [], freeAgents: [] } });
    expect(container.textContent).toContain("끝난 시즌이 없어");

    render({ stove: null });
    expect(container.textContent).toContain("스토브리그를 불러오지 못했습니다");
  });
});
