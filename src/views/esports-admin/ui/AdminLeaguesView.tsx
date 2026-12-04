"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { useTranslations } from "next-intl";
import { dotDate, useEsportsLeagues, useLeagueSeasons, type EsportsLeague } from "@/entities/esports";
import { LeagueForm, SeasonForm } from "@/features/esports-admin-league";
import { AdminCard, Button, TABLE, TD, TH } from "@/shared/ui/admin-form";
import { Badge, Dash, LoadState } from "./AdminBits";

type Panel = { kind: "edit" } | { kind: "create" };

/** 리그·시즌 관리. 리그 목록 API 는 공개 GET 이고 비활성 리그도 섞여 나온다(그대로 보여준다). */
export default function AdminLeaguesView() {
  const t = useTranslations("esportsAdmin.leagues");
  const ts = useTranslations("esportsAdmin.seasons");
  const tc = useTranslations("esportsAdmin.common");
  const leaguesQuery = useEsportsLeagues();
  const leagues = [...(leaguesQuery.data ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);

  const [pickedId, setPickedId] = useState<string | null>(null);
  const selected = leagues.find((l) => l.leagueId === pickedId) ?? leagues[0];
  const [panel, setPanel] = useState<Panel>({ kind: "edit" });
  const [seasonForm, setSeasonForm] = useState<string | null>(null);

  const seasonsQuery = useLeagueSeasons(selected?.leagueId);
  const seasons = [...(seasonsQuery.data ?? [])].sort((a, b) => a.sortOrder - b.sortOrder);
  const editingSeason = seasons.find((s) => s.seasonId === seasonForm);

  const pick = (league: EsportsLeague) => {
    setPickedId(league.leagueId);
    setPanel({ kind: "edit" });
    setSeasonForm(null);
  };

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_380px]">
      <div className="flex min-w-0 flex-col gap-6">
        <AdminCard
          id="leagues-title"
          title={t("title")}
          description={t("description")}
          flush
          actions={
            <Button
              size="sm"
              variant={panel.kind === "create" ? "selected" : "secondary"}
              aria-pressed={panel.kind === "create"}
              onClick={() => setPanel({ kind: "create" })}
            >
              <Plus aria-hidden="true" className="size-3.5" />
              {t("add")}
            </Button>
          }
        >
          <LoadState query={leaguesQuery} empty={leagues.length === 0} emptyText={t("empty")}>
            <div className="overflow-x-auto">
              <table className={`${TABLE} min-w-[760px]`}>
                <caption className="sr-only">{t("title")}</caption>
                <colgroup>
                  <col className="w-[112px]" />
                  <col />
                  <col className="w-[88px]" />
                  <col className="w-[72px]" />
                  <col className="w-[128px]" />
                  <col className="w-[64px]" />
                  <col className="w-[96px]" />
                  <col className="w-[72px]" />
                </colgroup>
                <thead>
                  <tr>
                    <th scope="col" className={TH}>{t("columns.id")}</th>
                    <th scope="col" className={TH}>{t("columns.name")}</th>
                    <th scope="col" className={TH}>{t("columns.acronym")}</th>
                    <th scope="col" className={TH}>{t("columns.region")}</th>
                    <th scope="col" className={TH}>{t("columns.kind")}</th>
                    <th scope="col" className={`${TH} text-right`}>{t("columns.order")}</th>
                    <th scope="col" className={TH}>{t("columns.status")}</th>
                    <th scope="col" className={TH}><span className="sr-only">{tc("edit")}</span></th>
                  </tr>
                </thead>
                <tbody>
                  {leagues.map((league) => {
                    const isSelected = league.leagueId === selected?.leagueId;
                    return (
                      <tr
                        key={league.leagueId}
                        aria-current={isSelected || undefined}
                        className={isSelected ? "bg-primary/[0.08] shadow-[inset_3px_0_0_var(--color-primary)]" : ""}
                      >
                        <td className={TD}>
                          <button
                            type="button"
                            onClick={() => pick(league)}
                            className={`cursor-pointer font-medium hover:text-primary ${isSelected ? "text-primary" : ""}`}
                          >
                            {league.leagueId}
                          </button>
                        </td>
                        <td className={TD}>{league.name}</td>
                        <td className={TD}>{league.nameAcronym ?? <Dash />}</td>
                        <td className={TD}>{league.region ?? <Dash />}</td>
                        <td className={TD}>
                          <Badge tone={league.international ? "primary" : "muted"}>
                            {league.international ? t("kind.international") : t("kind.regional")}
                          </Badge>
                        </td>
                        <td className={`${TD} text-right`}>{league.sortOrder}</td>
                        <td className={TD}>
                          <Badge tone={league.active ? "success" : "muted"}>
                            {league.active ? tc("active") : tc("inactive")}
                          </Badge>
                        </td>
                        <td className={`${TD} text-right`}>
                          <Button size="sm" variant="text" onClick={() => pick(league)}>
                            {tc("edit")}
                          </Button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </LoadState>
        </AdminCard>

        {selected && (
          <AdminCard
            id="seasons-title"
            title={ts("title", { league: selected.nameAcronym ?? selected.name })}
            description={ts("description")}
            flush
            actions={
              <Button
                size="sm"
                variant={seasonForm === NEW ? "selected" : "secondary"}
                aria-pressed={seasonForm === NEW}
                onClick={() => setSeasonForm(NEW)}
              >
                <Plus aria-hidden="true" className="size-3.5" />
                {ts("add")}
              </Button>
            }
          >
            {seasonForm !== null && (
              <SeasonForm
                key={`${selected.leagueId}-${seasonForm}`}
                leagueId={selected.leagueId}
                season={editingSeason}
                onDone={() => setSeasonForm(null)}
              />
            )}
            <LoadState query={seasonsQuery} empty={seasons.length === 0} emptyText={ts("empty")}>
              <div className="overflow-x-auto">
                <table className={`${TABLE} min-w-[720px]`}>
                  <caption className="sr-only">{ts("title", { league: selected.leagueId })}</caption>
                  <colgroup>
                    <col className="w-[160px]" />
                    <col />
                    <col className="w-[72px]" />
                    <col className="w-[208px]" />
                    <col className="w-[64px]" />
                    <col className="w-[72px]" />
                  </colgroup>
                  <thead>
                    <tr>
                      <th scope="col" className={TH}>{ts("columns.id")}</th>
                      <th scope="col" className={TH}>{ts("columns.name")}</th>
                      <th scope="col" className={TH}>{ts("columns.year")}</th>
                      <th scope="col" className={TH}>{ts("columns.period")}</th>
                      <th scope="col" className={`${TH} text-right`}>{ts("columns.order")}</th>
                      <th scope="col" className={TH}><span className="sr-only">{tc("edit")}</span></th>
                    </tr>
                  </thead>
                  <tbody>
                    {seasons.map((s) => (
                      <tr key={s.seasonId}>
                        <td className={TD}>{s.seasonId}</td>
                        <td className={TD}>{s.name}</td>
                        <td className={TD}>{s.year ?? <Dash />}</td>
                        <td className={`${TD} whitespace-nowrap`}>
                          {dotDate(s.startDate) ?? "…"} – {dotDate(s.endDate) ?? "…"}
                        </td>
                        <td className={`${TD} text-right`}>{s.sortOrder}</td>
                        <td className={`${TD} text-right`}>
                          <Button size="sm" variant="text" onClick={() => setSeasonForm(s.seasonId)}>
                            {tc("edit")}
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </LoadState>
          </AdminCard>
        )}
      </div>

      {(panel.kind === "create" || selected) && (
        <LeagueForm
          key={panel.kind === "create" ? "new" : JSON.stringify(selected)}
          league={panel.kind === "create" ? undefined : selected}
          onDone={(leagueId) => {
            setPickedId(leagueId);
            setPanel({ kind: "edit" });
          }}
          onCancel={() => setPanel({ kind: "edit" })}
        />
      )}
    </div>
  );
}

const NEW = "__new";
