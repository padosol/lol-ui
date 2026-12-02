import { describe, expect, it } from "vitest";
import type { EsportsTeam, StoveLeague, StoveMove } from "../types";
import { stoveCounts, stoveFilterOf, stoveRows, stoveTeamOptions } from "./stove";

function team(teamId: string, over: Partial<EsportsTeam> = {}): EsportsTeam {
  return {
    teamId,
    teamCode: teamId.toUpperCase(),
    name: teamId,
    nameEng: null,
    imageUrl: null,
    darkImageUrl: null,
    homeLeagueId: "lck",
    parentTeamId: null,
    foundedAt: null,
    disbandedAt: null,
    nameSince: null,
    ...over,
  };
}

function move(personId: string, date: string, type: StoveMove["type"], from: string | null, to: string): StoveMove {
  return {
    personId,
    nickName: personId,
    imageUrl: null,
    role: "PLAYER",
    position: "MID",
    type,
    date,
    fromTeamId: from,
    fromRole: from ? "PLAYER" : null,
    toTeamId: to,
    lastDay: "2027-11-15",
  };
}

const league: StoveLeague = {
  leagueId: "lck",
  from: "2026-09-14",
  to: null,
  moves: [
    move("zeus", "2026-11-25", "TRANSFER", "hle", "t1"),
    move("oner", "2026-11-18", "RENEWAL", null, "t1"),
    move("pollu", "2026-11-18", "TRANSFER", "kt", "ns-c"),
    move("bono", "2026-11-18", "CALL_UP", "ns-c", "ns"),
    move("deft", "2026-11-19", "JOIN", null, "ns"),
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
  retirements: [{ personId: "old", nickName: "Old", imageUrl: null, date: "2026-11-30", lastTeamId: "t1" }],
  teams: [team("t1"), team("hle"), team("kt"), team("ns"), team("gen"), team("ns-c", { homeLeagueId: "lck_cl", parentTeamId: "ns" })],
};

describe("stoveFilterOf", () => {
  it("영입은 이적 칸에, 2군행은 콜업 칸에 함께 둔다", () => {
    expect(stoveFilterOf("JOIN")).toBe("TRANSFER");
    expect(stoveFilterOf("TRANSFER")).toBe("TRANSFER");
    expect(stoveFilterOf("RENEWAL")).toBe("RENEWAL");
    expect(stoveFilterOf("SEND_DOWN")).toBe("CALL_UP");
  });
});

describe("stoveRows", () => {
  it("전체는 이동과 은퇴를 날짜 내림차순으로, FA 는 빼고", () => {
    const rows = stoveRows(league, "ALL", null);

    expect(rows.map((row) => row.key)).toEqual([
      "retire:old",
      "move:zeus:2026-11-25",
      "move:deft:2026-11-19",
      "move:bono:2026-11-18",
      "move:oner:2026-11-18",
      "move:pollu:2026-11-18",
    ]);
  });

  it("칸을 고르면 그 칸만 — FA 칸은 FA 목록", () => {
    expect(stoveRows(league, "TRANSFER", null).map((row) => row.key)).toEqual([
      "move:zeus:2026-11-25",
      "move:deft:2026-11-19",
      "move:pollu:2026-11-18",
    ]);
    expect(stoveRows(league, "FREE_AGENT", null).map((row) => row.key)).toEqual(["fa:duro"]);
  });

  it("팀을 고르면 그 구단(1군·2군)으로 오가거나 떠난 이동만", () => {
    expect(stoveRows(league, "ALL", "ns").map((row) => row.key)).toEqual([
      "move:deft:2026-11-19",
      "move:bono:2026-11-18",
      "move:pollu:2026-11-18",
    ]);
    expect(stoveRows(league, "ALL", "kt").map((row) => row.key)).toEqual(["move:pollu:2026-11-18"]);
  });
});

describe("stoveCounts", () => {
  it("칸마다 개수, 전체는 FA 를 뺀 수", () => {
    expect(stoveCounts(league, null)).toEqual({
      ALL: 6,
      TRANSFER: 3,
      RENEWAL: 1,
      CALL_UP: 1,
      FREE_AGENT: 1,
      RETIRE: 1,
    });
    expect(stoveCounts(league, "gen").FREE_AGENT).toBe(1);
    expect(stoveCounts(league, "gen").ALL).toBe(0);
  });
});

describe("stoveTeamOptions", () => {
  it("리그의 1군 팀만 이름순", () => {
    expect(stoveTeamOptions(league).map((t) => t.teamId)).toEqual(["gen", "hle", "kt", "ns", "t1"]);
  });
});
