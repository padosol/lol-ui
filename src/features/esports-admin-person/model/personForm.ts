import { z } from "zod";
import {
  ADMIN_ID_PATTERNS,
  blankToNull,
  type AdminSummonerLink,
  type AdminValidationT,
  type CreatePersonRequest,
  type PersonProfile,
  type UpdatePersonRequest,
} from "@/entities/esports";

export type FormMode = "create" | "edit";

export interface PersonFormValues {
  personId: string;
  nickName: string;
  realName: string;
  realNameEng: string;
  birthDate: string;
  /** ISO alpha-2. 소문자로 넣어도 보낼 때 대문자로 바꾼다 */
  nationality: string;
  imageUrl: string;
}

export function personFormDefaults(p?: PersonProfile): PersonFormValues {
  return {
    personId: p?.personId ?? "",
    nickName: p?.nickName ?? "",
    realName: p?.realName ?? "",
    realNameEng: p?.realNameEng ?? "",
    birthDate: p?.birthDate ?? "",
    nationality: p?.nationality ?? "",
    imageUrl: p?.imageUrl ?? "",
  };
}

const NATIONALITY = /^[A-Za-z]{2}$/;

export function createPersonSchema(t: AdminValidationT, mode: FormMode) {
  return z.object({
    personId: mode === "create" ? z.string().trim().regex(ADMIN_ID_PATTERNS.person, t("idPattern")) : z.string(),
    nickName: z.string().trim().min(1, t("required")),
    realName: z.string(),
    realNameEng: z.string(),
    birthDate: z.string(),
    nationality: z.string().refine((v) => v.trim() === "" || NATIONALITY.test(v.trim()), t("nationality")),
    imageUrl: z.string(),
  });
}

export function toUpdatePersonRequest(v: PersonFormValues): UpdatePersonRequest {
  return {
    nickName: v.nickName.trim(),
    realName: blankToNull(v.realName),
    realNameEng: blankToNull(v.realNameEng),
    birthDate: blankToNull(v.birthDate),
    nationality: blankToNull(v.nationality)?.toUpperCase() ?? null,
    imageUrl: blankToNull(v.imageUrl),
  };
}

export function toCreatePersonRequest(v: PersonFormValues): CreatePersonRequest {
  return { personId: v.personId.trim(), ...toUpdatePersonRequest(v) };
}

/**
 * Riot ID 입력("이름#태그") → lol-repository by-riot-id 경로 조각("이름-태그").
 * 태그 없이 넣으면 서버가 404 라 미리 막는다.
 */
export function riotIdPath(input: string): string | null {
  const value = input.trim();
  const at = value.indexOf("#");
  if (at <= 0) return null;
  const name = value.slice(0, at).trim();
  const tag = value.slice(at + 1).trim();
  return name && tag ? `${name}-${tag}` : null;
}

const NO_DIVISION = new Set(["MASTER", "GRANDMASTER", "CHALLENGER"]);

/** "다이아몬드 I · 64 LP". 마스터 이상은 랭크(디비전)를 빼고, 티어가 없으면 null. */
export function tierText(
  p: { tier: string | null; rank: string | null; point: number | null },
  tierName: (tier: string) => string
): string | null {
  if (!p.tier) return null;
  const division = p.rank && !NO_DIVISION.has(p.tier.toUpperCase()) ? ` ${p.rank}` : "";
  const lp = p.point == null ? "" : ` · ${p.point.toLocaleString("en-US")} LP`;
  return `${tierName(p.tier)}${division}${lp}`;
}

/** 대표 먼저, 그다음 공개, 그다음 puuid 순. */
export function sortSummonerLinks(links: readonly AdminSummonerLink[]): AdminSummonerLink[] {
  return [...links].sort(
    (a, b) =>
      Number(b.main) - Number(a.main) || Number(b.visible) - Number(a.visible) || a.puuid.localeCompare(b.puuid)
  );
}
