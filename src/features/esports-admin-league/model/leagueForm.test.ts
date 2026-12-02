import { describe, expect, it } from "vitest";
import type { EsportsLeague, EsportsSeason } from "@/entities/esports";
import {
  createLeagueSchema,
  createSeasonSchema,
  leagueFormDefaults,
  seasonFormDefaults,
  toCreateLeagueRequest,
  toCreateSeasonRequest,
  toUpdateLeagueRequest,
  toUpdateSeasonRequest,
} from "./leagueForm";

const t = (key: string) => key;

const lck: EsportsLeague = {
  leagueId: "lck",
  name: "LCK",
  nameAcronym: null,
  region: "KR",
  international: false,
  imageUrl: null,
  darkImageUrl: null,
  sortOrder: 1,
  active: true,
};

describe("리그 폼", () => {
  it("기존 리그로 채우면 null 은 빈 칸, 숫자는 문자열이 된다", () => {
    expect(leagueFormDefaults(lck)).toEqual({
      leagueId: "lck",
      name: "LCK",
      nameAcronym: "",
      region: "KR",
      imageUrl: "",
      darkImageUrl: "",
      sortOrder: "1",
      international: false,
      active: true,
    });
  });

  it("새 리그 기본값은 활성·정렬 0", () => {
    const d = leagueFormDefaults();
    expect(d.active).toBe(true);
    expect(d.sortOrder).toBe("0");
  });

  it("수정 요청은 모든 키를 보내고 빈 칸은 null", () => {
    const req = toUpdateLeagueRequest({ ...leagueFormDefaults(lck), region: " ", sortOrder: " 3 " });
    expect(req).toEqual({
      name: "LCK",
      nameAcronym: null,
      region: null,
      international: false,
      imageUrl: null,
      darkImageUrl: null,
      sortOrder: 3,
      active: true,
    });
  });

  it("등록 요청에는 leagueId 가 붙는다", () => {
    const req = toCreateLeagueRequest({ ...leagueFormDefaults(), leagueId: " msi ", name: "MSI" });
    expect(req.leagueId).toBe("msi");
    expect(req.sortOrder).toBe(0);
  });

  it("등록 때만 ID 패턴을 본다", () => {
    const bad = { ...leagueFormDefaults(), leagueId: "LCK", name: "LCK" };
    expect(createLeagueSchema(t, "create").safeParse(bad).success).toBe(false);
    expect(createLeagueSchema(t, "edit").safeParse(bad).success).toBe(true);
  });

  it("이름이 비거나 정렬이 정수가 아니면 거부", () => {
    const schema = createLeagueSchema(t, "edit");
    expect(schema.safeParse({ ...leagueFormDefaults(lck), name: " " }).success).toBe(false);
    expect(schema.safeParse({ ...leagueFormDefaults(lck), sortOrder: "1.5" }).success).toBe(false);
  });
});

const s2026: EsportsSeason = {
  seasonId: "lck_2026",
  leagueId: "lck",
  name: "2026 LCK",
  nameAcronym: null,
  year: 2026,
  startDate: "2026-01-14",
  endDate: null,
  sortOrder: 1,
};

describe("시즌 폼", () => {
  it("기존 시즌으로 채운다", () => {
    expect(seasonFormDefaults(s2026)).toMatchObject({ seasonId: "lck_2026", year: "2026", endDate: "" });
  });

  it("연도가 비면 null, 날짜 빈 칸은 null", () => {
    const req = toUpdateSeasonRequest({ ...seasonFormDefaults(s2026), year: "" });
    expect(req).toEqual({
      name: "2026 LCK",
      nameAcronym: null,
      year: null,
      startDate: "2026-01-14",
      endDate: null,
      sortOrder: 1,
    });
  });

  it("등록 요청에는 seasonId 가 붙는다", () => {
    expect(toCreateSeasonRequest({ ...seasonFormDefaults(), seasonId: "lck_2027", name: "2027" }).seasonId).toBe(
      "lck_2027"
    );
  });

  it("종료일이 시작일보다 빠르면 거부", () => {
    const schema = createSeasonSchema(t, "edit");
    const v = { ...seasonFormDefaults(s2026), endDate: "2025-12-31" };
    const r = schema.safeParse(v);
    expect(r.success).toBe(false);
    expect(r.error?.issues[0].path).toEqual(["endDate"]);
  });

  it("연도가 정수가 아니면 거부, 비면 통과", () => {
    const schema = createSeasonSchema(t, "edit");
    expect(schema.safeParse({ ...seasonFormDefaults(s2026), year: "2026a" }).success).toBe(false);
    expect(schema.safeParse({ ...seasonFormDefaults(s2026), year: "" }).success).toBe(true);
  });
});
