import { createElement as h, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import ko from "@/shared/i18n/messages/ko.json";
import { isFixedTrack, wideGridTracks } from "@/shared/lib/fixedGrid.test-util";
import type { EsportsTeam, StoveRow } from "@/entities/esports";
import StoveRowList from "./StoveRowList";

vi.mock("@/shared/i18n/navigation", () => ({
  Link: ({ href, children, ...rest }: { href: string; children: ReactNode }) => h("a", { href, ...rest }, children),
}));

const rows: StoveRow[] = [
  {
    kind: "move",
    key: "m1",
    date: "2026-11-25",
    move: {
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
  },
  {
    kind: "move",
    key: "m2",
    date: "2026-11-17",
    move: {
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
  },
  {
    kind: "freeAgent",
    key: "f1",
    date: "2026-11-24",
    agent: {
      personId: "duro",
      nickName: "Duro",
      imageUrl: null,
      role: "PLAYER",
      position: "SPT",
      lastTeamId: "gen",
      lastDay: "2026-11-24",
      endReason: "RELEASED",
    },
  },
];

function render() {
  const html = renderToStaticMarkup(
    h(NextIntlClientProvider, {
      locale: "ko",
      messages: ko,
      children: h("ul", null, h(StoveRowList, { rows, teamsById: new Map<string, EsportsTeam>(), from: {} })),
    })
  );
  return new DOMParser().parseFromString(html, "text/html");
}

describe("StoveRowList 칸 너비", () => {
  it("줄마다 같은 고정 칸 격자 — 배지·이름 길이가 달라도 다음 칸이 밀리지 않는다", () => {
    const items = [...render().querySelectorAll("li")];
    const tracks = items.map((li) => wideGridTracks(li.className));

    expect(items).toHaveLength(3);
    expect(tracks[0].length).toBeGreaterThan(0);
    expect(tracks[0].every(isFixedTrack)).toBe(true);
    expect(new Set(tracks.map((t) => t.join("_"))).size).toBe(1);
  });

  it("칸 수만큼 자식이 있어, 내용이 빠진 줄도 칸이 당겨지지 않는다", () => {
    const items = [...render().querySelectorAll("li")];

    for (const li of items) {
      expect(li.children).toHaveLength(wideGridTracks(li.className).length);
    }
  });
});
