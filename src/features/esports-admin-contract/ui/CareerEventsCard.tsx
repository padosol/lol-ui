"use client";

import { useState, type ReactNode } from "react";
import { useTranslations } from "next-intl";
import {
  deleteCareerEvent,
  dotDate,
  useEsportsAdminMutation,
  type CareerEvent,
  type CareerEventType,
} from "@/entities/esports";
import { getApiErrorMessage } from "@/shared/api/error";
import { AdminCard, Button, ErrorAlert, InlineConfirm, TABLE, TD, TH } from "@/shared/ui/admin-form";
import { toast } from "@/shared/ui/toast";
import { newestCareerEventsFirst } from "../model/eventForm";

const TONE: Record<CareerEventType, string> = {
  HIATUS: "bg-warning/15 text-warning",
  RETURN: "bg-success/15 text-success",
  UNRETIRE: "bg-success/15 text-success",
  RETIRE: "bg-surface-8 text-on-surface-medium",
};

/** 커리어 사건(은퇴·은퇴 번복·활동 중단·활동 복귀). 관리자 목록 API 가 없어 공개 커리어의 events 를 쓴다. */
export default function CareerEventsCard({ events, loading }: Readonly<{ events: readonly CareerEvent[]; loading?: ReactNode }>) {
  const t = useTranslations("esportsAdmin.contracts.careerEvents");
  const tc = useTranslations("esportsAdmin.common");
  const tEvent = useTranslations("domain.esports.careerEventType");
  const tHiatus = useTranslations("domain.esports.hiatusReason");
  const [confirming, setConfirming] = useState<number | null>(null);
  const remove = useEsportsAdminMutation((eventId: number) => deleteCareerEvent(eventId));
  const sorted = newestCareerEventsFirst(events);
  const dash = <span className="text-on-surface-medium">—</span>;

  return (
    <AdminCard id="career-events-title" title={t("title")} description={t("description")} flush>
      {remove.isError && (
        <div className="px-5 pt-4">
          <ErrorAlert title={tc("rejected.delete")} message={getApiErrorMessage(remove.error) ?? tc("requestFailed")} />
        </div>
      )}
      {loading ??
        (sorted.length === 0 ? (
          <p className="px-5 py-8 text-center text-sm text-on-surface-medium">{t("empty")}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className={`${TABLE} min-w-[768px]`}>
              <caption className="sr-only">{t("title")}</caption>
              <colgroup>
                <col className="w-[112px]" />
                <col className="w-[128px]" />
                <col className="w-[136px]" />
                <col />
                <col className="w-[88px]" />
                <col className="w-[144px]" />
              </colgroup>
              <thead>
                <tr>
                  <th scope="col" className={TH}>{t("columns.date")}</th>
                  <th scope="col" className={TH}>{t("columns.type")}</th>
                  <th scope="col" className={TH}>{t("columns.reason")}</th>
                  <th scope="col" className={TH}>{t("columns.note")}</th>
                  <th scope="col" className={TH}>{t("columns.source")}</th>
                  <th scope="col" className={TH}><span className="sr-only">{tc("delete")}</span></th>
                </tr>
              </thead>
              <tbody>
                {sorted.map((e) => (
                  <tr key={e.eventId} className={confirming === e.eventId ? "bg-error/[0.06]" : ""}>
                    <td className={`${TD} whitespace-nowrap`}>{dotDate(e.eventDate)}</td>
                    <td className={TD}>
                      <span
                        className={`inline-flex h-5 items-center whitespace-nowrap rounded-full px-2 text-xs font-semibold ${TONE[e.eventType]}`}
                      >
                        {tEvent(e.eventType)}
                      </span>
                    </td>
                    <td className={TD}>{e.reason ? tHiatus(e.reason) : dash}</td>
                    <td className={TD}>{e.note ?? dash}</td>
                    <td className={TD}>
                      {e.sourceUrl ? (
                        <a href={e.sourceUrl} target="_blank" rel="noreferrer" className="text-primary hover:underline">
                          {t("sourceLink")}
                        </a>
                      ) : (
                        dash
                      )}
                    </td>
                    <td className={`${TD} text-right`}>
                      {confirming === e.eventId ? (
                        <InlineConfirm
                          question={tc("deleteConfirm")}
                          cancelLabel={tc("cancel")}
                          confirmLabel={tc("delete")}
                          pending={remove.isPending}
                          onCancel={() => setConfirming(null)}
                          onConfirm={() =>
                            remove.mutate(e.eventId, {
                              onSuccess: () => toast.success(tc("deleted")),
                              onSettled: () => setConfirming(null),
                            })
                          }
                        />
                      ) : (
                        <Button
                          size="sm"
                          variant="dangerText"
                          onClick={() => {
                            remove.reset();
                            setConfirming(e.eventId);
                          }}
                        >
                          {tc("delete")}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ))}
    </AdminCard>
  );
}
