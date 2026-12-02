"use client";

import { useMemo } from "react";
import { ArrowRight } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  adminEsportsHref,
  indexTeams,
  useEsportsTeams,
  usePersonCareer,
  usePersonContracts,
  usePersonProfile,
} from "@/entities/esports";
import { CareerEventsCard, ContractsCard, EventEntryCard } from "@/features/esports-admin-contract";
import { getApiErrorStatus } from "@/shared/api/error";
import { Link } from "@/shared/i18n/navigation";
import { buttonClass } from "@/shared/ui/admin-form";
import { LoadState } from "./AdminBits";
import { PersonAdminHeader } from "./PersonAdminHeader";
import { PersonTabs } from "./PersonTabs";

/** 인물 계약: 사건 입력 · 계약 원본 정정·삭제 · 커리어 사건 삭제. */
export default function AdminPersonContractsView({ personId }: Readonly<{ personId: string }>) {
  const t = useTranslations("esportsAdmin.person");
  const tl = useTranslations("esportsAdmin.contracts.list");
  const profileQuery = usePersonProfile(personId);
  const contractsQuery = usePersonContracts(personId);
  const careerQuery = usePersonCareer(personId);
  const teamsQuery = useEsportsTeams({ includeDisbanded: true });
  const teams = useMemo(() => teamsQuery.data ?? [], [teamsQuery.data]);
  const teamsById = useMemo(() => indexTeams(teams), [teams]);
  const teamName = (id: string) => teamsById.get(id)?.name ?? id;
  const contracts = [...(contractsQuery.data ?? [])].sort((a, b) => a.startDate.localeCompare(b.startDate));
  const profile = profileQuery.data;

  if (getApiErrorStatus(profileQuery.error) === 404) {
    return (
      <p className="rounded-lg border border-divider bg-surface-1 px-5 py-10 text-center text-sm text-on-surface">
        {t("notFound")}{" "}
        <Link href={adminEsportsHref.persons} className="text-primary hover:underline">
          {t("back")}
        </Link>
      </p>
    );
  }

  const listState = (query: typeof contractsQuery | typeof careerQuery) =>
    query.isPending || query.isError ? (
      <LoadState query={query} empty={false} emptyText="">
        {null}
      </LoadState>
    ) : undefined;

  return (
    <LoadState query={profileQuery} empty={false} emptyText="">
      {profile && (
        <>
          <PersonAdminHeader
            profile={profile}
            teamsById={teamsById}
            tabs={<PersonTabs personId={personId} active="contracts" />}
          />
          <div className="flex flex-col gap-6">
            <EventEntryCard
              personId={personId}
              teams={teams}
              contracts={contracts}
              contractsLoading={contractsQuery.isPending}
            />
            <ContractsCard
              contracts={contracts}
              teamName={teamName}
              loading={listState(contractsQuery)}
              actions={
                <Link href={adminEsportsHref.rosterIssues} className={buttonClass("secondary", "sm")}>
                  <ArrowRight aria-hidden="true" className="size-3.5" />
                  {tl("issuesLink")}
                </Link>
              }
            />
            <CareerEventsCard events={careerQuery.data?.events ?? []} loading={listState(careerQuery)} />
          </div>
        </>
      )}
    </LoadState>
  );
}
