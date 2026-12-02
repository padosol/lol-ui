"use client";

import { Fragment, useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import {
  deleteTeamNameHistory,
  dotDate,
  EsportsImageInput,
  updateTeamNameHistory,
  useEsportsAdminMutation,
  useEsportsImageUploading,
  type EsportsTeamName,
} from "@/entities/esports";
import { getApiErrorMessage, getApiErrorStatus } from "@/shared/api/error";
import {
  AdminCard,
  Button,
  ErrorAlert,
  Field,
  InlineConfirm,
  TABLE,
  TD,
  TH,
  TextInput,
} from "@/shared/ui/admin-form";
import { toast } from "@/shared/ui/toast";
import {
  createPastNameSchema,
  pastNameDefaults,
  toNameHistoryRequest,
  type PastNameFormValues,
} from "../model/teamForm";

/** 지나간 이름. 공개 팀 상세의 pastNames(validFrom 내림차순)를 그대로 쓰고, 그 줄에서 고치거나 지운다. */
export default function PastNamesCard({ teamId, pastNames }: Readonly<{ teamId: string; pastNames: EsportsTeamName[] }>) {
  const t = useTranslations("esportsAdmin.team.pastNames");
  const tc = useTranslations("esportsAdmin.common");
  const [editing, setEditing] = useState<number | null>(null);
  const [confirming, setConfirming] = useState<number | null>(null);
  const remove = useEsportsAdminMutation((historyId: number) => deleteTeamNameHistory(teamId, historyId));

  return (
    <AdminCard id="past-names-title" title={t("title")} description={t("description")} flush>
      {remove.isError && (
        <div className="px-5 pt-4">
          <ErrorAlert title={tc("rejected.delete")} message={getApiErrorMessage(remove.error) ?? tc("requestFailed")} />
        </div>
      )}
      {pastNames.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-on-surface-medium">{t("empty")}</p>
      ) : (
        <div className="overflow-x-auto">
          <table className={`${TABLE} min-w-[600px]`}>
            <caption className="sr-only">{t("title")}</caption>
            <colgroup>
              <col className="w-[208px]" />
              <col />
              <col className="w-[96px]" />
              <col className="w-[144px]" />
            </colgroup>
            <thead>
              <tr>
                <th scope="col" className={TH}>{t("columns.period")}</th>
                <th scope="col" className={TH}>{t("columns.name")}</th>
                <th scope="col" className={TH}>{t("columns.code")}</th>
                <th scope="col" className={TH}><span className="sr-only">{tc("edit")}</span></th>
              </tr>
            </thead>
            <tbody>
              {pastNames.map((h) => (
                <Fragment key={h.historyId}>
                  <tr className={confirming === h.historyId ? "bg-error/[0.06]" : ""}>
                    <td className={`${TD} whitespace-nowrap`}>
                      {dotDate(h.validFrom)} – {dotDate(h.validTo)}
                    </td>
                    <td className={TD}>{h.name}</td>
                    <td className={TD}>{h.teamCode}</td>
                    <td className={`${TD} text-right`}>
                      {confirming === h.historyId ? (
                        <InlineConfirm
                          question={tc("deleteConfirm")}
                          cancelLabel={tc("cancel")}
                          confirmLabel={tc("delete")}
                          pending={remove.isPending}
                          onCancel={() => setConfirming(null)}
                          onConfirm={() =>
                            remove.mutate(h.historyId, {
                              onSuccess: () => {
                                setConfirming(null);
                                toast.success(tc("deleted"));
                              },
                            })
                          }
                        />
                      ) : (
                        <span className="inline-flex gap-1">
                          <Button
                            size="sm"
                            variant={editing === h.historyId ? "selected" : "text"}
                            aria-pressed={editing === h.historyId}
                            onClick={() => setEditing(editing === h.historyId ? null : h.historyId)}
                          >
                            {tc("edit")}
                          </Button>
                          <Button
                            size="sm"
                            variant="dangerText"
                            onClick={() => {
                              remove.reset();
                              setConfirming(h.historyId);
                            }}
                          >
                            {tc("delete")}
                          </Button>
                        </span>
                      )}
                    </td>
                  </tr>
                  {editing === h.historyId && (
                    <tr>
                      <td colSpan={4} className="bg-primary/[0.06] px-3 pb-3">
                        <PastNameForm teamId={teamId} history={h} onDone={() => setEditing(null)} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </AdminCard>
  );
}

function PastNameForm({
  teamId,
  history,
  onDone,
}: Readonly<{
  teamId: string;
  history: EsportsTeamName;
  onDone: () => void;
}>) {
  const t = useTranslations("esportsAdmin.team.pastNames");
  const tf = useTranslations("esportsAdmin.teams.fields");
  const tt = useTranslations("esportsAdmin.teams");
  const tc = useTranslations("esportsAdmin.common");
  const tv = useTranslations("esportsAdmin.validation");
  const schema = useMemo(() => createPastNameSchema(tv), [tv]);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<PastNameFormValues>({ resolver: zodResolver(schema), defaultValues: pastNameDefaults(history) });
  const uploading = useEsportsImageUploading();
  const mutation = useEsportsAdminMutation((v: PastNameFormValues) =>
    updateTeamNameHistory(teamId, history.historyId, toNameHistoryRequest(v))
  );
  const id = (name: string) => `pn-${history.historyId}-${name}`;

  return (
    <form
      noValidate
      aria-label={t("editTitle")}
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
      {mutation.isError && (
        <ErrorAlert
          title={tc("rejected.save")}
          message={getApiErrorMessage(mutation.error) ?? tc("requestFailed")}
          // 팀 코드 중복도 "이미 사용 중인 ID" 문구(409)로 온다.
          detail={getApiErrorStatus(mutation.error) === 409 ? tt("codeDuplicateDetail") : undefined}
        />
      )}
      <div className="grid gap-x-3 gap-y-4 sm:grid-cols-2">
        <Field label={t("validFrom")} htmlFor={id("from")} required error={errors.validFrom?.message}>
          <TextInput id={id("from")} type="date" invalid={!!errors.validFrom} {...register("validFrom")} />
        </Field>
        <Field label={t("validTo")} htmlFor={id("to")} required error={errors.validTo?.message}>
          <TextInput id={id("to")} type="date" invalid={!!errors.validTo} {...register("validTo")} />
        </Field>
        <Field label={tf("name")} htmlFor={id("name")} required error={errors.name?.message}>
          <TextInput id={id("name")} invalid={!!errors.name} {...register("name")} />
        </Field>
        <Field label={tf("teamCode")} htmlFor={id("code")} required error={errors.teamCode?.message}>
          <TextInput id={id("code")} invalid={!!errors.teamCode} {...register("teamCode")} />
        </Field>
        <Field label={tf("nameEng")} htmlFor={id("eng")}>
          <TextInput id={id("eng")} {...register("nameEng")} />
        </Field>
        <Controller
          control={control}
          name="imageUrl"
          render={({ field }) => (
            <Field label={tf("imageUrl")} htmlFor={id("logo")}>
              <EsportsImageInput id={id("logo")} value={field.value} onChange={field.onChange} />
            </Field>
          )}
        />
        <Controller
          control={control}
          name="darkImageUrl"
          render={({ field }) => (
            <Field label={tf("darkImageUrl")} htmlFor={id("logo-dark")}>
              <EsportsImageInput id={id("logo-dark")} dark value={field.value} onChange={field.onChange} />
            </Field>
          )}
        />
        <Field label={t("note")} htmlFor={id("note")} hint={t("noteHint")}>
          <TextInput id={id("note")} placeholder={tc("optionalPlaceholder")} {...register("note")} />
        </Field>
      </div>
      <div className="flex justify-end gap-2">
        <Button size="sm" onClick={onDone}>
          {tc("cancel")}
        </Button>
        <Button size="sm" type="submit" variant="primary" disabled={mutation.isPending || uploading}>
          {tc("save")}
        </Button>
      </div>
    </form>
  );
}
