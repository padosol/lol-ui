// 공개 조회
export {
  getEsportsLeagues,
  getLeagueSeasons,
  getEsportsTeams,
  getTeamDetail,
  getTeamRoster,
  getTeamMembers,
  getSeasonRosters,
  getStoveLeague,
  searchPersons,
  getPersonProfile,
  getPersonCareer,
  getPersonBySummoner,
  SUMMONER_PERSON_TIMEOUT_MS,
} from "./api/esportsApi";

// 관리자
export {
  createLeague,
  updateLeague,
  createSeason,
  updateSeason,
  createTeam,
  updateTeam,
  renameTeam,
  correctTeamCurrentName,
  updateTeamNameHistory,
  deleteTeamNameHistory,
  disbandTeam,
  uploadEsportsImage,
  searchAdminPersons,
  createPerson,
  updatePerson,
  deletePerson,
  getPersonSummonerLinks,
  linkSummoner,
  unlinkSummoner,
  recordSigning,
  recordRenewal,
  recordTransfer,
  recordMove,
  recordLoan,
  recordLoanRecall,
  recordRelease,
  recordRetirement,
  recordUnretirement,
  recordHiatus,
  recordReturn,
  getPersonContracts,
  correctContract,
  deleteContract,
  deleteCareerEvent,
  getRosterIssues,
} from "./api/esportsAdminApi";

// 쿼리
export { esportsKeys } from "./model/esportsKeys";
export {
  useEsportsLeagues,
  useLeagueSeasons,
  useEsportsTeams,
  useTeamDetail,
  useTeamRoster,
  useTeamMembers,
  useSeasonRosters,
  usePersonSearch,
  usePersonProfile,
  usePersonCareer,
  useSummonerPerson,
} from "./model/useEsportsQueries";
export {
  useAdminPersonSearch,
  usePersonSummonerLinks,
  usePersonContracts,
  useRosterIssues,
} from "./model/useEsportsAdminQueries";

// lib
export {
  esportsHomeHref,
  esportsTeamHref,
  esportsPersonHref,
  stoveLeagueHref,
  adminEsportsHref,
  parseStoveQuery,
  stoveQueryString,
  isFromStove,
} from "./lib/routes";
export type { StoveQuery } from "./lib/routes";
export {
  parseLocalDate,
  todayInSeoul,
  globalContractEndDate,
  nextGlobalContractEndDate,
} from "./lib/date";
export { organizationIdOf, indexTeams, isDisbanded } from "./lib/teams";
export { statusDetails } from "./lib/status";
export type { StatusDetail } from "./lib/status";
export { formatDotDate, formatDotYearMonth, fullYearsBetween, durationParts } from "./lib/format";
export { startingLineup, splitStaff, currentTenureStarts } from "./lib/lineup";
export type { StartingLineup } from "./lib/lineup";
export { buildCareerTimeline, tenurePeriod } from "./lib/career";
export type { CareerItem, CareerRow } from "./lib/career";
export { publicLeagues, pickLeague, leagueLabel, latestSeasonYear, teamListHref } from "./lib/leagues";
export { STOVE_FILTERS, stoveFilterOf, stoveRows, stoveCounts, stoveTeamOptions } from "./lib/stove";
export type { StoveFilter, StoveRow } from "./lib/stove";

export {
  ADMIN_ID_PATTERNS,
  blankToNull,
  isIntegerText,
  parseIntOrNull,
  isOnOrAfter,
  dotDate,
  ESPORTS_IMAGE_TYPES,
  ESPORTS_IMAGE_MAX_BYTES,
  checkEsportsImageFile,
  type EsportsImageProblem,
  type AdminValidationKey,
  type AdminValidationT,
} from "./lib/admin";
export { useEsportsAdminMutation } from "./model/useEsportsAdminMutation";
export { EsportsImageInput, useEsportsImageUploading } from "./ui/EsportsImageInput";

// ui
export { default as TeamLogo } from "./ui/TeamLogo";
export { default as PersonPhoto } from "./ui/PersonPhoto";
export { default as PersonStatusBadge } from "./ui/PersonStatusBadge";

// 타입·코드값
export {
  PERSON_STATUSES,
  ESPORTS_ROLES,
  ESPORTS_POSITIONS,
  CONTRACT_STATUSES,
  CONTRACT_TYPES,
  END_REASONS,
  CAREER_EVENT_TYPES,
  HIATUS_REASONS,
  ROSTER_PROBLEMS,
  STOVE_MOVE_TYPES,
} from "./types";
export type * from "./types";
