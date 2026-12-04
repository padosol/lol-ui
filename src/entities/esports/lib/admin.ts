import type { LocalDate } from "../types";

/**
 * 관리자 폼 공용 도우미. 폼은 모든 칸을 문자열로 들고 있다가 요청을 만들 때 바꾼다 —
 * PUT·PATCH 가 전체 덮어쓰기라 빈 칸은 빠뜨리지 말고 null 로 보내야 한다.
 */

/** 관리자 폼 검증 문구 키(messages 의 esportsAdmin.validation.*). */
export type AdminValidationKey =
  | "required"
  | "idPattern"
  | "integer"
  | "endBeforeStart"
  | "tooLong"
  | "nationality"
  | "pairRequired";

export type AdminValidationT = (key: AdminValidationKey) => string;

/** 서버 ID 패턴(등록 후 바꿀 수 없다). */
export const ADMIN_ID_PATTERNS = {
  league: /^[a-z0-9_]{1,50}$/,
  season: /^[a-z0-9_]{1,80}$/,
  team: /^[a-z0-9_]{1,30}$/,
  person: /^[a-z0-9_]{1,30}$/,
} as const;

/** 앞뒤 공백을 지우고, 비면 null. */
export function blankToNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

export function isIntegerText(value: string): boolean {
  return /^-?\d+$/.test(value.trim());
}

/** 비면 null. 정수 문자열인지는 스키마가 먼저 확인한다. */
export function parseIntOrNull(value: string): number | null {
  const trimmed = value.trim();
  return trimmed === "" ? null : Number.parseInt(trimmed, 10);
}

/** end 가 start 보다 빠르지 않은지. 둘 중 하나라도 비면 따지지 않는다(YYYY-MM-DD 는 문자열 비교로 충분하다). */
export function isOnOrAfter(start: string, end: string): boolean {
  if (!start || !end) return true;
  return end >= start;
}

/** 2024-11-19 → 2024.11.19 */
export function dotDate(date: LocalDate | null): string | null {
  return date ? date.replaceAll("-", ".") : null;
}

/** 로고·인물 사진으로 받는 형식. 서버도 매직바이트로 같은 셋만 받는다(SVG·GIF 제외). */
export const ESPORTS_IMAGE_TYPES = ["image/png", "image/jpeg", "image/webp"] as const;

/** 서버 한도(2MB)와 같다. 넘는 파일은 올리기 전에 막는다. */
export const ESPORTS_IMAGE_MAX_BYTES = 2 * 1024 * 1024;

export type EsportsImageProblem = "type" | "size";

export function checkEsportsImageFile(file: { type: string; size: number }): EsportsImageProblem | null {
  if (!(ESPORTS_IMAGE_TYPES as readonly string[]).includes(file.type)) return "type";
  if (file.size > ESPORTS_IMAGE_MAX_BYTES) return "size";
  return null;
}
