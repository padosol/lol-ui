import { z } from "zod";
import {
  END_REASONS,
  ESPORTS_POSITIONS,
  ESPORTS_ROLES,
  HIATUS_REASONS,
  ROSTER_PROBLEMS,
  blankToNull,
  isOnOrAfter,
  type AdminValidationT,
  type CareerEvent,
  type Contract,
  type ContractEventRequest,
  type CorrectContractRequest,
  type DatedEventRequest,
  type EndReason,
  type EsportsPosition,
  type EsportsRole,
  type HiatusReason,
  type HiatusRequest,
  type LoanRequest,
  type MoveRequest,
  type RosterIssue,
  type RosterProblem,
} from "@/entities/esports";

// --- 사건 11종 -----------------------------------------------------------------

export const EVENT_GROUPS = {
  contract: ["SIGNING", "RENEWAL", "TRANSFER", "MOVE", "LOAN", "LOAN_RECALL", "RELEASE"],
  career: ["RETIREMENT", "UNRETIREMENT", "HIATUS", "RETURN"],
} as const;

export type EventKind = (typeof EVENT_GROUPS)["contract" | "career"][number];

interface EventFields {
  team: boolean;
  role: boolean;
  /** playerRequired = 선수면 필수(스태프면 숨김), optional = 비우면 원 계약 포지션 */
  position: "playerRequired" | "optional" | null;
  endDate: "optional" | "required" | null;
  /** 임대 복귀: 진행 중인 LOAN 계약을 고른다 */
  loanContract: boolean;
  reason: boolean;
  sourceUrl: boolean;
}

const CONTRACT_EVENT: EventFields = {
  team: true,
  role: true,
  position: "playerRequired",
  endDate: "optional",
  loanContract: false,
  reason: false,
  sourceUrl: false,
};
const DATED_EVENT: EventFields = {
  team: false,
  role: false,
  position: null,
  endDate: null,
  loanContract: false,
  reason: false,
  sourceUrl: true,
};

/** 사건마다 보여 줄 입력 칸(설계 메모 '사건 11종 입력 칸' 표). 메모는 모든 사건에 있다. */
export const EVENT_FIELDS: Record<EventKind, EventFields> = {
  SIGNING: CONTRACT_EVENT,
  RENEWAL: CONTRACT_EVENT,
  TRANSFER: CONTRACT_EVENT,
  MOVE: { ...CONTRACT_EVENT, endDate: null },
  LOAN: { ...CONTRACT_EVENT, role: false, position: "optional", endDate: "required" },
  LOAN_RECALL: { ...DATED_EVENT, loanContract: true },
  RELEASE: DATED_EVENT,
  RETIREMENT: DATED_EVENT,
  UNRETIREMENT: DATED_EVENT,
  HIATUS: { ...DATED_EVENT, reason: true },
  RETURN: DATED_EVENT,
};

export interface EventFormValues {
  kind: EventKind;
  teamId: string;
  role: EsportsRole | "";
  position: EsportsPosition | "";
  /** 효력 발생일 */
  date: string;
  /** 계약서상 만료일 */
  endDate: string;
  loanContractId: string;
  reason: HiatusReason | "";
  note: string;
  sourceUrl: string;
}

export function eventFormDefaults(kind: EventKind = "SIGNING"): EventFormValues {
  return {
    kind,
    teamId: "",
    role: "PLAYER",
    position: "",
    date: "",
    endDate: "",
    loanContractId: "",
    reason: "",
    note: "",
    sourceUrl: "",
  };
}

/** 선수 계약 사건에서 포지션 칸을 보여야 하는지. */
export function showsPosition(v: Pick<EventFormValues, "kind" | "role">): boolean {
  const f = EVENT_FIELDS[v.kind].position;
  return f === "optional" || (f === "playerRequired" && v.role === "PLAYER");
}

export function createEventSchema(t: AdminValidationT) {
  return z
    .object({
      kind: z.enum([...EVENT_GROUPS.contract, ...EVENT_GROUPS.career]),
      teamId: z.string(),
      role: z.enum([...ESPORTS_ROLES, ""]),
      position: z.enum([...ESPORTS_POSITIONS, ""]),
      date: z.string(),
      endDate: z.string(),
      loanContractId: z.string(),
      reason: z.enum([...HIATUS_REASONS, ""]),
      note: z.string(),
      sourceUrl: z.string(),
    })
    .superRefine((v, ctx) => {
      // 지금 사건에 없는 칸은 따지지 않는다(다른 사건을 골랐다 돌아와 남은 값).
      const f = EVENT_FIELDS[v.kind];
      const need = (ok: boolean, path: keyof EventFormValues, key: Parameters<AdminValidationT>[0] = "required") => {
        if (!ok) ctx.addIssue({ code: "custom", message: t(key), path: [path] });
      };
      need(v.date !== "", "date");
      if (f.team) need(v.teamId !== "", "teamId");
      if (f.role) need(v.role !== "", "role");
      if (f.position === "playerRequired" && v.role === "PLAYER") need(v.position !== "", "position");
      if (f.endDate === "required") need(v.endDate !== "", "endDate");
      if (f.endDate) need(isOnOrAfter(v.date, v.endDate), "endDate", "endBeforeStart");
      if (f.loanContract) need(v.loanContractId !== "", "loanContractId");
    });
}

export type EventRequest =
  | { kind: "SIGNING" | "RENEWAL" | "TRANSFER"; body: ContractEventRequest }
  | { kind: "MOVE"; body: MoveRequest }
  | { kind: "LOAN"; body: LoanRequest }
  | { kind: "LOAN_RECALL"; contractId: number; body: DatedEventRequest }
  | { kind: "HIATUS"; body: HiatusRequest }
  | { kind: "RELEASE" | "RETIREMENT" | "UNRETIREMENT" | "RETURN"; body: DatedEventRequest };

/** 폼 값 → 사건별 요청. 지금 사건에 없는 칸은 보내지 않는다. */
export function buildEventRequest(v: EventFormValues): EventRequest {
  const note = blankToNull(v.note);
  const dated: DatedEventRequest = { date: v.date, note, sourceUrl: blankToNull(v.sourceUrl) };
  const role = (v.role || "PLAYER") as EsportsRole;
  const position = role === "PLAYER" && v.position ? v.position : null;

  switch (v.kind) {
    case "SIGNING":
    case "RENEWAL":
    case "TRANSFER":
      return {
        kind: v.kind,
        body: { teamId: v.teamId, role, position, date: v.date, endDate: blankToNull(v.endDate), note },
      };
    case "MOVE":
      return { kind: "MOVE", body: { teamId: v.teamId, role, position, date: v.date, note } };
    case "LOAN":
      return {
        kind: "LOAN",
        body: { teamId: v.teamId, position: v.position || null, date: v.date, endDate: v.endDate, note },
      };
    case "LOAN_RECALL":
      return { kind: "LOAN_RECALL", contractId: Number(v.loanContractId), body: dated };
    case "HIATUS":
      return {
        kind: "HIATUS",
        body: { date: v.date, reason: v.reason || null, note, sourceUrl: dated.sourceUrl },
      };
    default:
      return { kind: v.kind, body: dated };
  }
}

/** 임대 복귀에서 고를 계약: 진행 중인 LOAN. */
export function activeLoanContracts(contracts: readonly Contract[]): Contract[] {
  return contracts.filter((c) => c.contractType === "LOAN" && c.status === "ACTIVE");
}

/** 계약 원본 목록 순서: 최신 계약이 위(시작일 내림차순, 같은 날이면 나중에 만든 계약). */
export function newestContractsFirst(contracts: readonly Contract[]): Contract[] {
  return [...contracts].sort((a, b) => b.startDate.localeCompare(a.startDate) || b.contractId - a.contractId);
}

/** 커리어 사건 목록 순서: 최신 사건이 위(날짜 내림차순, 같은 날이면 나중에 만든 사건). */
export function newestCareerEventsFirst(events: readonly CareerEvent[]): CareerEvent[] {
  return [...events].sort((a, b) => b.eventDate.localeCompare(a.eventDate) || b.eventId - a.eventId);
}

// --- 계약 정정 -----------------------------------------------------------------

/** 정정에서 넣을 수 있는 종료 사유(EXPIRED 는 서버가 계산한다). */
export const CORRECTABLE_END_REASONS = END_REASONS.filter(
  (r): r is Exclude<EndReason, "EXPIRED"> => r !== "EXPIRED"
);
type CorrectableEndReason = (typeof CORRECTABLE_END_REASONS)[number];

export interface CorrectFormValues {
  role: EsportsRole;
  startDate: string;
  endDate: string;
  actualEndDate: string;
  endReason: CorrectableEndReason | "";
  position: EsportsPosition | "";
  note: string;
}

export function correctDefaults(c: Contract): CorrectFormValues {
  return {
    role: c.role,
    startDate: c.startDate,
    endDate: c.endDate ?? "",
    actualEndDate: c.actualEndDate ?? "",
    endReason: c.endReason && c.endReason !== "EXPIRED" ? c.endReason : "",
    position: c.position ?? "",
    note: c.note ?? "",
  };
}

export function createCorrectSchema(t: AdminValidationT) {
  return z
    .object({
      role: z.enum(ESPORTS_ROLES),
      startDate: z.string().min(1, t("required")),
      endDate: z.string(),
      actualEndDate: z.string(),
      endReason: z.enum([...CORRECTABLE_END_REASONS, ""]),
      position: z.enum([...ESPORTS_POSITIONS, ""]),
      note: z.string(),
    })
    .superRefine((v, ctx) => {
      if ((v.actualEndDate === "") !== (v.endReason === "")) {
        ctx.addIssue({
          code: "custom",
          message: t("pairRequired"),
          path: [v.actualEndDate === "" ? "actualEndDate" : "endReason"],
        });
      }
      if (!isOnOrAfter(v.startDate, v.endDate)) {
        ctx.addIssue({ code: "custom", message: t("endBeforeStart"), path: ["endDate"] });
      }
      if (!isOnOrAfter(v.startDate, v.actualEndDate)) {
        ctx.addIssue({ code: "custom", message: t("endBeforeStart"), path: ["actualEndDate"] });
      }
    });
}

/** 전체 덮어쓰기라 모든 키를 보낸다. */
export function toCorrectContractRequest(v: CorrectFormValues): CorrectContractRequest {
  return {
    startDate: v.startDate,
    endDate: blankToNull(v.endDate),
    actualEndDate: blankToNull(v.actualEndDate),
    endReason: v.endReason || null,
    position: v.role === "PLAYER" && v.position ? v.position : null,
    note: blankToNull(v.note),
  };
}

// --- 검증 결과 -----------------------------------------------------------------

export interface RosterIssueGroup {
  problem: RosterProblem;
  issues: RosterIssue[];
}

/** 문제 유형(ROSTER_PROBLEMS 순서)별로 묶는다. */
export function groupRosterIssues(issues: readonly RosterIssue[]): RosterIssueGroup[] {
  return ROSTER_PROBLEMS.map((problem) => ({ problem, issues: issues.filter((i) => i.problem === problem) })).filter(
    (g) => g.issues.length > 0
  );
}

/** 고치러 갈 곳: 인물이 있으면 인물 계약 화면, 없으면(팀명 이력·상위 팀 문제) 팀 화면. */
export function issueTarget(issue: RosterIssue): { kind: "person" | "team"; id: string } | null {
  if (issue.personId) return { kind: "person", id: issue.personId };
  if (issue.teamId) return { kind: "team", id: issue.teamId };
  return null;
}
