"use client";

import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useTranslations } from "next-intl";
import { disbandTeam, dotDate, useEsportsAdminMutation, type EsportsTeam } from "@/entities/esports";
import { getApiErrorMessage } from "@/shared/api/error";
import { AdminCard, Button, ErrorAlert, Field, TextInput } from "@/shared/ui/admin-form";
import { toast } from "@/shared/ui/toast";
import { createDisbandSchema, type DisbandFormValues } from "../model/teamForm";

/** 해체. 해체일 이후까지 이어지는 계약이 있으면 서버가 거부하고, 그 문구를 그대로 보여준다. 되돌리는 API 는 없다. */
export default function DisbandCard({ team }: Readonly<{ team: EsportsTeam }>) {
  const t = useTranslations("esportsAdmin.team.disband");
  const tc = useTranslations("esportsAdmin.common");
  const tv = useTranslations("esportsAdmin.validation");
  const schema = useMemo(() => createDisbandSchema(tv), [tv]);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<DisbandFormValues>({
    resolver: zodResolver(schema),
    defaultValues: { disbandedAt: team.disbandedAt ?? "" },
  });
  const mutation = useEsportsAdminMutation((v: DisbandFormValues) =>
    disbandTeam(team.teamId, { disbandedAt: v.disbandedAt })
  );

  return (
    <AdminCard id="disband-title" title={t("title")} danger>
      <form
        noValidate
        onSubmit={handleSubmit((v) => mutation.mutate(v, { onSuccess: () => toast.success(t("done")) }))}
        className="flex flex-col gap-4"
      >
        <p className="text-[13px] leading-5 text-on-surface-medium">
          {team.disbandedAt ? t("disbandedOn", { date: dotDate(team.disbandedAt) ?? "" }) : t("description")}
        </p>
        {mutation.isError && (
          <ErrorAlert title={t("rejected")} message={getApiErrorMessage(mutation.error) ?? tc("requestFailed")} />
        )}
        <div className="flex items-end gap-2">
          <Field label={t("date")} htmlFor="disband-date" required error={errors.disbandedAt?.message} className="flex-1">
            <TextInput id="disband-date" type="date" invalid={!!errors.disbandedAt} {...register("disbandedAt")} />
          </Field>
          <Button type="submit" variant="danger" disabled={mutation.isPending} className={errors.disbandedAt ? "mb-5" : ""}>
            {t("submit")}
          </Button>
        </div>
      </form>
    </AdminCard>
  );
}
