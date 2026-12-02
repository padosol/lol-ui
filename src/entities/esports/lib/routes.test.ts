import { describe, expect, it } from "vitest";
import {
  esportsHomeHref,
  esportsPersonHref,
  esportsTeamHref,
  isFromStove,
  parseStoveQuery,
  stoveLeagueHref,
  stoveQueryString,
} from "./routes";

describe("esportsHomeHref", () => {
  it("리그를 고르지 않으면 e-sports 첫 화면이다", () => {
    expect(esportsHomeHref()).toBe("/esports");
  });

  it("리그를 고르면 league 쿼리로 넘긴다", () => {
    expect(esportsHomeHref("lck_cl")).toBe("/esports?league=lck_cl");
  });

  it("리그 ID 의 특수 문자를 인코딩한다", () => {
    expect(esportsHomeHref("a b&c")).toBe("/esports?league=a%20b%26c");
  });
});

describe("stoveLeagueHref", () => {
  it("리그를 고르지 않으면 쿼리 없이, 고르면 league 쿼리로", () => {
    expect(stoveLeagueHref()).toBe("/esports/stove-league");
    expect(stoveLeagueHref("lck_cl")).toBe("/esports/stove-league?league=lck_cl");
  });
});

describe("팀·인물 경로", () => {
  it("팀 ID 와 인물 ID 를 경로에 인코딩해 넣는다", () => {
    expect(esportsTeamHref("alpha_ca")).toBe("/esports/teams/alpha_ca");
    expect(esportsPersonHref("a/b")).toBe("/esports/persons/a%2Fb");
  });
});

describe("스토브리그 필터 쿼리", () => {
  it("종류·구단을 type·team 쿼리로 붙이고, 전체·모든 팀은 뺀다", () => {
    expect(stoveLeagueHref("lck", { filter: "TRANSFER", organizationId: "t1" })).toBe(
      "/esports/stove-league?league=lck&type=TRANSFER&team=t1",
    );
    expect(stoveLeagueHref(undefined, { filter: "ALL", organizationId: null })).toBe("/esports/stove-league");
    expect(stoveLeagueHref(undefined, { filter: "RETIRE" })).toBe("/esports/stove-league?type=RETIRE");
  });

  it("모르는 종류·배열·빈 값은 버리고, 기본 리그는 뺀다", () => {
    expect(parseStoveQuery({ type: "FOO", team: ["a", "b"], league: "lck" }, "lck")).toEqual({});
    expect(parseStoveQuery({ type: "ALL", team: "" }, "lck")).toEqual({});
    expect(parseStoveQuery({ type: "RETIRE", team: "ns", league: "lck_cl" }, "lck")).toEqual({
      leagueId: "lck_cl",
      filter: "RETIRE",
      organizationId: "ns",
    });
  });

  it("쿼리 문자열은 ? 없이 league·type·team 순서", () => {
    expect(stoveQueryString({})).toBe("");
    expect(stoveQueryString({ leagueId: "lck_cl", filter: "CALL_UP", organizationId: "a b" })).toBe(
      "league=lck_cl&type=CALL_UP&team=a%20b",
    );
  });
});

describe("스토브리그에서 온 인물 링크", () => {
  it("from=stove 와 스토브리그 쿼리를 붙인다", () => {
    expect(esportsPersonHref("zeus", { filter: "TRANSFER" })).toBe("/esports/persons/zeus?from=stove&type=TRANSFER");
    expect(esportsPersonHref("zeus", {})).toBe("/esports/persons/zeus?from=stove");
    expect(esportsPersonHref("zeus")).toBe("/esports/persons/zeus");
  });

  it("from=stove 인지 읽는다", () => {
    expect(isFromStove({ from: "stove" })).toBe(true);
    expect(isFromStove({ from: ["stove"] })).toBe(false);
    expect(isFromStove({})).toBe(false);
  });
});
