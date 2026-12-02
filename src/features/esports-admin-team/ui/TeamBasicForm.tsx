"use client";

import { useMemo } from "react";
import { useForm } from "react-hook-form";
import { useTranslations } from "next-intl";
import { updateTeam, useEsportsAdminMutation, type EsportsLeague, type EsportsTeam } from "@/entities/esports";
import { getApiErrorMessage } from "@/shared/api/error";
import {
  AdminCard,
  Button,
  ErrorAlert,
  Field,
  Notice,
  ReadonlyField,
  SelectInput,
  TextInput,
} from "@/shared/ui/admin-form";
import { toast } from "@/shared/ui/toast";
import {
  childTeams,
  parentTeamCandidates,
  teamBasicDefaults,
  toUpdateTeamRequest,
  type TeamBasicFormValues,
} from "../model/teamForm";
import { LeagueOptions, TeamOptions } from "./LeagueOptions";

interface TeamBasicFormProps {
  team: EsportsTeam;
  /** 해체한 팀까지 전부 */
  teams: readonly EsportsTeam[];
  leagues: readonly EsportsLeague[];
}

/** 기본 정보: 리그·상위 팀·창단일(PUT 은 이 셋만 받는다). 하위 팀이 있으면 상위 팀을 막는다. */
export default function TeamBasicForm({ team, teams, leagues }: Readonly<TeamBasicFormProps>) {
  const t = useTranslations("esportsAdmin.team.basic");
  const tf = useTranslations("esportsAdmin.teams.fields");
  const tc = useTranslations("esportsAdmin.common");
  const { register, handleSubmit } = useForm<TeamBasicFormValues>({ defaultValues: teamBasicDefaults(team) });
  const mutation = useEsportsAdminMutation((v: TeamBasicFormValues) => updateTeam(team.teamId, toUpdateTeamRequest(v)));

  const children = useMemo(() => childTeams(teams, team.teamId), [teams, team.teamId]);
  const parents = useMemo(
    () => parentTeamCandidates(teams, team.teamId, team.parentTeamId),
    [teams, team.teamId, team.parentTeamId]
  );
  const parentBlocked = children.length > 0;

  return (
    <AdminCard id="team-basic-title" title={t("title")}>
      <form
        onSubmit={handleSubmit((v) =>
          // 하위 팀이 있는 팀은 상위 팀을 가질 수 없다(1단계만) — 막힌 칸의 값과 상관없이 비워서 보낸다.
          mutation.mutate(
            { ...v, parentTeamId: parentBlocked ? "" : (v.parentTeamId ?? "") },
            { onSuccess: () => toast.success(tc("saved")) }
          )
        )}
        className="flex flex-col gap-4"
      >
        {mutation.isError && (
          <ErrorAlert title={tc("rejected.save")} message={getApiErrorMessage(mutation.error) ?? tc("requestFailed")} />
        )}
        <div className="grid gap-x-3 gap-y-4 sm:grid-cols-2">
          <ReadonlyField label={tf("teamId")} value={team.teamId} hint={tc("idImmutable")} />
          <Field label={tf("homeLeagueId")} htmlFor="t-home">
            <SelectInput id="t-home" {...register("homeLeagueId")}>
              <option value="">{tc("none")}</option>
              <LeagueOptions leagues={leagues} />
            </SelectInput>
          </Field>
          <Field
            label={tf("parentTeamId")}
            htmlFor="t-parent"
            warning={parentBlocked ? t("parentBlocked", { names: children.map((c) => c.name).join(", ") }) : undefined}
          >
            <SelectInput id="t-parent" disabled={parentBlocked} {...register("parentTeamId")}>
              <option value="">{tc("none")}</option>
              <TeamOptions teams={parents} />
            </SelectInput>
          </Field>
          <Field label={tf("foundedAt")} htmlFor="t-founded">
            <TextInput id="t-founded" type="date" {...register("foundedAt")} />
          </Field>
        </div>
        <Notice>{t("nameNotice")}</Notice>
        <div className="flex justify-end">
          <Button type="submit" variant="primary" disabled={mutation.isPending}>
            {tc("save")}
          </Button>
        </div>
      </form>
    </AdminCard>
  );
}
