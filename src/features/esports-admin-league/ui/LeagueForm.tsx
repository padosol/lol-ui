"use client";

import { useMemo } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import {
  createLeague,
  EsportsImageInput,
  updateLeague,
  useEsportsAdminMutation,
  useEsportsImageUploading,
  type EsportsLeague,
} from "@/entities/esports";
import { getApiErrorMessage } from "@/shared/api/error";
import {
  AdminCard,
  Button,
  Checkbox,
  ErrorAlert,
  Field,
  ReadonlyField,
  TextInput,
} from "@/shared/ui/admin-form";
import { toast } from "@/shared/ui/toast";
import {
  createLeagueSchema,
  leagueFormDefaults,
  toCreateLeagueRequest,
  toUpdateLeagueRequest,
  type LeagueFormValues,
} from "../model/leagueForm";

interface LeagueFormProps {
  /** 없으면 새 리그 등록 */
  league?: EsportsLeague;
  onDone: (leagueId: string) => void;
  onCancel: () => void;
}

/** 리그 등록·수정 패널. 수정은 전체 덮어쓰기라 모든 칸을 보낸다. */
export default function LeagueForm({ league, onDone, onCancel }: Readonly<LeagueFormProps>) {
  const t = useTranslations("esportsAdmin.leagues");
  const tc = useTranslations("esportsAdmin.common");
  const tv = useTranslations("esportsAdmin.validation");
  const mode = league ? "edit" : "create";
  const schema = useMemo(() => createLeagueSchema(tv, mode), [tv, mode]);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<LeagueFormValues>({ resolver: zodResolver(schema), defaultValues: leagueFormDefaults(league) });
  const uploading = useEsportsImageUploading();

  const mutation = useEsportsAdminMutation((v: LeagueFormValues) =>
    league ? updateLeague(league.leagueId, toUpdateLeagueRequest(v)) : createLeague(toCreateLeagueRequest(v))
  );

  const onSubmit = (v: LeagueFormValues) =>
    mutation.mutate(v, {
      onSuccess: (saved) => {
        toast.success(league ? tc("saved") : tc("created"));
        onDone(saved.leagueId);
      },
    });

  const titleId = league ? "league-edit-title" : "league-new-title";
  return (
    <AdminCard id={titleId} title={league ? t("editTitle") : t("newTitle")} description={league?.leagueId}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        {mutation.isError && (
          <ErrorAlert
            title={league ? tc("rejected.save") : tc("rejected.create")}
            message={getApiErrorMessage(mutation.error) ?? tc("requestFailed")}
          />
        )}
        {league ? (
          <ReadonlyField label={t("fields.leagueId")} value={league.leagueId} hint={tc("idImmutable")} />
        ) : (
          <Field label={t("fields.leagueId")} htmlFor="league-id" required hint={tc("idHint")} error={errors.leagueId?.message}>
            <TextInput id="league-id" autoComplete="off" invalid={!!errors.leagueId} {...register("leagueId")} />
          </Field>
        )}
        <Field label={t("fields.name")} htmlFor="league-name" required error={errors.name?.message}>
          <TextInput id="league-name" invalid={!!errors.name} {...register("name")} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t("fields.nameAcronym")} htmlFor="league-acronym">
            <TextInput id="league-acronym" {...register("nameAcronym")} />
          </Field>
          <Field label={t("fields.region")} htmlFor="league-region">
            <TextInput id="league-region" {...register("region")} />
          </Field>
        </div>
        <Controller
          control={control}
          name="imageUrl"
          render={({ field }) => (
            <Field label={t("fields.imageUrl")} htmlFor="league-logo">
              <EsportsImageInput id="league-logo" value={field.value} onChange={field.onChange} />
            </Field>
          )}
        />
        <Controller
          control={control}
          name="darkImageUrl"
          render={({ field }) => (
            <Field label={t("fields.darkImageUrl")} htmlFor="league-logo-dark" hint={t("darkLogoPlaceholder")}>
              <EsportsImageInput id="league-logo-dark" dark value={field.value} onChange={field.onChange} />
            </Field>
          )}
        />
        <Field
          label={t("fields.sortOrder")}
          htmlFor="league-order"
          hint={tc("sortOrderHint")}
          error={errors.sortOrder?.message}
        >
          <TextInput id="league-order" inputMode="numeric" invalid={!!errors.sortOrder} {...register("sortOrder")} />
        </Field>
        <div className="flex flex-col gap-2">
          <Checkbox id="league-intl" label={t("fields.international")} {...register("international")} />
          <Checkbox id="league-active" label={t("fields.active")} {...register("active")} />
          <p className="text-xs text-on-surface-medium">{t("activeHint")}</p>
        </div>
        <div className="flex justify-end gap-2">
          <Button
            onClick={() => {
              reset();
              mutation.reset();
              onCancel();
            }}
          >
            {tc("cancel")}
          </Button>
          <Button type="submit" variant="primary" disabled={mutation.isPending || uploading}>
            {league ? tc("save") : tc("register")}
          </Button>
        </div>
      </form>
    </AdminCard>
  );
}
