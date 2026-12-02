"use client";

import { useMemo } from "react";
import { useTranslations } from "next-intl";
import { adminEsportsHref, indexTeams, useEsportsTeams, usePersonProfile } from "@/entities/esports";
import { PersonDeleteCard, PersonForm, SummonerLinksCard, type RegionOption } from "@/features/esports-admin-person";
import { AVAILABLE_REGIONS } from "@/features/region-select";
import { getApiErrorStatus } from "@/shared/api/error";
import { Link, useRouter } from "@/shared/i18n/navigation";
import { LoadState } from "./AdminBits";
import { PersonAdminHeader } from "./PersonAdminHeader";
import { PersonTabs } from "./PersonTabs";

/** 인물 기본 정보·소환사 계정·삭제. */
export default function AdminPersonView({ personId }: Readonly<{ personId: string }>) {
  const t = useTranslations("esportsAdmin.person");
  const router = useRouter();
  const profileQuery = usePersonProfile(personId);
  const teamsQuery = useEsportsTeams({ includeDisbanded: true });
  const teamsById = useMemo(() => indexTeams(teamsQuery.data ?? []), [teamsQuery.data]);
  const regions: RegionOption[] = AVAILABLE_REGIONS.map((r) => ({ value: r.value, label: r.subLabel }));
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

  return (
    <LoadState query={profileQuery} empty={false} emptyText="">
      {profile && (
        <>
          <PersonAdminHeader
            profile={profile}
            teamsById={teamsById}
            tabs={<PersonTabs personId={personId} active="basic" />}
          />
          <div className="flex flex-col gap-6">
            <PersonForm
              key={[profile.nickName, profile.realName, profile.realNameEng, profile.birthDate, profile.nationality, profile.imageUrl].join("|")}
              profile={profile}
            />
            <SummonerLinksCard personId={personId} regions={regions} />
            <PersonDeleteCard personId={personId} onDeleted={() => router.replace(adminEsportsHref.persons)} />
          </div>
        </>
      )}
    </LoadState>
  );
}
