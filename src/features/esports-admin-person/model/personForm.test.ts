import { describe, expect, it } from "vitest";
import type { AdminSummonerLink, PersonProfile } from "@/entities/esports";
import {
  createPersonSchema,
  mainSwitchSteps,
  personFormDefaults,
  riotIdPath,
  sortSummonerLinks,
  tierText,
  toCreatePersonRequest,
  toUpdatePersonRequest,
} from "./personForm";

const t = (key: string) => key;

const arcturus: PersonProfile = {
  personId: "arcturus",
  nickName: "Arcturus",
  realName: "Kim",
  realNameEng: null,
  birthDate: "2003-04-12",
  nationality: "KR",
  imageUrl: null,
  status: null,
  summoners: [],
};

describe("인물 폼", () => {
  it("프로필로 채우면 null 은 빈 칸", () => {
    expect(personFormDefaults(arcturus)).toEqual({
      personId: "arcturus",
      nickName: "Arcturus",
      realName: "Kim",
      realNameEng: "",
      birthDate: "2003-04-12",
      nationality: "KR",
      imageUrl: "",
    });
  });

  it("수정 요청은 모든 키, 국적은 대문자", () => {
    expect(toUpdatePersonRequest({ ...personFormDefaults(arcturus), nationality: " vn ", realName: "" })).toEqual({
      nickName: "Arcturus",
      realName: null,
      realNameEng: null,
      birthDate: "2003-04-12",
      nationality: "VN",
      imageUrl: null,
    });
  });

  it("등록 요청에는 personId 가 붙는다", () => {
    expect(toCreatePersonRequest({ ...personFormDefaults(), personId: " kite ", nickName: "Kite" })).toMatchObject({
      personId: "kite",
      nickName: "Kite",
      nationality: null,
    });
  });

  it("등록 때만 ID 패턴을 보고, 활동명은 필수", () => {
    const v = { ...personFormDefaults(), personId: "Kite", nickName: "Kite" };
    expect(createPersonSchema(t, "create").safeParse(v).success).toBe(false);
    expect(createPersonSchema(t, "edit").safeParse(v).success).toBe(true);
    expect(createPersonSchema(t, "edit").safeParse({ ...v, nickName: " " }).success).toBe(false);
  });

  it("국적은 비우거나 영문 두 글자", () => {
    const schema = createPersonSchema(t, "edit");
    const v = personFormDefaults(arcturus);
    expect(schema.safeParse({ ...v, nationality: "" }).success).toBe(true);
    expect(schema.safeParse({ ...v, nationality: "kr" }).success).toBe(true);
    expect(schema.safeParse({ ...v, nationality: "KOR" }).success).toBe(false);
  });
});

describe("riotIdPath", () => {
  it("이름#태그 → 이름-태그", () => {
    expect(riotIdPath(" Hide on bush#KR1 ")).toBe("Hide on bush-KR1");
  });

  it("태그가 없거나 비면 null", () => {
    expect(riotIdPath("Hide on bush")).toBeNull();
    expect(riotIdPath("Hide on bush#")).toBeNull();
    expect(riotIdPath("#KR1")).toBeNull();
  });

  it("태그 안의 # 는 첫 번째에서만 나눈다", () => {
    expect(riotIdPath("a#b#c")).toBe("a-b#c");
  });
});

describe("tierText", () => {
  const name = (tier: string) => tier.toLowerCase();

  it("랭크·포인트를 붙인다", () => {
    expect(tierText({ tier: "DIAMOND", rank: "I", point: 64 }, name)).toBe("diamond I · 64 LP");
  });

  it("마스터 이상은 랭크를 빼고, 포인트는 천 단위 구분", () => {
    expect(tierText({ tier: "CHALLENGER", rank: "I", point: 1243 }, name)).toBe("challenger · 1,243 LP");
  });

  it("티어가 없으면 null", () => {
    expect(tierText({ tier: null, rank: null, point: null }, name)).toBeNull();
  });
});

describe("sortSummonerLinks", () => {
  const link = (puuid: string, main = false, visible = true): AdminSummonerLink => ({
    puuid,
    personId: "p",
    main,
    visible,
    note: null,
  });

  it("대표 먼저, 그다음 공개, 그다음 puuid 순", () => {
    const sorted = sortSummonerLinks([link("c", false, false), link("b"), link("a", true), link("d")]);
    expect(sorted.map((l) => l.puuid)).toEqual(["a", "b", "d", "c"]);
  });
});

describe("mainSwitchSteps", () => {
  const link = (puuid: string, main = false, visible = true, note: string | null = null): AdminSummonerLink => ({
    puuid,
    personId: "p",
    main,
    visible,
    note,
  });
  const current = [link("a", true, true, "main"), link("b")];

  it("새 계정을 대표로 연결: 먼저 대표 아님으로 연결(409 가 아무것도 바꾸기 전에 난다) → 기존 대표 해제 → 대표 지정", () => {
    expect(mainSwitchSteps(current, { puuid: "n", main: true, visible: false, note: "x" }, true)).toEqual([
      { puuid: "n", main: false, visible: false, note: "x" },
      { puuid: "a", main: false, visible: true, note: "main" },
      { puuid: "n", main: true, visible: false, note: "x" },
    ]);
  });

  it("새 계정을 대표 아님으로 연결하면 한 번", () => {
    expect(mainSwitchSteps(current, { puuid: "n", main: false, visible: true, note: null }, true)).toEqual([
      { puuid: "n", main: false, visible: true, note: null },
    ]);
  });

  it("연결된 계정을 대표로: 기존 대표 해제 → 대표 지정", () => {
    expect(mainSwitchSteps(current, { puuid: "b", main: true, visible: true, note: null }, false)).toEqual([
      { puuid: "a", main: false, visible: true, note: "main" },
      { puuid: "b", main: true, visible: true, note: null },
    ]);
  });
});
