// 공개 조회
export {
  getEsportsLeagues,
  getLeagueSeasons,
  getEsportsTeams,
  getTeamDetail,
  getTeamRoster,
  getTeamMembers,
  getSeasonRosters,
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
  esportsTeamHref,
  esportsPersonHref,
  stoveLeagueHref,
  adminEsportsHref,
} from "./lib/routes";
export {
  parseLocalDate,
  todayInSeoul,
  globalContractEndDate,
  nextGlobalContractEndDate,
} from "./lib/date";
export { organizationIdOf, indexTeams } from "./lib/teams";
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
} from "./types";
export type * from "./types";
