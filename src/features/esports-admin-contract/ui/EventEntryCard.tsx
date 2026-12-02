"use client";

import { useMemo } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import {
  ESPORTS_POSITIONS,
  ESPORTS_ROLES,
  HIATUS_REASONS,
  dotDate,
  useEsportsAdminMutation,
  type Contract,
  type EsportsTeam,
} from "@/entities/esports";
import { getApiErrorMessage } from "@/shared/api/error";
import { AdminCard, Button, ErrorAlert, Field, Notice, SelectInput, TextInput } from "@/shared/ui/admin-form";
import { toast } from "@/shared/ui/toast";
import { submitEvent } from "../api/submitEvent";
import {
  EVENT_FIELDS,
  EVENT_GROUPS,
  activeLoanContracts,
  buildEventRequest,
  createEventSchema,
  eventFormDefaults,
  showsPosition,
  type EventFormValues,
  type EventKind,
} from "../model/eventForm";

interface EventEntryCardProps {
  personId: string;
  /** 해체 포함 전체(이름순으로 보여준다) */
  teams: readonly EsportsTeam[];
  contracts: readonly Contract[];
  /** 계약 목록을 아직 받는 중(임대 복귀의 "임대 계약 없음"을 섣불리 보이지 않게) */
  contractsLoading?: boolean;
}

/** 계약 사건 입력. date 는 효력 발생일이고 지난 날짜·미래 날짜 모두 받는다. 계약 규칙은 서버가 판단한다. */
export default function EventEntryCard({ personId, teams, contracts, contractsLoading }: Readonly<EventEntryCardProps>) {
  const t = useTranslations("esportsAdmin.contracts.events");
  const tc = useTranslations("esportsAdmin.common");
  const tv = useTranslations("esportsAdmin.validation");
  const tRole = useTranslations("domain.esports.role");
  const tPosition = useTranslations("domain.esports.position");
  const tHiatus = useTranslations("domain.esports.hiatusReason");
  const schema = useMemo(() => createEventSchema(tv), [tv]);
  const {
    register,
    handleSubmit,
    control,
    setValue,
    reset,
    clearErrors,
    formState: { errors },
  } = useForm<EventFormValues>({ resolver: zodResolver(schema), defaultValues: eventFormDefaults() });
  const kind = useWatch({ control, name: "kind" });
  const role = useWatch({ control, name: "role" });
  const f = EVENT_FIELDS[kind];
  const mutation = useEsportsAdminMutation((v: EventFormValues) => submitEvent(personId, buildEventRequest(v)));

  const sortedTeams = useMemo(() => [...teams].sort((a, b) => a.name.localeCompare(b.name)), [teams]);
  const loans = activeLoanContracts(contracts);
  let loanHint = t("hints.loanContract");
  if (contractsLoading) loanHint = tc("loading");
  else if (loans.length === 0) loanHint = t("hints.noLoan");
  const teamName = (id: string) => teams.find((x) => x.teamId === id)?.name ?? id;

  const pick = (k: EventKind) => {
    setValue("kind", k);
    clearErrors();
    mutation.reset();
  };

  const onSubmit = (v: EventFormValues) =>
    mutation.mutate(v, {
      onSuccess: () => {
        toast.success(t("recorded", { kind: t(`kinds.${v.kind}`) }));
        reset(eventFormDefaults(v.kind));
      },
    });

  return (
    <AdminCard id="event-title" title={t("title")} description={t("description")}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        <fieldset>
          <legend className="mb-2 text-xs font-medium text-on-surface-medium">{t("kindLegend")}</legend>
          <div className="flex flex-col gap-2">
            {(["contract", "career"] as const).map((group) => (
              <div key={group} className="flex flex-wrap items-center gap-2">
                <span className="w-14 text-xs font-medium text-on-surface-medium">{t(`groups.${group}`)}</span>
                {EVENT_GROUPS[group].map((k) => (
                  <button
                    key={k}
                    type="button"
                    aria-pressed={kind === k}
                    onClick={() => pick(k)}
                    className={`h-8 cursor-pointer rounded-full border px-3 text-[13px] ${
                      kind === k
                        ? "border-primary bg-primary/15 font-semibold text-primary"
                        : "border-divider font-medium text-on-surface hover:bg-surface-4"
                    }`}
                  >
                    {t(`kinds.${k}`)}
                  </button>
                ))}
              </div>
            ))}
          </div>
        </fieldset>
        <Notice>{t(`help.${kind}`)}</Notice>
        {mutation.isError && (
          <ErrorAlert title={t("rejected")} message={getApiErrorMessage(mutation.error) ?? tc("requestFailed")} />
        )}
        <div className="grid gap-x-3 gap-y-4 sm:grid-cols-2 lg:grid-cols-4">
          {f.team && (
            <Field label={t("fields.team")} htmlFor="e-team" required error={errors.teamId?.message}>
              <SelectInput id="e-team" invalid={!!errors.teamId} {...register("teamId")}>
                <option value="">{t("select")}</option>
                {sortedTeams.map((x) => (
                  <option key={x.teamId} value={x.teamId}>
                    {x.name}
                  </option>
                ))}
              </SelectInput>
            </Field>
          )}
          {f.role && (
            <Field label={t("fields.role")} htmlFor="e-role" required error={errors.role?.message}>
              <SelectInput id="e-role" invalid={!!errors.role} {...register("role")}>
                {ESPORTS_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {tRole(r)}
                  </option>
                ))}
              </SelectInput>
            </Field>
          )}
          {showsPosition({ kind, role }) && (
            <Field
              label={t("fields.position")}
              htmlFor="e-position"
              required={f.position === "playerRequired"}
              hint={f.position === "optional" ? t("hints.positionLoan") : t("hints.position")}
              error={errors.position?.message}
            >
              <SelectInput id="e-position" invalid={!!errors.position} {...register("position")}>
                <option value="">{t("select")}</option>
                {ESPORTS_POSITIONS.map((p) => (
                  <option key={p} value={p}>
                    {tPosition(p)}
                  </option>
                ))}
              </SelectInput>
            </Field>
          )}
          {f.loanContract && (
            <Field
              label={t("fields.loanContract")}
              htmlFor="e-loan"
              required
              hint={loanHint}
              error={errors.loanContractId?.message}
              className="sm:col-span-2"
            >
              <SelectInput id="e-loan" invalid={!!errors.loanContractId} {...register("loanContractId")}>
                <option value="">{t("select")}</option>
                {loans.map((c) => (
                  <option key={c.contractId} value={String(c.contractId)}>
                    {`#${c.contractId} · ${teamName(c.teamId)} · ${dotDate(c.startDate)} – ${dotDate(c.lastDay) ?? ""}`}
                  </option>
                ))}
              </SelectInput>
            </Field>
          )}
          <Field
            label={t("fields.date")}
            htmlFor="e-date"
            required
            hint={t("hints.date")}
            error={errors.date?.message}
          >
            <TextInput id="e-date" type="date" invalid={!!errors.date} {...register("date")} />
          </Field>
          {f.endDate && (
            <Field
              label={t("fields.endDate")}
              htmlFor="e-end"
              required={f.endDate === "required"}
              hint={f.endDate === "required" ? t("hints.endDateLoan") : t("hints.endDateOptional")}
              error={errors.endDate?.message}
            >
              <TextInput id="e-end" type="date" invalid={!!errors.endDate} {...register("endDate")} />
            </Field>
          )}
          {f.reason && (
            <Field label={t("fields.reason")} htmlFor="e-reason">
              <SelectInput id="e-reason" {...register("reason")}>
                <option value="">{t("select")}</option>
                {HIATUS_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {tHiatus(r)}
                  </option>
                ))}
              </SelectInput>
            </Field>
          )}
          {f.sourceUrl && (
            <Field label={t("fields.sourceUrl")} htmlFor="e-source">
              <TextInput id="e-source" type="url" placeholder="https://" {...register("sourceUrl")} />
            </Field>
          )}
          <Field label={t("fields.note")} htmlFor="e-note" className="sm:col-span-2">
            <TextInput id="e-note" placeholder={tc("optionalPlaceholder")} {...register("note")} />
          </Field>
        </div>
        <div className="flex justify-end gap-2">
          <Button
            onClick={() => {
              reset(eventFormDefaults(kind));
              mutation.reset();
            }}
          >
            {t("reset")}
          </Button>
          <Button type="submit" variant="primary" disabled={mutation.isPending}>
            {t("submit")}
          </Button>
        </div>
      </form>
    </AdminCard>
  );
}
