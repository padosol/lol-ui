import { describe, expect, it } from "vitest";
import type { CareerEvent, Contract, RosterIssue } from "@/entities/esports";
import {
  EVENT_FIELDS,
  EVENT_GROUPS,
  activeLoanContracts,
  buildEventRequest,
  correctDefaults,
  createCorrectSchema,
  createEventSchema,
  eventFormDefaults,
  groupRosterIssues,
  issueTarget,
  newestCareerEventsFirst,
  newestContractsFirst,
  toCorrectContractRequest,
  type EventFormValues,
} from "./eventForm";

const t = (key: string) => key;

const base = (over: Partial<EventFormValues>): EventFormValues => ({ ...eventFormDefaults(), ...over });

describe("사건 종류", () => {
  it("계약 7종 + 커리어 4종 = 11종", () => {
    expect(EVENT_GROUPS.contract).toHaveLength(7);
    expect(EVENT_GROUPS.career).toHaveLength(4);
    expect(Object.keys(EVENT_FIELDS)).toHaveLength(11);
  });

  it("팀 내 이동은 만료일이 없고, 임대는 만료일이 필수", () => {
    expect(EVENT_FIELDS.MOVE.endDate).toBeNull();
    expect(EVENT_FIELDS.LOAN.endDate).toBe("required");
    expect(EVENT_FIELDS.TRANSFER.endDate).toBe("optional");
  });
});

describe("사건 검증", () => {
  const schema = createEventSchema(t);

  it("효력 발생일은 늘 필수", () => {
    expect(schema.safeParse(base({ kind: "RELEASE" })).success).toBe(false);
    expect(schema.safeParse(base({ kind: "RELEASE", date: "2026-11-20" })).success).toBe(true);
  });

  it("입단은 팀·역할이 필수이고 선수면 포지션도 필수", () => {
    const v = base({ kind: "SIGNING", date: "2026-11-20", teamId: "alpha", role: "PLAYER" });
    expect(schema.safeParse(v).success).toBe(false);
    expect(schema.safeParse({ ...v, position: "MID" }).success).toBe(true);
    expect(schema.safeParse({ ...v, role: "COACH" }).success).toBe(true);
    expect(schema.safeParse({ ...v, teamId: "" , position: "MID" }).success).toBe(false);
  });

  it("임대는 만료일 필수, 포지션은 선택", () => {
    const v = base({ kind: "LOAN", date: "2026-11-20", teamId: "bravo" });
    expect(schema.safeParse(v).success).toBe(false);
    expect(schema.safeParse({ ...v, endDate: "2027-05-31" }).success).toBe(true);
  });

  it("만료일이 효력 발생일보다 빠르면 거부", () => {
    const v = base({ kind: "LOAN", date: "2026-11-20", teamId: "bravo", endDate: "2026-11-19" });
    const r = schema.safeParse(v);
    expect(r.success).toBe(false);
    expect(r.error?.issues.map((i) => i.path.join("."))).toContain("endDate");
  });

  it("임대 복귀는 임대 계약을 골라야 한다", () => {
    const v = base({ kind: "LOAN_RECALL", date: "2026-11-20" });
    expect(schema.safeParse(v).success).toBe(false);
    expect(schema.safeParse({ ...v, loanContractId: "31" }).success).toBe(true);
  });

  it("다른 사건의 칸에 남은 값은 따지지 않는다", () => {
    const v = base({ kind: "RETIREMENT", date: "2026-11-20", endDate: "2000-01-01", role: "PLAYER" });
    expect(schema.safeParse(v).success).toBe(true);
  });
});

describe("buildEventRequest", () => {
  it("입단·재계약·이적: 스태프면 포지션 null, 만료일 빈 칸은 null", () => {
    expect(
      buildEventRequest(
        base({ kind: "TRANSFER", teamId: "bravo", role: "COACH", position: "MID", date: "2026-11-20", note: " " })
      )
    ).toEqual({
      kind: "TRANSFER",
      body: { teamId: "bravo", role: "COACH", position: null, date: "2026-11-20", endDate: null, note: null },
    });
  });

  it("팀 내 이동에는 endDate 를 넣지 않는다", () => {
    const r = buildEventRequest(
      base({ kind: "MOVE", teamId: "alpha", role: "PLAYER", position: "TOP", date: "2026-06-01", endDate: "2027-01-01" })
    );
    expect(r).toEqual({
      kind: "MOVE",
      body: { teamId: "alpha", role: "PLAYER", position: "TOP", date: "2026-06-01", note: null },
    });
  });

  it("임대: 역할 없음, 포지션 비우면 null", () => {
    expect(buildEventRequest(base({ kind: "LOAN", teamId: "bravo", date: "2026-11-20", endDate: "2027-05-31" }))).toEqual({
      kind: "LOAN",
      body: { teamId: "bravo", position: null, date: "2026-11-20", endDate: "2027-05-31", note: null },
    });
  });

  it("임대 복귀: 계약 번호와 날짜·메모·출처", () => {
    expect(
      buildEventRequest(base({ kind: "LOAN_RECALL", loanContractId: "31", date: "2026-12-01", sourceUrl: "https://x" }))
    ).toEqual({
      kind: "LOAN_RECALL",
      contractId: 31,
      body: { date: "2026-12-01", note: null, sourceUrl: "https://x" },
    });
  });

  it("활동 중단: 사유 포함, 다른 커리어 사건은 날짜·메모·출처만", () => {
    expect(buildEventRequest(base({ kind: "HIATUS", date: "2026-01-10", reason: "MILITARY" }))).toEqual({
      kind: "HIATUS",
      body: { date: "2026-01-10", reason: "MILITARY", note: null, sourceUrl: null },
    });
    expect(buildEventRequest(base({ kind: "RETURN", date: "2027-07-01", reason: "REST" }))).toEqual({
      kind: "RETURN",
      body: { date: "2027-07-01", note: null, sourceUrl: null },
    });
  });
});

function contract(contractId: number, over: Partial<Contract> = {}): Contract {
  return {
    contractId,
    teamId: "alpha",
    teamCode: "ALP",
    role: "PLAYER",
    position: "MID",
    contractType: "SIGN",
    startDate: "2025-01-01",
    endDate: "2026-11-20",
    actualEndDate: null,
    lastDay: "2026-11-20",
    status: "ACTIVE",
    endReason: null,
    note: null,
    ...over,
  };
}

describe("activeLoanContracts", () => {
  it("진행 중인 임대 계약만", () => {
    const list = [
      contract(1),
      contract(2, { contractType: "LOAN" }),
      contract(3, { contractType: "LOAN", status: "ENDED" }),
    ];
    expect(activeLoanContracts(list).map((c) => c.contractId)).toEqual([2]);
  });
});

describe("newestContractsFirst", () => {
  it("시작일이 늦은 계약이 위, 같은 날이면 나중에 만든 계약이 위", () => {
    const list = [
      contract(1, { startDate: "2023-01-01" }),
      contract(2, { startDate: "2025-06-01" }),
      contract(3, { startDate: "2024-03-01" }),
      contract(4, { startDate: "2025-06-01" }),
    ];
    expect(newestContractsFirst(list).map((c) => c.contractId)).toEqual([4, 2, 3, 1]);
    expect(list.map((c) => c.contractId)).toEqual([1, 2, 3, 4]);
  });
});

describe("newestCareerEventsFirst", () => {
  const event = (eventId: number, eventDate: string): CareerEvent => ({
    eventId,
    eventType: "RETIRE",
    eventDate,
    teamId: null,
    reason: null,
    note: null,
    sourceUrl: null,
  });

  it("날짜가 늦은 사건이 위, 같은 날이면 나중에 만든 사건이 위", () => {
    const list = [event(1, "2023-01-01"), event(2, "2025-06-01"), event(3, "2024-03-01"), event(4, "2025-06-01")];
    expect(newestCareerEventsFirst(list).map((e) => e.eventId)).toEqual([4, 2, 3, 1]);
    expect(list.map((e) => e.eventId)).toEqual([1, 2, 3, 4]);
  });
});

describe("계약 정정", () => {
  const schema = createCorrectSchema(t);

  it("계약 값으로 채우고 요청은 모든 키", () => {
    const c = contract(7, { actualEndDate: "2026-05-31", endReason: "TRANSFERRED", note: "x" });
    expect(toCorrectContractRequest(correctDefaults(c))).toEqual({
      startDate: "2025-01-01",
      endDate: "2026-11-20",
      actualEndDate: "2026-05-31",
      endReason: "TRANSFERRED",
      position: "MID",
      note: "x",
    });
  });

  it("EXPIRED 는 정정 폼에서 빈 칸으로 바뀐다", () => {
    expect(correctDefaults(contract(7, { endReason: "EXPIRED" })).endReason).toBe("");
  });

  it("실제 종료일과 종료 사유는 짝", () => {
    const v = correctDefaults(contract(7));
    expect(schema.safeParse({ ...v, actualEndDate: "2026-05-31" }).success).toBe(false);
    expect(schema.safeParse({ ...v, endReason: "RELEASED" }).success).toBe(false);
    expect(schema.safeParse({ ...v, actualEndDate: "2026-05-31", endReason: "RELEASED" }).success).toBe(true);
  });

  it("시작일 필수, 만료일·실제 종료일은 시작일보다 빠를 수 없다", () => {
    const v = correctDefaults(contract(7));
    expect(schema.safeParse({ ...v, startDate: "" }).success).toBe(false);
    expect(schema.safeParse({ ...v, endDate: "2024-12-31" }).success).toBe(false);
    expect(
      schema.safeParse({ ...v, actualEndDate: "2024-12-31", endReason: "RELEASED" }).success
    ).toBe(false);
  });

  it("스태프 계약은 포지션 null", () => {
    expect(toCorrectContractRequest({ ...correctDefaults(contract(7, { role: "COACH", position: null })) }).position).toBeNull();
  });
});

describe("검증 결과", () => {
  const issue = (problem: RosterIssue["problem"], over: Partial<RosterIssue> = {}): RosterIssue => ({
    problem,
    personId: "p",
    contractId: 1,
    teamId: "alpha",
    atDate: "2026-01-01",
    ...over,
  });

  it("문제 유형 순서대로 묶는다", () => {
    const groups = groupRosterIssues([
      issue("TEAM_NAME_GAP", { personId: null }),
      issue("RENEWAL_NOT_CONTINUOUS", { personId: "a" }),
      issue("RENEWAL_NOT_CONTINUOUS", { personId: "b" }),
    ]);
    expect(groups.map((g) => [g.problem, g.issues.length])).toEqual([
      ["RENEWAL_NOT_CONTINUOUS", 2],
      ["TEAM_NAME_GAP", 1],
    ]);
  });

  it("인물이 있으면 인물, 없으면 팀으로 보낸다", () => {
    expect(issueTarget(issue("RETIRED_WITHOUT_EVENT"))).toEqual({ kind: "person", id: "p" });
    expect(issueTarget(issue("TEAM_NAME_GAP", { personId: null }))).toEqual({ kind: "team", id: "alpha" });
    expect(issueTarget(issue("TEAM_NAME_GAP", { personId: null, teamId: null }))).toBeNull();
  });
});
