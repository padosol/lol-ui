"use client";

import { useMemo, useState, type ReactNode } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import {
  correctTeamCurrentName,
  dotDate,
  EsportsImageInput,
  renameTeam,
  useEsportsAdminMutation,
  useEsportsImageUploading,
  type EsportsTeam,
} from "@/entities/esports";
import { getApiErrorMessage, getApiErrorStatus } from "@/shared/api/error";
import { AdminCard, Button, ErrorAlert, Field, TextInput } from "@/shared/ui/admin-form";
import { toast } from "@/shared/ui/toast";
import {
  createTeamNameSchema,
  needsPreviousNameFrom,
  teamNameDefaults,
  toCorrectNameRequest,
  toRenameRequest,
  type TeamNameFormValues,
  type TeamNameMode,
} from "../model/teamForm";

/** 현재 이름. 개명은 이력을 남기고(지금 이름은 지나간 이름으로), 오입력 정정은 이력 없이 고친다. */
export default function TeamNameCard({ team }: Readonly<{ team: EsportsTeam }>) {
  const t = useTranslations("esportsAdmin.team.currentName");
  const tf = useTranslations("esportsAdmin.teams.fields");
  const [mode, setMode] = useState<TeamNameMode | null>(null);

  const rows: [string, ReactNode][] = [
    [tf("name"), team.name],
    [tf("nameEng"), team.nameEng ?? "—"],
    [tf("teamCode"), team.teamCode],
    [tf("imageUrl"), <LogoPreview key="logo" url={team.imageUrl} />],
    [tf("darkImageUrl"), <LogoPreview key="logo-dark" url={team.darkImageUrl} dark />],
    [t("nameSince"), dotDate(team.nameSince) ?? "—"],
  ];

  return (
    <AdminCard
      id="team-name-title"
      title={t("title")}
      description={t("description")}
      actions={
        <div className="flex gap-2">
          {(["rename", "correct"] as const).map((m) => (
            <Button
              key={m}
              size="sm"
              variant={mode === m ? "selected" : "secondary"}
              aria-pressed={mode === m}
              onClick={() => setMode(mode === m ? null : m)}
            >
              {t(m)}
            </Button>
          ))}
        </div>
      }
    >
      <dl className="grid grid-cols-[112px_minmax(0,1fr)] gap-x-3 gap-y-2 text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="text-xs leading-5 text-on-surface-medium">{k}</dt>
            <dd className="break-all text-on-surface">{v}</dd>
          </div>
        ))}
      </dl>
      {mode && <TeamNameForm key={mode} team={team} mode={mode} onDone={() => setMode(null)} />}
    </AdminCard>
  );
}

function LogoPreview({ url, dark }: Readonly<{ url: string | null; dark?: boolean }>) {
  if (!url) return "—";
  return (
    <span
      className={`inline-flex size-10 items-center justify-center rounded-md border border-divider p-1 ${
        dark ? "bg-neutral-900" : "bg-surface-2"
      }`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- 관리자 미리보기 */}
      <img src={url} alt="" className="size-full object-contain" />
    </span>
  );
}

function TeamNameForm({ team, mode, onDone }: Readonly<{ team: EsportsTeam; mode: TeamNameMode; onDone: () => void }>) {
  const t = useTranslations("esportsAdmin.team.currentName");
  const tf = useTranslations("esportsAdmin.teams.fields");
  const tt = useTranslations("esportsAdmin.teams");
  const tc = useTranslations("esportsAdmin.common");
  const tv = useTranslations("esportsAdmin.validation");
  const schema = useMemo(() => createTeamNameSchema(tv, mode), [tv, mode]);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<TeamNameFormValues>({ resolver: zodResolver(schema), defaultValues: teamNameDefaults(team) });
  const uploading = useEsportsImageUploading();
  const mutation = useEsportsAdminMutation((v: TeamNameFormValues) =>
    mode === "rename"
      ? renameTeam(team.teamId, toRenameRequest(v))
      : correctTeamCurrentName(team.teamId, toCorrectNameRequest(v))
  );
  const askPreviousFrom = mode === "rename" && needsPreviousNameFrom(team);
  const titleId = `team-${mode}-title`;

  return (
    <form
      aria-labelledby={titleId}
      noValidate
      onSubmit={handleSubmit((v) =>
        mutation.mutate(v, {
          onSuccess: () => {
            toast.success(mode === "rename" ? t("renamed") : t("corrected"));
            onDone();
          },
        })
      )}
      className="mt-4 flex flex-col gap-3 rounded-lg border border-divider bg-surface-2 p-4"
    >
      <div>
        <h3 id={titleId} className="text-sm font-semibold text-on-surface">
          {mode === "rename" ? t("renameTitle") : t("correctTitle")}
        </h3>
        <p className="mt-0.5 text-xs text-on-surface-medium">
          {mode === "rename" ? t("renameHint", { name: team.name }) : t("correctHint")}
        </p>
      </div>
      {mutation.isError && (
        <ErrorAlert
          title={tc("rejected.save")}
          message={getApiErrorMessage(mutation.error) ?? tc("requestFailed")}
          // 팀 코드 중복도 "이미 사용 중인 ID" 문구(409)로 온다.
          detail={getApiErrorStatus(mutation.error) === 409 ? tt("codeDuplicateDetail") : undefined}
        />
      )}
      <div className="grid gap-x-3 gap-y-4 sm:grid-cols-2">
        {mode === "rename" && (
          <Field
            label={t("renamedOn")}
            htmlFor="rn-date"
            required
            hint={t("renamedOnHint")}
            error={errors.renamedOn?.message}
          >
            <TextInput id="rn-date" type="date" invalid={!!errors.renamedOn} {...register("renamedOn")} />
          </Field>
        )}
        <Field label={tf("teamCode")} htmlFor="rn-code" required error={errors.teamCode?.message}>
          <TextInput id="rn-code" invalid={!!errors.teamCode} {...register("teamCode")} />
        </Field>
        <Field label={tf("name")} htmlFor="rn-name" required error={errors.name?.message}>
          <TextInput id="rn-name" invalid={!!errors.name} {...register("name")} />
        </Field>
        <Field label={tf("nameEng")} htmlFor="rn-name-eng">
          <TextInput id="rn-name-eng" {...register("nameEng")} />
        </Field>
        <Controller
          control={control}
          name="imageUrl"
          render={({ field }) => (
            <Field label={tf("imageUrl")} htmlFor="rn-logo">
              <EsportsImageInput id="rn-logo" value={field.value} onChange={field.onChange} />
            </Field>
          )}
        />
        <Controller
          control={control}
          name="darkImageUrl"
          render={({ field }) => (
            <Field label={tf("darkImageUrl")} htmlFor="rn-logo-dark">
              <EsportsImageInput id="rn-logo-dark" dark value={field.value} onChange={field.onChange} />
            </Field>
          )}
        />
        {mode === "correct" && (
          <Field label={t("nameSince")} htmlFor="rn-since">
            <TextInput id="rn-since" type="date" {...register("nameSince")} />
          </Field>
        )}
        {askPreviousFrom && (
          <Field
            label={t("previousNameFrom")}
            htmlFor="rn-prev-from"
            hint={t("previousNameFromHint")}
            error={errors.previousNameFrom?.message}
          >
            <TextInput
              id="rn-prev-from"
              type="date"
              invalid={!!errors.previousNameFrom}
              {...register("previousNameFrom")}
            />
          </Field>
        )}
        {mode === "rename" && (
          <Field label={t("note")} htmlFor="rn-note" className="sm:col-span-2">
            <TextInput id="rn-note" placeholder={tc("optionalPlaceholder")} {...register("note")} />
          </Field>
        )}
      </div>
      <div className="flex justify-end gap-2">
        <Button onClick={onDone}>{tc("cancel")}</Button>
        <Button type="submit" variant="primary" disabled={mutation.isPending || uploading}>
          {mode === "rename" ? t("rename") : tc("save")}
        </Button>
      </div>
    </form>
  );
}
