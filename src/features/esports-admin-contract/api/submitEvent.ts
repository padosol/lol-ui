import {
  recordHiatus,
  recordLoan,
  recordLoanRecall,
  recordMove,
  recordRelease,
  recordRenewal,
  recordRetirement,
  recordReturn,
  recordSigning,
  recordTransfer,
  recordUnretirement,
  type ContractEventResult,
} from "@/entities/esports";
import type { EventRequest } from "../model/eventForm";

/** 사건 종류에 맞는 관리자 API 를 부른다(응답 201 ContractEventResult). */
export function submitEvent(personId: string, req: EventRequest): Promise<ContractEventResult> {
  switch (req.kind) {
    case "SIGNING":
      return recordSigning(personId, req.body);
    case "RENEWAL":
      return recordRenewal(personId, req.body);
    case "TRANSFER":
      return recordTransfer(personId, req.body);
    case "MOVE":
      return recordMove(personId, req.body);
    case "LOAN":
      return recordLoan(personId, req.body);
    case "LOAN_RECALL":
      return recordLoanRecall(personId, req.contractId, req.body);
    case "RELEASE":
      return recordRelease(personId, req.body);
    case "RETIREMENT":
      return recordRetirement(personId, req.body);
    case "UNRETIREMENT":
      return recordUnretirement(personId, req.body);
    case "HIATUS":
      return recordHiatus(personId, req.body);
    case "RETURN":
      return recordReturn(personId, req.body);
  }
}
