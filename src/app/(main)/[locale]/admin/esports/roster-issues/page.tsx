import { setRequestLocale } from "next-intl/server";
import { toLocale } from "@/shared/i18n/locale";
import { AdminRosterIssuesView } from "@/views/esports-admin";

interface Props {
  params: Promise<{ locale: string }>;
}

/** 검증 결과 — MP-191. */
export default async function EsportsAdminRosterIssuesPage({ params }: Readonly<Props>) {
  const { locale } = await params;
  setRequestLocale(toLocale(locale));
  return <AdminRosterIssuesView />;
}
