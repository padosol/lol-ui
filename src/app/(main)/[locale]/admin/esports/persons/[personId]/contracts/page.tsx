import { setRequestLocale } from "next-intl/server";
import { toLocale } from "@/shared/i18n/locale";
import { AdminPersonContractsView } from "@/views/esports-admin";

interface Props {
  params: Promise<{ locale: string; personId: string }>;
}

/** 인물 계약 — 사건 입력·계약 정정·사건 삭제(MP-191). */
export default async function EsportsAdminPersonContractsPage({ params }: Readonly<Props>) {
  const { locale, personId } = await params;
  setRequestLocale(toLocale(locale));
  return <AdminPersonContractsView personId={decodeURIComponent(personId)} />;
}
