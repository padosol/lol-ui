import { z } from "zod";
import {
  ADMIN_ID_PATTERNS,
  blankToNull,
  isIntegerText,
  isOnOrAfter,
  parseIntOrNull,
  type AdminValidationT,
  type CreateLeagueRequest,
  type CreateSeasonRequest,
  type EsportsLeague,
  type EsportsSeason,
  type UpdateLeagueRequest,
  type UpdateSeasonRequest,
} from "@/entities/esports";

export type FormMode = "create" | "edit";

// --- 리그 ---------------------------------------------------------------------

export interface LeagueFormValues {
  leagueId: string;
  name: string;
  nameAcronym: string;
  region: string;
  imageUrl: string;
  darkImageUrl: string;
  sortOrder: string;
  international: boolean;
  active: boolean;
}

export function leagueFormDefaults(league?: EsportsLeague): LeagueFormValues {
  return {
    leagueId: league?.leagueId ?? "",
    name: league?.name ?? "",
    nameAcronym: league?.nameAcronym ?? "",
    region: league?.region ?? "",
    imageUrl: league?.imageUrl ?? "",
    darkImageUrl: league?.darkImageUrl ?? "",
    sortOrder: String(league?.sortOrder ?? 0),
    international: league?.international ?? false,
    active: league?.active ?? true,
  };
}

export function createLeagueSchema(t: AdminValidationT, mode: FormMode) {
  return z.object({
    leagueId: mode === "create" ? z.string().trim().regex(ADMIN_ID_PATTERNS.league, t("idPattern")) : z.string(),
    name: z.string().trim().min(1, t("required")),
    nameAcronym: z.string(),
    region: z.string(),
    imageUrl: z.string(),
    darkImageUrl: z.string(),
    sortOrder: z.string().refine(isIntegerText, t("integer")),
    international: z.boolean(),
    active: z.boolean(),
  });
}

export function toUpdateLeagueRequest(v: LeagueFormValues): UpdateLeagueRequest {
  return {
    name: v.name.trim(),
    nameAcronym: blankToNull(v.nameAcronym),
    region: blankToNull(v.region),
    international: v.international,
    imageUrl: blankToNull(v.imageUrl),
    darkImageUrl: blankToNull(v.darkImageUrl),
    sortOrder: parseIntOrNull(v.sortOrder) ?? 0,
    active: v.active,
  };
}

export function toCreateLeagueRequest(v: LeagueFormValues): CreateLeagueRequest {
  return { leagueId: v.leagueId.trim(), ...toUpdateLeagueRequest(v) };
}

// --- 시즌 ---------------------------------------------------------------------

export interface SeasonFormValues {
  seasonId: string;
  name: string;
  nameAcronym: string;
  year: string;
  startDate: string;
  endDate: string;
  sortOrder: string;
}

export function seasonFormDefaults(season?: EsportsSeason): SeasonFormValues {
  return {
    seasonId: season?.seasonId ?? "",
    name: season?.name ?? "",
    nameAcronym: season?.nameAcronym ?? "",
    year: season?.year == null ? "" : String(season.year),
    startDate: season?.startDate ?? "",
    endDate: season?.endDate ?? "",
    sortOrder: String(season?.sortOrder ?? 0),
  };
}

export function createSeasonSchema(t: AdminValidationT, mode: FormMode) {
  return z
    .object({
      seasonId: mode === "create" ? z.string().trim().regex(ADMIN_ID_PATTERNS.season, t("idPattern")) : z.string(),
      name: z.string().trim().min(1, t("required")),
      nameAcronym: z.string(),
      year: z.string().refine((v) => v.trim() === "" || isIntegerText(v), t("integer")),
      startDate: z.string(),
      endDate: z.string(),
      sortOrder: z.string().refine(isIntegerText, t("integer")),
    })
    .refine((v) => isOnOrAfter(v.startDate, v.endDate), { message: t("endBeforeStart"), path: ["endDate"] });
}

export function toUpdateSeasonRequest(v: SeasonFormValues): UpdateSeasonRequest {
  return {
    name: v.name.trim(),
    nameAcronym: blankToNull(v.nameAcronym),
    year: parseIntOrNull(v.year),
    startDate: blankToNull(v.startDate),
    endDate: blankToNull(v.endDate),
    sortOrder: parseIntOrNull(v.sortOrder) ?? 0,
  };
}

export function toCreateSeasonRequest(v: SeasonFormValues): CreateSeasonRequest {
  return { seasonId: v.seasonId.trim(), ...toUpdateSeasonRequest(v) };
}
