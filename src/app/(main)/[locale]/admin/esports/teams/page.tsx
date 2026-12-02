import { setRequestLocale } from "next-intl/server";
import { toLocale } from "@/shared/i18n/locale";
import { AdminTeamsView } from "@/views/esports-admin";

interface Props {
  params: Promise<{ locale: string }>;
}

/** 팀 목록·등록 — MP-189. */
export default async function EsportsAdminTeamsPage({ params }: Readonly<Props>) {
  const { locale } = await params;
  setRequestLocale(toLocale(locale));
  return <AdminTeamsView />;
}
