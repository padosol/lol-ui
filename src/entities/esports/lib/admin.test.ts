import { describe, expect, it } from "vitest";
import {
  ADMIN_ID_PATTERNS,
  blankToNull,
  checkEsportsImageFile,
  dotDate,
  ESPORTS_IMAGE_MAX_BYTES,
  isIntegerText,
  isOnOrAfter,
  parseIntOrNull,
} from "./admin";

describe("ADMIN_ID_PATTERNS", () => {
  it("영문 소문자·숫자·밑줄만 받는다", () => {
    expect(ADMIN_ID_PATTERNS.team.test("t1_cl")).toBe(true);
    expect(ADMIN_ID_PATTERNS.team.test("T1")).toBe(false);
    expect(ADMIN_ID_PATTERNS.team.test("t1-cl")).toBe(false);
    expect(ADMIN_ID_PATTERNS.team.test("")).toBe(false);
  });

  it("종류마다 길이 상한이 다르다", () => {
    expect(ADMIN_ID_PATTERNS.team.test("a".repeat(30))).toBe(true);
    expect(ADMIN_ID_PATTERNS.team.test("a".repeat(31))).toBe(false);
    expect(ADMIN_ID_PATTERNS.person.test("a".repeat(31))).toBe(false);
    expect(ADMIN_ID_PATTERNS.league.test("a".repeat(50))).toBe(true);
    expect(ADMIN_ID_PATTERNS.league.test("a".repeat(51))).toBe(false);
    expect(ADMIN_ID_PATTERNS.season.test("a".repeat(80))).toBe(true);
    expect(ADMIN_ID_PATTERNS.season.test("a".repeat(81))).toBe(false);
  });
});

describe("blankToNull", () => {
  it("앞뒤 공백을 지우고 비면 null", () => {
    expect(blankToNull("  LCK ")).toBe("LCK");
    expect(blankToNull("   ")).toBeNull();
    expect(blankToNull("")).toBeNull();
  });
});

describe("isIntegerText / parseIntOrNull", () => {
  it("정수 문자열만 정수로 본다", () => {
    expect(isIntegerText("12")).toBe(true);
    expect(isIntegerText("-3")).toBe(true);
    expect(isIntegerText(" 7 ")).toBe(true);
    expect(isIntegerText("1.5")).toBe(false);
    expect(isIntegerText("a")).toBe(false);
    expect(isIntegerText("")).toBe(false);
  });

  it("비면 null, 아니면 정수", () => {
    expect(parseIntOrNull("")).toBeNull();
    expect(parseIntOrNull(" 2027 ")).toBe(2027);
  });
});

describe("isOnOrAfter", () => {
  it("둘 중 하나라도 비면 따지지 않는다", () => {
    expect(isOnOrAfter("", "2026-01-01")).toBe(true);
    expect(isOnOrAfter("2026-01-01", "")).toBe(true);
  });

  it("끝이 시작보다 빠르면 false, 같은 날은 true", () => {
    expect(isOnOrAfter("2026-01-01", "2025-12-31")).toBe(false);
    expect(isOnOrAfter("2026-01-01", "2026-01-01")).toBe(true);
  });
});

describe("dotDate", () => {
  it("2024-11-19 → 2024.11.19, 없으면 null", () => {
    expect(dotDate("2024-11-19")).toBe("2024.11.19");
    expect(dotDate(null)).toBeNull();
  });
});

describe("checkEsportsImageFile", () => {
  it("PNG·JPEG·WebP 이고 2MB 이하면 문제 없음", () => {
    expect(checkEsportsImageFile({ type: "image/png", size: 10 })).toBeNull();
    expect(checkEsportsImageFile({ type: "image/jpeg", size: ESPORTS_IMAGE_MAX_BYTES })).toBeNull();
    expect(checkEsportsImageFile({ type: "image/webp", size: 1 })).toBeNull();
  });

  it("SVG·GIF 등은 type, 2MB 를 넘으면 size — 서버에 보내기 전에 막는다", () => {
    expect(checkEsportsImageFile({ type: "image/svg+xml", size: 10 })).toBe("type");
    expect(checkEsportsImageFile({ type: "image/gif", size: 10 })).toBe("type");
    expect(checkEsportsImageFile({ type: "image/png", size: ESPORTS_IMAGE_MAX_BYTES + 1 })).toBe("size");
  });
});
