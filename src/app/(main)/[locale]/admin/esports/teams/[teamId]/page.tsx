import { setRequestLocale } from "next-intl/server";
import { toLocale } from "@/shared/i18n/locale";
import { AdminTeamView } from "@/views/esports-admin";

interface Props {
  params: Promise<{ locale: string; teamId: string }>;
}

/** 팀 편집(기본 정보·개명·지나간 이름·해체) — MP-189. */
export default async function EsportsAdminTeamPage({ params }: Readonly<Props>) {
  const { locale, teamId } = await params;
  setRequestLocale(toLocale(locale));
  return <AdminTeamView teamId={decodeURIComponent(teamId)} />;
}
