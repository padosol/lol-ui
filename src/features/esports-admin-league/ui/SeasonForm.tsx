"use client";

import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import {
  createSeason,
  updateSeason,
  useEsportsAdminMutation,
  type EsportsSeason,
} from "@/entities/esports";
import { getApiErrorMessage } from "@/shared/api/error";
import { Button, ErrorAlert, Field, ReadonlyField, TextInput } from "@/shared/ui/admin-form";
import { toast } from "@/shared/ui/toast";
import {
  createSeasonSchema,
  seasonFormDefaults,
  toCreateSeasonRequest,
  toUpdateSeasonRequest,
  type SeasonFormValues,
} from "../model/leagueForm";

interface SeasonFormProps {
  leagueId: string;
  /** 없으면 새 시즌 등록 */
  season?: EsportsSeason;
  onDone: () => void;
}

/** 시즌 카드 안에서 바로 여는 등록·수정 폼. */
export default function SeasonForm({ leagueId, season, onDone }: Readonly<SeasonFormProps>) {
  const t = useTranslations("esportsAdmin.seasons");
  const tc = useTranslations("esportsAdmin.common");
  const tv = useTranslations("esportsAdmin.validation");
  const mode = season ? "edit" : "create";
  const schema = useMemo(() => createSeasonSchema(tv, mode), [tv, mode]);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<SeasonFormValues>({ resolver: zodResolver(schema), defaultValues: seasonFormDefaults(season) });

  const mutation = useEsportsAdminMutation((v: SeasonFormValues) =>
    season ? updateSeason(season.seasonId, toUpdateSeasonRequest(v)) : createSeason(leagueId, toCreateSeasonRequest(v))
  );

  const onSubmit = (v: SeasonFormValues) =>
    mutation.mutate(v, {
      onSuccess: () => {
        toast.success(season ? tc("saved") : tc("created"));
        onDone();
      },
    });

  const titleId = season ? `season-edit-${season.seasonId}` : "season-new-title";
  return (
    <form
      aria-labelledby={titleId}
      onSubmit={handleSubmit(onSubmit)}
      noValidate
      className="flex flex-col gap-3 border-b border-divider bg-primary/[0.04] px-5 py-4"
    >
      <h3 id={titleId} className="text-sm font-semibold text-on-surface">
        {season ? t("editTitle", { id: season.seasonId }) : t("newTitle")}
      </h3>
      {mutation.isError && (
        <ErrorAlert
          title={season ? tc("rejected.save") : tc("rejected.create")}
          message={getApiErrorMessage(mutation.error) ?? tc("requestFailed")}
        />
      )}
      <div className="grid grid-cols-2 gap-x-3 gap-y-4 md:grid-cols-4">
        {season ? (
          <div className="col-span-2">
            <ReadonlyField label={t("fields.seasonId")} value={season.seasonId} hint={tc("idImmutable")} />
          </div>
        ) : (
          <Field
            label={t("fields.seasonId")}
            htmlFor="season-id"
            required
            hint={tc("idHint")}
            error={errors.seasonId?.message}
            className="col-span-2"
          >
            <TextInput id="season-id" autoComplete="off" invalid={!!errors.seasonId} {...register("seasonId")} />
          </Field>
        )}
        <Field label={t("fields.name")} htmlFor="season-name" required error={errors.name?.message}>
          <TextInput id="season-name" invalid={!!errors.name} {...register("name")} />
        </Field>
        <Field label={t("fields.nameAcronym")} htmlFor="season-acronym">
          <TextInput id="season-acronym" placeholder={tc("optionalPlaceholder")} {...register("nameAcronym")} />
        </Field>
        <Field label={t("fields.year")} htmlFor="season-year" error={errors.year?.message}>
          <TextInput id="season-year" inputMode="numeric" invalid={!!errors.year} {...register("year")} />
        </Field>
        <Field label={t("fields.startDate")} htmlFor="season-start">
          <TextInput id="season-start" type="date" {...register("startDate")} />
        </Field>
        <Field label={t("fields.endDate")} htmlFor="season-end" hint={t("endHint")} error={errors.endDate?.message}>
          <TextInput id="season-end" type="date" invalid={!!errors.endDate} {...register("endDate")} />
        </Field>
        <Field
          label={t("fields.sortOrder")}
          htmlFor="season-order"
          hint={tc("sortOrderHint")}
          error={errors.sortOrder?.message}
        >
          <TextInput id="season-order" inputMode="numeric" invalid={!!errors.sortOrder} {...register("sortOrder")} />
        </Field>
      </div>
      <div className="flex justify-end gap-2">
        <Button onClick={onDone}>{tc("cancel")}</Button>
        <Button type="submit" variant="primary" disabled={mutation.isPending}>
          {season ? tc("save") : tc("register")}
        </Button>
      </div>
    </form>
  );
}
