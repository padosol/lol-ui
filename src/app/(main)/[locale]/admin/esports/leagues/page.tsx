import { setRequestLocale } from "next-intl/server";
import { toLocale } from "@/shared/i18n/locale";
import { AdminLeaguesView } from "@/views/esports-admin";

interface Props {
  params: Promise<{ locale: string }>;
}

/** 리그·시즌 관리 — MP-189. 관리자 화면은 CSR 이다(권한 확인은 layout 의 AdminGuard). */
export default async function EsportsAdminLeaguesPage({ params }: Readonly<Props>) {
  const { locale } = await params;
  setRequestLocale(toLocale(locale));
  return <AdminLeaguesView />;
}
