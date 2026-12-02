"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { deletePerson, useEsportsAdminMutation } from "@/entities/esports";
import { getApiErrorMessage } from "@/shared/api/error";
import { AdminCard, Button, ErrorAlert, InlineConfirm } from "@/shared/ui/admin-form";
import { toast } from "@/shared/ui/toast";

/** 인물 삭제. 계약·사건·소환사 연결이 하나라도 있으면 서버가 409(PERSON_IN_USE)로 거부한다. */
export default function PersonDeleteCard({ personId, onDeleted }: Readonly<{ personId: string; onDeleted: () => void }>) {
  const t = useTranslations("esportsAdmin.persons.delete");
  const tc = useTranslations("esportsAdmin.common");
  const [confirming, setConfirming] = useState(false);
  const mutation = useEsportsAdminMutation(() => deletePerson(personId));

  return (
    <AdminCard id="person-delete-title" title={t("title")} danger>
      <div className="flex flex-col gap-3">
        {mutation.isError && (
          <ErrorAlert title={tc("rejected.delete")} message={getApiErrorMessage(mutation.error) ?? tc("requestFailed")} />
        )}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="text-[13px] leading-5 text-on-surface-medium">{t("description")}</p>
          {confirming ? (
            <InlineConfirm
              question={tc("deleteConfirm")}
              cancelLabel={tc("cancel")}
              confirmLabel={tc("delete")}
              pending={mutation.isPending}
              onCancel={() => setConfirming(false)}
              onConfirm={() =>
                mutation.mutate(undefined, {
                  onSuccess: () => {
                    toast.success(tc("deleted"));
                    onDeleted();
                  },
                  onSettled: () => setConfirming(false),
                })
              }
            />
          ) : (
            <Button
              variant="danger"
              onClick={() => {
                mutation.reset();
                setConfirming(true);
              }}
            >
              {tc("delete")}
            </Button>
          )}
        </div>
      </div>
    </AdminCard>
  );
}
