"use client";

import { useMemo } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import {
  createPerson,
  EsportsImageInput,
  updatePerson,
  useEsportsAdminMutation,
  useEsportsImageUploading,
  type PersonProfile,
} from "@/entities/esports";
import { getApiErrorMessage } from "@/shared/api/error";
import { AdminCard, Button, ErrorAlert, Field, ReadonlyField, TextInput } from "@/shared/ui/admin-form";
import { toast } from "@/shared/ui/toast";
import {
  createPersonSchema,
  personFormDefaults,
  toCreatePersonRequest,
  toUpdatePersonRequest,
  type PersonFormValues,
} from "../model/personForm";

interface PersonFormProps {
  /** 없으면 새 인물 등록(오른쪽 패널), 있으면 기본 정보 수정(넓은 카드) */
  profile?: PersonProfile;
  onDone?: (personId: string) => void;
  onCancel?: () => void;
}

/** 인물 등록·기본 정보 수정. 수정은 전체 덮어쓰기다. */
export default function PersonForm({ profile, onDone, onCancel }: Readonly<PersonFormProps>) {
  const t = useTranslations("esportsAdmin.persons");
  const tc = useTranslations("esportsAdmin.common");
  const tv = useTranslations("esportsAdmin.validation");
  const mode = profile ? "edit" : "create";
  const schema = useMemo(() => createPersonSchema(tv, mode), [tv, mode]);
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<PersonFormValues>({ resolver: zodResolver(schema), defaultValues: personFormDefaults(profile) });
  const uploading = useEsportsImageUploading();
  const mutation = useEsportsAdminMutation((v: PersonFormValues) =>
    profile ? updatePerson(profile.personId, toUpdatePersonRequest(v)) : createPerson(toCreatePersonRequest(v))
  );

  const onSubmit = (v: PersonFormValues) =>
    mutation.mutate(v, {
      onSuccess: (saved) => {
        toast.success(profile ? tc("saved") : tc("created"));
        onDone?.(saved.personId);
      },
    });

  const wide = !!profile;
  return (
    <AdminCard id={profile ? "person-basic-title" : "person-new-title"} title={profile ? t("basicTitle") : t("newTitle")}>
      <form onSubmit={handleSubmit(onSubmit)} noValidate className="flex flex-col gap-4">
        {mutation.isError && (
          <ErrorAlert
            title={profile ? tc("rejected.save") : tc("rejected.create")}
            message={getApiErrorMessage(mutation.error) ?? tc("requestFailed")}
          />
        )}
        <div className={`grid gap-x-3 gap-y-4 ${wide ? "sm:grid-cols-2 lg:grid-cols-4" : "grid-cols-2"}`}>
          <div className={wide ? "" : "col-span-2"}>
            {profile ? (
              <ReadonlyField label={t("fields.personId")} value={profile.personId} hint={tc("idImmutable")} />
            ) : (
              <Field
                label={t("fields.personId")}
                htmlFor="p-id"
                required
                hint={tc("idHint")}
                error={errors.personId?.message}
              >
                <TextInput id="p-id" autoComplete="off" invalid={!!errors.personId} {...register("personId")} />
              </Field>
            )}
          </div>
          <Field
            label={t("fields.nickName")}
            htmlFor="p-nick"
            required
            hint={wide ? undefined : t("nickHint")}
            error={errors.nickName?.message}
            className={wide ? "" : "col-span-2"}
          >
            <TextInput id="p-nick" invalid={!!errors.nickName} {...register("nickName")} />
          </Field>
          <Field label={t("fields.realName")} htmlFor="p-real">
            <TextInput id="p-real" placeholder={tc("optionalPlaceholder")} {...register("realName")} />
          </Field>
          <Field label={t("fields.realNameEng")} htmlFor="p-real-eng">
            <TextInput id="p-real-eng" placeholder={tc("optionalPlaceholder")} {...register("realNameEng")} />
          </Field>
          <Field label={t("fields.birthDate")} htmlFor="p-birth">
            <TextInput id="p-birth" type="date" {...register("birthDate")} />
          </Field>
          <Field
            label={t("fields.nationality")}
            htmlFor="p-nat"
            hint={t("nationalityHint")}
            error={errors.nationality?.message}
          >
            <TextInput
              id="p-nat"
              maxLength={2}
              autoComplete="off"
              className="uppercase"
              invalid={!!errors.nationality}
              {...register("nationality")}
            />
          </Field>
          <Controller
            control={control}
            name="imageUrl"
            render={({ field }) => (
              <Field label={t("fields.imageUrl")} htmlFor="p-image" className="col-span-2">
                <EsportsImageInput id="p-image" shape="photo" value={field.value} onChange={field.onChange} />
              </Field>
            )}
          />
        </div>
        <div className="flex justify-end gap-2">
          {onCancel && <Button onClick={onCancel}>{tc("cancel")}</Button>}
          <Button type="submit" variant="primary" disabled={mutation.isPending || uploading}>
            {profile ? tc("save") : tc("register")}
          </Button>
        </div>
        {!profile && <p className="text-xs text-on-surface-medium">{t("afterCreate")}</p>}
      </form>
    </AdminCard>
  );
}
