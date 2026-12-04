import { setRequestLocale } from "next-intl/server";
import { toLocale } from "@/shared/i18n/locale";
import { AdminPersonsView } from "@/views/esports-admin";

interface Props {
  params: Promise<{ locale: string }>;
}

/** 인물 검색·등록 — MP-190. */
export default async function EsportsAdminPersonsPage({ params }: Readonly<Props>) {
  const { locale } = await params;
  setRequestLocale(toLocale(locale));
  return <AdminPersonsView />;
}
