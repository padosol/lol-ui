import { act, createElement as h, type ReactNode } from "react";
import { createRoot, type Root } from "react-dom/client";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ko from "@/shared/i18n/messages/ko.json";
import type { EsportsLeague, EsportsTeam, StoveLeague } from "@/entities/esports";
import StoveLeaguePageClient from "./StoveLeaguePageClient";

vi.mock("@/widgets/layout", () => ({ Header: () => null, Navigation: () => null, Footer: () => null }));
vi.mock("@/shared/i18n/navigation", () => ({
  Link: ({ href, children, ...rest }: { href: string; children: ReactNode }) => h("a", { href, ...rest }, children),
}));
// 주소 쿼리 — Next 는 history.replaceState 를 useSearchParams 에 반영한다. 테스트에서는 이 변수가 그 역할이다.
let currentParams = new URLSearchParams();
vi.mock("next/navigation", () => ({ useSearchParams: () => currentParams }));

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

function render(props: { stove: StoveLeague | null }) {
  act(() => {
    root.render(
      h(NextIntlClientProvider, {
        locale: "ko",
        messages: ko,
        children: h(StoveLeaguePageClient, { leagues, leagueId: "lck", stove: props.stove }),
      })
    );
  });
}

/** 탭·뒤로 가기처럼 쿼리만 바뀌는 이동 — 컴포넌트는 다시 마운트되지 않고 같은 props 로 다시 그려진다 */
function navigate(query: string) {
  currentParams = new URLSearchParams(query);
  render({ stove });
}

let replaceState: ReturnType<typeof vi.spyOn>;

function items() {
  return [...container.querySelectorAll("ul > li")].map((li) => li.textContent ?? "");
}

function click(label: string) {
  const button = [...container.querySelectorAll("button")].find((b) => b.textContent?.startsWith(label))!;
  act(() => button.click());
}

beforeEach(() => {
  window.history.pushState(null, "", "/ko/esports/stove-league");
  currentParams = new URLSearchParams();
  replaceState = vi.spyOn(window.history, "replaceState").mockImplementation((_state, _unused, url) => {
    currentParams = new URLSearchParams(String(url).split("?")[1] ?? "");
  });
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
});

afterEach(() => {
  replaceState.mockRestore();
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
    // 기간 문구(2026.09.14부터)는 두지 않는다
    expect(container.textContent).not.toContain("2026.09.14");
    // e스포츠 화면은 모두 같은 너비
    expect(container.querySelector("main")!.className).toContain("max-w-[1200px]");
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

  it("칸을 바꾸면 서버를 다시 부르지 않고 주소의 type 만 바꾸고, 전체로 되돌리면 뺀다", () => {
    render({ stove });

    click("이적");
    expect(replaceState).toHaveBeenLastCalledWith(null, "", "/ko/esports/stove-league?type=TRANSFER");

    click("전체");
    expect(replaceState).toHaveBeenLastCalledWith(null, "", "/ko/esports/stove-league");
  });

  it("팀을 고르면 주소에 team 을 붙인다", () => {
    render({ stove });
    const select = container.querySelector("select")!;

    act(() => {
      select.value = "t1";
      select.dispatchEvent(new Event("change", { bubbles: true }));
    });

    expect(replaceState).toHaveBeenLastCalledWith(null, "", "/ko/esports/stove-league?team=t1");
  });

  it("주소의 칸·팀으로 시작하고, 인물 링크에 from=stove 와 지금 필터를 싣는다", () => {
    currentParams = new URLSearchParams("type=TRANSFER&team=t1");
    render({ stove });

    expect(items()).toHaveLength(1);
    const zeus = [...container.querySelectorAll("a")].find((a) => a.textContent?.includes("Zeus"))!;
    expect(zeus.getAttribute("href")).toBe("/esports/persons/zeus?from=stove&type=TRANSFER&team=t1");
  });

  it("쿼리만 바뀌는 이동(탭·뒤로 가기)이면 화면 필터도 주소를 따라간다", () => {
    render({ stove });
    click("이적");
    expect(items()).toHaveLength(1);

    navigate("");

    expect(items()).toHaveLength(2);
    const all = [...container.querySelectorAll("button")].find((b) => b.textContent?.startsWith("전체"))!;
    expect(all.getAttribute("aria-pressed")).toBe("true");
  });

  it("목록에 없는 구단(team=)은 모든 팀으로 읽는다", () => {
    currentParams = new URLSearchParams("team=bogus");
    render({ stove });

    expect(items()).toHaveLength(2);
    const zeus = [...container.querySelectorAll("a")].find((a) => a.textContent?.includes("Zeus"))!;
    expect(zeus.getAttribute("href")).toBe("/esports/persons/zeus?from=stove");
  });

  it("끝난 시즌이 없으면 안내만, 불러오지 못하면 실패 안내", () => {
    render({ stove: { ...stove, from: null, moves: [], freeAgents: [] } });
    expect(container.textContent).toContain("끝난 시즌이 없어");

    render({ stove: null });
    expect(container.textContent).toContain("스토브리그를 불러오지 못했습니다");
  });
});
