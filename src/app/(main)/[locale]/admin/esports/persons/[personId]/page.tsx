import { setRequestLocale } from "next-intl/server";
import { toLocale } from "@/shared/i18n/locale";
import { AdminPersonView } from "@/views/esports-admin";

interface Props {
  params: Promise<{ locale: string; personId: string }>;
}

/** 인물 기본 정보·소환사 계정 연결 — MP-190. */
export default async function EsportsAdminPersonPage({ params }: Readonly<Props>) {
  const { locale, personId } = await params;
  setRequestLocale(toLocale(locale));
  return <AdminPersonView personId={decodeURIComponent(personId)} />;
}
