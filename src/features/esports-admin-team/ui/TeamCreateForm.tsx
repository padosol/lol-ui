"use client";

import { useMemo } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import {
  createTeam,
  EsportsImageInput,
  useEsportsAdminMutation,
  useEsportsImageUploading,
  type EsportsLeague,
  type EsportsTeam,
} from "@/entities/esports";
import { getApiErrorMessage, getApiErrorStatus } from "@/shared/api/error";
import { AdminCard, Button, ErrorAlert, Field, SelectInput, TextInput } from "@/shared/ui/admin-form";
import { toast } from "@/shared/ui/toast";
import {
  createTeamCreateSchema,
  parentTeamCandidates,
  teamCreateDefaults,
  toCreateTeamRequest,
  type TeamCreateFormValues,
} from "../model/teamForm";
import { LeagueOptions, TeamOptions } from "./LeagueOptions";

interface TeamCreateFormProps {
  teams: readonly EsportsTeam[];
  leagues: readonly EsportsLeague[];
  onDone: (teamId: string) => void;
  onCancel: () => void;
}

/** 팀 등록 패널. LCK 팀과 CL 팀은 따로 등록하고, CL 팀에는 같은 조직의 상위 팀을 고른다. */
export default function TeamCreateForm({ teams, leagues, onDone, onCancel }: Readonly<TeamCreateFormProps>) {
  const t = useTranslations("esportsAdmin.teams");
  const tc = useTranslations("esportsAdmin.common");
  const tv = useTranslations("esportsAdmin.validation");
  const schema = useMemo(() => createTeamCreateSchema(tv), [tv]);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<TeamCreateFormValues>({ resolver: zodResolver(schema), defaultValues: teamCreateDefaults() });
  const uploading = useEsportsImageUploading();
  const mutation = useEsportsAdminMutation((v: TeamCreateFormValues) => createTeam(toCreateTeamRequest(v)));
  const parents = useMemo(() => parentTeamCandidates(teams), [teams]);

  const onSubmit = (v: TeamCreateFormValues) =>
    mutation.mutate(v, {
      onSuccess: (saved) => {
        toast.success(t("created", { name: saved.name }));
        onDone(saved.teamId);
      },
    });

  return (
    <AdminCard id="team-new-title" title={t("newTitle")}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        {mutation.isError && (
          <ErrorAlert
            title={tc("rejected.create")}
            message={getApiErrorMessage(mutation.error) ?? tc("requestFailed")}
            // 409(ESPORTS_ID_DUPLICATED)는 팀 코드 중복에도 같은 문구("이미 사용 중인 ID")로 온다.
            detail={getApiErrorStatus(mutation.error) === 409 ? t("duplicateDetail") : undefined}
          />
        )}
        <Field label={t("fields.teamId")} htmlFor="team-id" required hint={tc("idHint")} error={errors.teamId?.message}>
          <TextInput id="team-id" autoComplete="off" invalid={!!errors.teamId} {...register("teamId")} />
        </Field>
        <Field
          label={t("fields.teamCode")}
          htmlFor="team-code"
          required
          hint={t("teamCodeHint")}
          error={errors.teamCode?.message}
        >
          <TextInput id="team-code" autoComplete="off" invalid={!!errors.teamCode} {...register("teamCode")} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t("fields.name")} htmlFor="team-name" required error={errors.name?.message}>
            <TextInput id="team-name" invalid={!!errors.name} {...register("name")} />
          </Field>
          <Field label={t("fields.nameEng")} htmlFor="team-name-eng">
            <TextInput id="team-name-eng" placeholder={tc("optionalPlaceholder")} {...register("nameEng")} />
          </Field>
        </div>
        <Controller
          control={control}
          name="imageUrl"
          render={({ field }) => (
            <Field label={t("fields.imageUrl")} htmlFor="team-logo">
              <EsportsImageInput id="team-logo" value={field.value} onChange={field.onChange} />
            </Field>
          )}
        />
        <Controller
          control={control}
          name="darkImageUrl"
          render={({ field }) => (
            <Field label={t("fields.darkImageUrl")} htmlFor="team-logo-dark">
              <EsportsImageInput id="team-logo-dark" dark value={field.value} onChange={field.onChange} />
            </Field>
          )}
        />
        <Field label={t("fields.homeLeagueId")} htmlFor="team-home">
          <SelectInput id="team-home" {...register("homeLeagueId")}>
            <option value="">{tc("none")}</option>
            <LeagueOptions leagues={leagues} />
          </SelectInput>
        </Field>
        <Field label={t("fields.parentTeamId")} htmlFor="team-parent" hint={t("parentHint")}>
          <SelectInput id="team-parent" {...register("parentTeamId")}>
            <option value="">{tc("none")}</option>
            <TeamOptions teams={parents} />
          </SelectInput>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t("fields.foundedAt")} htmlFor="team-founded">
            <TextInput id="team-founded" type="date" {...register("foundedAt")} />
          </Field>
          <Field label={t("fields.nameSince")} htmlFor="team-name-since" hint={t("nameSinceHint")}>
            <TextInput id="team-name-since" type="date" {...register("nameSince")} />
          </Field>
        </div>
        <div className="flex justify-end gap-2">
          <Button onClick={onCancel}>{tc("cancel")}</Button>
          <Button type="submit" variant="primary" disabled={mutation.isPending || uploading}>
            {tc("register")}
          </Button>
        </div>
      </form>
    </AdminCard>
  );
}
