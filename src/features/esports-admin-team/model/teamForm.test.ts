import { describe, expect, it } from "vitest";
import type { EsportsTeam, EsportsTeamName } from "@/entities/esports";
import {
  NO_LEAGUE,
  childTeams,
  createDisbandSchema,
  createPastNameSchema,
  createTeamCreateSchema,
  createTeamNameSchema,
  filterTeams,
  needsPreviousNameFrom,
  parentTeamCandidates,
  pastNameDefaults,
  teamBasicDefaults,
  teamCreateDefaults,
  teamNameDefaults,
  toCorrectNameRequest,
  toCreateTeamRequest,
  toNameHistoryRequest,
  toRenameRequest,
  toUpdateTeamRequest,
} from "./teamForm";

const t = (key: string) => key;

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

const alpha = team("alpha", { name: "Alpha Esports" });
const alphaCl = team("alpha_cl", { name: "Alpha Esports Academy", parentTeamId: "alpha", homeLeagueId: "lck_cl" });
const bravo = team("bravo", { name: "Bravo Gaming", nameEng: "Bravo" });
const omega = team("omega", { name: "Omega Gaming", disbandedAt: "2024-12-31" });
const orbit = team("orbit", { name: "Orbit Gaming", homeLeagueId: null });
const all = [omega, bravo, alphaCl, alpha, orbit];

describe("팀 등록", () => {
  it("빈 칸은 null, 앞뒤 공백 제거", () => {
    const req = toCreateTeamRequest({
      ...teamCreateDefaults(),
      teamId: " delta ",
      teamCode: " DLT ",
      name: "Delta",
      parentTeamId: "alpha",
    });
    expect(req).toEqual({
      teamId: "delta",
      teamCode: "DLT",
      name: "Delta",
      nameEng: null,
      imageUrl: null,
      darkImageUrl: null,
      homeLeagueId: null,
      parentTeamId: "alpha",
      foundedAt: null,
      nameSince: null,
    });
  });

  it("ID 패턴·팀 코드 20자·이름 필수", () => {
    const schema = createTeamCreateSchema(t);
    const ok = { ...teamCreateDefaults(), teamId: "delta", teamCode: "DLT", name: "Delta" };
    expect(schema.safeParse(ok).success).toBe(true);
    expect(schema.safeParse({ ...ok, teamId: "Delta" }).success).toBe(false);
    expect(schema.safeParse({ ...ok, teamCode: "X".repeat(21) }).success).toBe(false);
    expect(schema.safeParse({ ...ok, teamCode: " " }).success).toBe(false);
    expect(schema.safeParse({ ...ok, name: "" }).success).toBe(false);
  });
});

describe("팀 기본 정보", () => {
  it("리그·상위 팀·창단일만 보내고 빈 칸은 null", () => {
    expect(teamBasicDefaults(alphaCl)).toEqual({ homeLeagueId: "lck_cl", parentTeamId: "alpha", foundedAt: "" });
    expect(toUpdateTeamRequest({ homeLeagueId: "", parentTeamId: "", foundedAt: "2019-11-20" })).toEqual({
      homeLeagueId: null,
      parentTeamId: null,
      foundedAt: "2019-11-20",
    });
  });
});

describe("상위 팀 후보", () => {
  it("상위 팀이 없고 해체되지 않은 다른 팀만, 이름순", () => {
    expect(parentTeamCandidates(all, "orbit").map((x) => x.teamId)).toEqual(["alpha", "bravo"]);
  });

  it("지금 상위 팀은 해체됐어도 후보에 남긴다", () => {
    const child = team("omega_cl", { parentTeamId: "omega" });
    expect(parentTeamCandidates([...all, child], "omega_cl", "omega").map((x) => x.teamId)).toContain("omega");
  });

  it("하위 팀을 찾는다", () => {
    expect(childTeams(all, "alpha").map((x) => x.teamId)).toEqual(["alpha_cl"]);
    expect(childTeams(all, "bravo")).toEqual([]);
  });
});

describe("팀 목록 거르기", () => {
  it("조직끼리 묶고(상위 팀 다음 하위 팀) 해체한 팀은 뒤로", () => {
    expect(filterTeams(all, { q: "", league: "" }).map((x) => x.teamId)).toEqual([
      "alpha",
      "alpha_cl",
      "bravo",
      "orbit",
      "omega",
    ]);
  });

  it("ID·코드·이름·영문 이름에서 대소문자 없이 찾는다", () => {
    expect(filterTeams(all, { q: "ACADEMY", league: "" }).map((x) => x.teamId)).toEqual(["alpha_cl"]);
    expect(filterTeams(all, { q: "bravo", league: "" }).map((x) => x.teamId)).toEqual(["bravo"]);
    expect(filterTeams(all, { q: "OMEGA", league: "" }).map((x) => x.teamId)).toEqual(["omega"]);
  });

  it("리그로 거르고, 리그 없는 팀만 볼 수도 있다", () => {
    expect(filterTeams(all, { q: "", league: "lck_cl" }).map((x) => x.teamId)).toEqual(["alpha_cl"]);
    expect(filterTeams(all, { q: "", league: NO_LEAGUE }).map((x) => x.teamId)).toEqual(["orbit"]);
  });
});

describe("현재 이름 — 개명·정정", () => {
  const nova = team("nova", { teamCode: "NOV", name: "Nova Esports", nameSince: "2023-12-01" });

  it("개명 폼은 지금 값으로 채우고 개명일은 비운다", () => {
    expect(teamNameDefaults(nova)).toMatchObject({ renamedOn: "", teamCode: "NOV", name: "Nova Esports" });
  });

  it("개명은 개명일이 필수, 정정은 아니다", () => {
    const v = teamNameDefaults(nova);
    expect(createTeamNameSchema(t, "rename").safeParse(v).success).toBe(false);
    expect(createTeamNameSchema(t, "rename").safeParse({ ...v, renamedOn: "2026-12-01" }).success).toBe(true);
    expect(createTeamNameSchema(t, "correct").safeParse(v).success).toBe(true);
  });

  it("이전 이름 시작일은 개명일보다 앞서야 한다", () => {
    const v = { ...teamNameDefaults(nova), renamedOn: "2026-12-01", previousNameFrom: "2026-12-01" };
    expect(createTeamNameSchema(t, "rename").safeParse(v).success).toBe(false);
  });

  it("개명 요청", () => {
    const req = toRenameRequest({ ...teamNameDefaults(nova), renamedOn: "2026-12-01", name: "Nova X", note: " " });
    expect(req).toEqual({
      renamedOn: "2026-12-01",
      teamCode: "NOV",
      name: "Nova X",
      nameEng: null,
      imageUrl: null,
      darkImageUrl: null,
      previousNameFrom: null,
      note: null,
    });
  });

  it("정정 요청은 이름 시작일을 포함한 전체 값", () => {
    expect(toCorrectNameRequest(teamNameDefaults(nova))).toEqual({
      teamCode: "NOV",
      name: "Nova Esports",
      nameEng: null,
      imageUrl: null,
      darkImageUrl: null,
      nameSince: "2023-12-01",
    });
  });

  it("이름 시작일·창단일을 모두 모를 때만 이전 이름 시작일을 묻는다", () => {
    expect(needsPreviousNameFrom(nova)).toBe(false);
    expect(needsPreviousNameFrom(team("x", { foundedAt: "2020-01-01" }))).toBe(false);
    expect(needsPreviousNameFrom(team("x"))).toBe(true);
  });
});

describe("지나간 이름", () => {
  const h: EsportsTeamName = {
    historyId: 7,
    teamCode: "NVG",
    name: "Nova Gaming",
    nameEng: null,
    imageUrl: null,
    darkImageUrl: null,
    validFrom: "2021-01-01",
    validTo: "2023-11-30",
  };

  it("기간이 둘 다 있어야 하고 끝이 시작보다 빠르면 안 된다", () => {
    const schema = createPastNameSchema(t);
    expect(schema.safeParse(pastNameDefaults(h)).success).toBe(true);
    expect(schema.safeParse({ ...pastNameDefaults(h), validTo: "" }).success).toBe(false);
    expect(schema.safeParse({ ...pastNameDefaults(h), validTo: "2020-12-31" }).success).toBe(false);
  });

  it("요청은 모든 키를 보낸다", () => {
    expect(toNameHistoryRequest({ ...pastNameDefaults(h), note: "sponsor" })).toEqual({
      teamCode: "NVG",
      name: "Nova Gaming",
      nameEng: null,
      imageUrl: null,
      darkImageUrl: null,
      validFrom: "2021-01-01",
      validTo: "2023-11-30",
      note: "sponsor",
    });
  });
});

describe("해체", () => {
  it("해체일 필수", () => {
    expect(createDisbandSchema(t).safeParse({ disbandedAt: "" }).success).toBe(false);
    expect(createDisbandSchema(t).safeParse({ disbandedAt: "2026-11-30" }).success).toBe(true);
  });
});
