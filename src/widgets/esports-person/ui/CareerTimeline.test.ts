import { createElement as h, type ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { NextIntlClientProvider } from "next-intl";
import { describe, expect, it, vi } from "vitest";
import ko from "@/shared/i18n/messages/ko.json";
import { isFixedTrack, wideGridTracks } from "@/shared/lib/fixedGrid.test-util";
import type { CareerEvent, Contract, EsportsTeam, PersonCareer, Tenure } from "@/entities/esports";
import CareerTimeline from "./CareerTimeline";

vi.mock("@/shared/i18n/navigation", () => ({
  Link: ({ href, children, ...rest }: { href: string; children: ReactNode }) => h("a", { href, ...rest }, children),
}));

const tenure: Tenure = {
  personId: "p",
  nickName: "p",
  organizationId: "t1",
  asPlayer: true,
  startDate: "2020-11-20",
  lastDay: null,
  endReason: null,
  contractCount: 3,
  renewalCount: 1,
  loan: false,
  roles: ["PLAYER"],
  teamIds: ["t1"],
};

function contract(contractId: number, startDate: string, endDate: string, extra: Partial<Contract>): Contract {
  return {
    contractId,
    teamId: "t1",
    teamCode: "T1",
    role: "PLAYER",
    position: "TOP",
    contractType: "SIGN",
    startDate,
    endDate,
    actualEndDate: null,
    lastDay: endDate,
    status: "ENDED",
    endReason: "RENEWED",
    note: null,
    ...extra,
  };
}

const hiatus: CareerEvent = {
  eventId: 9,
  eventType: "HIATUS",
  eventDate: "2023-03-01",
  teamId: "t1",
  reason: "MILITARY",
  note: null,
  sourceUrl: null,
};

const career: PersonCareer = {
  personId: "p",
  tenures: [tenure],
  contracts: [
    contract(1, "2020-11-20", "2022-11-19", { endReason: "MOVED", contractType: "SIGN" }),
    contract(2, "2022-11-20", "2026-11-19", { contractType: "MOVE", endReason: "RECALLED" }),
    contract(3, "2026-11-20", "2029-11-19", { contractType: "RENEWAL", status: "ACTIVE", endReason: null }),
  ],
  events: [hiatus],
};

function render() {
  const html = renderToStaticMarkup(
    h(NextIntlClientProvider, {
      locale: "ko",
      messages: ko,
      children: h(CareerTimeline, {
        career,
        teamsById: new Map<string, EsportsTeam>(),
        today: "2026-12-02",
      }),
    })
  );
  return new DOMParser().parseFromString(html, "text/html");
}

describe("CareerTimeline 칸 너비", () => {
  it("계약·사건 줄이 같은 고정 칸 격자 — 상태 문구 길이가 달라도 내용 칸 너비가 같다", () => {
    const items = [...render().querySelectorAll("ol > li")];
    const tracks = items.map((li) => wideGridTracks(li.className));

    expect(items).toHaveLength(4);
    expect(tracks[0].length).toBeGreaterThan(0);
    expect(tracks[0].every(isFixedTrack)).toBe(true);
    expect(new Set(tracks.map((t) => t.join("_"))).size).toBe(1);
  });
});
