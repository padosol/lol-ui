"use client";

import { useState, type FormEvent } from "react";
import { Plus, Search } from "lucide-react";
import { useLocale, useTranslations } from "next-intl";
import { adminEsportsHref, useAdminPersonSearch } from "@/entities/esports";
import { PersonForm } from "@/features/esports-admin-person";
import { Link, useRouter } from "@/shared/i18n/navigation";
import { AdminCard, Button, TABLE, TD, TH, TextInput } from "@/shared/ui/admin-form";
import { Badge, Dash, LoadState } from "./AdminBits";
import { PersonAvatar, STATUS_TONE, countryName } from "./PersonAdminHeader";

/**
 * 인물 검색·등록. 관리자 목록 API(GET /admin/esports/persons)를 써서
 * 검색어가 없어도 계약·사건 이력이 없는 인물(막 등록한 인물 등)까지 보여 준다.
 */
export default function AdminPersonsView() {
  const t = useTranslations("esportsAdmin.persons");
  const tStatus = useTranslations("domain.esports.personStatus");
  const locale = useLocale();
  const router = useRouter();
  const [input, setInput] = useState("");
  const [q, setQ] = useState("");
  const [page, setPage] = useState(0);
  const [creating, setCreating] = useState(false);
  const query = useAdminPersonSearch({ q: q || undefined, page });
  const data = query.data;
  const rows = data?.content ?? [];

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    setQ(input.trim());
    setPage(0);
  };

  return (
    <div className={`grid items-start gap-6 ${creating ? "lg:grid-cols-[minmax(0,1fr)_380px]" : ""}`}>
      <div className="min-w-0">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <form role="search" onSubmit={onSearch} className="flex flex-wrap items-center gap-2">
            <div className="relative w-96 max-w-full">
              <label htmlFor="person-q" className="sr-only">
                {t("search")}
              </label>
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute left-2.5 top-2.5 size-4 text-on-surface-medium"
              />
              <TextInput
                id="person-q"
                type="search"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder={t("searchPlaceholder")}
                className="pl-8"
              />
            </div>
            <Button type="submit">{t("searchButton")}</Button>
          </form>
          <Button variant={creating ? "selected" : "secondary"} aria-pressed={creating} onClick={() => setCreating(true)}>
            <Plus aria-hidden="true" className="size-4" />
            {t("add")}
          </Button>
        </div>
        <AdminCard
          id="persons-title"
          title={
            q
              ? t("resultTitle", { q, count: data?.totalElements ?? 0 })
              : t("listTitle", { count: data?.totalElements ?? 0 })
          }
          flush
        >
          <LoadState query={query} empty={rows.length === 0} emptyText={t("empty")}>
            <div className="overflow-x-auto">
              <table className={`${TABLE} min-w-[820px]`}>
                <caption className="sr-only">{t("title")}</caption>
                <colgroup>
                  <col />
                  <col className="w-[140px]" />
                  <col className="w-[120px]" />
                  <col className="w-[136px]" />
                  <col className="w-[120px]" />
                  <col className="w-[96px]" />
                </colgroup>
                <thead>
                  <tr>
                    <th scope="col" className={TH}>{t("columns.person")}</th>
                    <th scope="col" className={TH}>{t("columns.id")}</th>
                    <th scope="col" className={TH}>{t("columns.nationality")}</th>
                    <th scope="col" className={TH}>{t("columns.status")}</th>
                    <th scope="col" className={TH}>{t("columns.team")}</th>
                    <th scope="col" className={TH}><span className="sr-only">{t("contracts")}</span></th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((p) => (
                    <tr key={p.personId}>
                      <td className={TD}>
                        <span className="flex min-w-0 items-center gap-2.5">
                          <PersonAvatar name={p.nickName} imageUrl={p.imageUrl} />
                          <span className="min-w-0">
                            <Link
                              href={adminEsportsHref.person(p.personId)}
                              className="block font-semibold text-on-surface hover:text-primary"
                            >
                              {p.nickName}
                            </Link>
                            {p.realName && <span className="block text-xs text-on-surface-medium">{p.realName}</span>}
                          </span>
                        </span>
                      </td>
                      <td className={TD}>{p.personId}</td>
                      <td className={TD}>{countryName(p.nationality, locale) ?? <Dash />}</td>
                      <td className={TD}>
                        {p.status ? (
                          <Badge tone={STATUS_TONE[p.status.status]}>{tStatus(p.status.status)}</Badge>
                        ) : (
                          <span className="text-on-surface-disabled">{t("noHistory")}</span>
                        )}
                      </td>
                      <td className={TD}>{p.teamCode ?? <Dash />}</td>
                      <td className={`${TD} text-right`}>
                        <Link
                          href={adminEsportsHref.personContracts(p.personId)}
                          className="text-sm font-medium text-primary hover:underline"
                        >
                          {t("contracts")}
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {data && data.totalPages > 1 && (
              <div className="flex items-center justify-end gap-2 border-t border-divider px-5 py-3">
                <Button size="sm" disabled={data.isFirst} onClick={() => setPage((n) => Math.max(0, n - 1))}>
                  {t("pager.prev")}
                </Button>
                <span className="text-xs text-on-surface-medium">
                  {t("pager.page", { page: data.page + 1, total: data.totalPages })}
                </span>
                <Button size="sm" disabled={data.isLast} onClick={() => setPage((n) => n + 1)}>
                  {t("pager.next")}
                </Button>
              </div>
            )}
          </LoadState>
        </AdminCard>
      </div>
      {creating && (
        <PersonForm
          onCancel={() => setCreating(false)}
          onDone={(personId) => router.push(adminEsportsHref.person(personId))}
        />
      )}
    </div>
  );
}
