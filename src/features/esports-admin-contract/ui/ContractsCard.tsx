"use client";

import { Fragment, useMemo, useState, type ReactNode } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import {
  ESPORTS_POSITIONS,
  correctContract,
  deleteContract,
  dotDate,
  useEsportsAdminMutation,
  type Contract,
  type ContractStatus,
} from "@/entities/esports";
import { getApiErrorMessage } from "@/shared/api/error";
import {
  AdminCard,
  Button,
  ErrorAlert,
  Field,
  InlineConfirm,
  Notice,
  SelectInput,
  TABLE,
  TD,
  TH,
  TextInput,
} from "@/shared/ui/admin-form";
import { toast } from "@/shared/ui/toast";
import {
  CORRECTABLE_END_REASONS,
  correctDefaults,
  createCorrectSchema,
  newestContractsFirst,
  toCorrectContractRequest,
  type CorrectFormValues,
} from "../model/eventForm";

const STATUS_CLASS: Record<ContractStatus, string> = {
  ACTIVE: "bg-success/15 text-success",
  UPCOMING: "bg-primary/15 text-primary",
  ENDED: "bg-surface-8 text-on-surface-medium",
};

/** 삭제 확인 중인 줄 > 정정 중인 줄 순으로 배경을 칠한다. */
function rowTone(confirming: boolean, editing: boolean) {
  if (confirming) return "bg-error/[0.06]";
  if (editing) return "bg-primary/[0.06]";
  return "";
}

interface ContractsCardProps {
  /** 관리자 계약 원본. 카드가 최신순으로 다시 정렬한다. */
  contracts: readonly Contract[];
  teamName: (teamId: string) => string;
  /** 카드 머리 오른쪽(검증 결과 링크 등) */
  actions?: ReactNode;
  loading?: ReactNode;
}

/** 계약 원본. 정정은 사건 규칙을 거치지 않으므로, 어긋나면 검증 결과에 나온다. */
export default function ContractsCard({ contracts, teamName, actions, loading }: Readonly<ContractsCardProps>) {
  const t = useTranslations("esportsAdmin.contracts.list");
  const tc = useTranslations("esportsAdmin.common");
  const tType = useTranslations("domain.esports.contractType");
  const tStatus = useTranslations("domain.esports.contractStatus");
  const tEnd = useTranslations("domain.esports.endReason");
  const tRole = useTranslations("domain.esports.role");
  const tPosition = useTranslations("domain.esports.position");
  const [editing, setEditing] = useState<number | null>(null);
  const [confirming, setConfirming] = useState<number | null>(null);
  const remove = useEsportsAdminMutation((contractId: number) => deleteContract(contractId));
  const dash = <span className="text-on-surface-medium">—</span>;
  const rows = newestContractsFirst(contracts);

  return (
    <AdminCard id="contracts-title" title={t("title")} description={t("description")} actions={actions} flush>
      {remove.isError && (
        <div className="px-5 pt-4">
          <ErrorAlert title={tc("rejected.delete")} message={getApiErrorMessage(remove.error) ?? tc("requestFailed")} />
        </div>
      )}
      {loading ??
        (contracts.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-on-surface-medium">{t("empty")}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className={`${TABLE} min-w-[1120px]`}>
              <caption className="sr-only">{t("title")}</caption>
              <colgroup>
                <col className="w-[56px]" />
                <col className="w-[120px]" />
                <col />
                <col className="w-[152px]" />
                <col className="w-[104px]" />
                <col className="w-[104px]" />
                <col className="w-[104px]" />
                <col className="w-[128px]" />
                <col className="w-[104px]" />
                <col className="w-[144px]" />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col" className={TH}>{t("columns.id")}</th>
                  <th scope="col" className={TH}>{t("columns.type")}</th>
                  <th scope="col" className={TH}>{t("columns.team")}</th>
                  <th scope="col" className={TH}>{t("columns.rolePosition")}</th>
                  <th scope="col" className={TH}>{t("columns.start")}</th>
                  <th scope="col" className={TH}>{t("columns.end")}</th>
                  <th scope="col" className={TH}>{t("columns.actualEnd")}</th>
                  <th scope="col" className={TH}>{t("columns.endReason")}</th>
                  <th scope="col" className={TH}>{t("columns.status")}</th>
                  <th scope="col" className={TH}><span className="sr-only">{t("correct")}</span></th>
                </tr>
              </thead>
              <tbody>
                {rows.map((c) => {
                  const isEditing = editing === c.contractId;
                  const isConfirming = confirming === c.contractId;
                  return (
                    <Fragment key={c.contractId}>
                      <tr className={rowTone(isConfirming, isEditing)}>
                        <td className={TD}>{c.contractId}</td>
                        <td className={`${TD} whitespace-nowrap`}>{tType(c.contractType)}</td>
                        <td className={TD}>{teamName(c.teamId)}</td>
                        <td className={`${TD} whitespace-nowrap`}>
                          {[tRole(c.role), c.position ? tPosition(c.position) : null].filter(Boolean).join(" · ")}
                        </td>
                        <td className={`${TD} whitespace-nowrap`}>{dotDate(c.startDate)}</td>
                        <td className={`${TD} whitespace-nowrap`}>{dotDate(c.endDate) ?? dash}</td>
                        <td className={`${TD} whitespace-nowrap`}>{dotDate(c.actualEndDate) ?? dash}</td>
                        <td className={TD}>{c.endReason ? tEnd(c.endReason) : dash}</td>
                        <td className={TD}>
                          <span
                            className={`inline-flex h-5 items-center whitespace-nowrap rounded-full px-2 text-xs font-semibold ${STATUS_CLASS[c.status]}`}
                          >
                            {tStatus(c.status)}
                          </span>
                        </td>
                        <td className={`${TD} text-right`}>
                          {isConfirming ? (
                            <InlineConfirm
                              question={tc("deleteConfirm")}
                              cancelLabel={tc("cancel")}
                              confirmLabel={tc("delete")}
                              pending={remove.isPending}
                              onCancel={() => setConfirming(null)}
                              onConfirm={() =>
                                remove.mutate(c.contractId, {
                                  onSuccess: () => toast.success(tc("deleted")),
                                  onSettled: () => setConfirming(null),
                                })
                              }
                            />
                          ) : (
                            <span className="inline-flex gap-1">
                              <Button
                                size="sm"
                                variant={isEditing ? "selected" : "text"}
                                aria-pressed={isEditing}
                                onClick={() => setEditing(isEditing ? null : c.contractId)}
                              >
                                {t("correct")}
                              </Button>
                              <Button
                                size="sm"
                                variant="dangerText"
                                onClick={() => {
                                  remove.reset();
                                  setConfirming(c.contractId);
                                }}
                              >
                                {tc("delete")}
                              </Button>
                            </span>
                          )}
                        </td>
                      </tr>
                      {isEditing && (
                        <tr>
                          <td colSpan={10} className="bg-primary/[0.06] px-3 pb-3">
                            <CorrectForm contract={c} onDone={() => setEditing(null)} />
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        ))}
    </AdminCard>
  );
}

function CorrectForm({ contract, onDone }: Readonly<{ contract: Contract; onDone: () => void }>) {
  const t = useTranslations("esportsAdmin.contracts.list");
  const tc = useTranslations("esportsAdmin.common");
  const tv = useTranslations("esportsAdmin.validation");
  const tEnd = useTranslations("domain.esports.endReason");
  const tPosition = useTranslations("domain.esports.position");
  const schema = useMemo(() => createCorrectSchema(tv), [tv]);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<CorrectFormValues>({ resolver: zodResolver(schema), defaultValues: correctDefaults(contract) });
  const mutation = useEsportsAdminMutation((v: CorrectFormValues) =>
    correctContract(contract.contractId, toCorrectContractRequest(v))
  );
  const id = (name: string) => `c-${contract.contractId}-${name}`;
  const titleId = id("title");

  return (
    <form
      aria-labelledby={titleId}
      noValidate
      onSubmit={handleSubmit((v) =>
        mutation.mutate(v, {
          onSuccess: () => {
            toast.success(tc("saved"));
            onDone();
          },
        })
      )}
      className="flex flex-col gap-3 pt-3"
    >
      <h3 id={titleId} className="text-[13px] font-semibold text-on-surface">
        {t("correctTitle", { id: contract.contractId })}
      </h3>
      {mutation.isError && (
        <ErrorAlert title={tc("rejected.save")} message={getApiErrorMessage(mutation.error) ?? tc("requestFailed")} />
      )}
      <div className="grid gap-x-3 gap-y-4 sm:grid-cols-3 lg:grid-cols-6">
        <Field label={t("fields.startDate")} htmlFor={id("start")} required error={errors.startDate?.message}>
          <TextInput id={id("start")} type="date" invalid={!!errors.startDate} {...register("startDate")} />
        </Field>
        <Field label={t("fields.endDate")} htmlFor={id("end")} error={errors.endDate?.message}>
          <TextInput id={id("end")} type="date" invalid={!!errors.endDate} {...register("endDate")} />
        </Field>
        <Field label={t("fields.actualEndDate")} htmlFor={id("actual")} error={errors.actualEndDate?.message}>
          <TextInput id={id("actual")} type="date" invalid={!!errors.actualEndDate} {...register("actualEndDate")} />
        </Field>
        <Field
          label={t("fields.endReason")}
          htmlFor={id("reason")}
          hint={t("endReasonHint")}
          error={errors.endReason?.message}
        >
          <SelectInput id={id("reason")} invalid={!!errors.endReason} {...register("endReason")}>
            <option value="">{tc("none")}</option>
            {CORRECTABLE_END_REASONS.map((r) => (
              <option key={r} value={r}>
                {tEnd(r)}
              </option>
            ))}
          </SelectInput>
        </Field>
        {contract.role === "PLAYER" && (
          <Field label={t("fields.position")} htmlFor={id("position")}>
            <SelectInput id={id("position")} {...register("position")}>
              <option value="">{tc("none")}</option>
              {ESPORTS_POSITIONS.map((p) => (
                <option key={p} value={p}>
                  {tPosition(p)}
                </option>
              ))}
            </SelectInput>
          </Field>
        )}
        <Field label={t("fields.note")} htmlFor={id("note")}>
          <TextInput id={id("note")} placeholder={tc("optionalPlaceholder")} {...register("note")} />
        </Field>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Notice tone="warning">{t("correctWarning")}</Notice>
        <div className="flex gap-2">
          <Button size="sm" onClick={onDone}>
            {tc("cancel")}
          </Button>
          <Button size="sm" type="submit" variant="primary" disabled={mutation.isPending}>
            {tc("save")}
          </Button>
        </div>
      </div>
    </form>
  );
}
