"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useIsMutating, useMutation, useQueries } from "@tanstack/react-query";
import { UserRound } from "lucide-react";
import { useTranslations } from "next-intl";
import {
  linkSummoner,
  unlinkSummoner,
  useEsportsAdminMutation,
  usePersonSummonerLinks,
  useSummonerPerson,
  type AdminSummonerLink,
} from "@/entities/esports";
import { getSummonerProfile, summonerByPuuidQuery, type SummonerProfile } from "@/entities/summoner";
import { getApiErrorMessage, getApiErrorStatus } from "@/shared/api/error";
import { getProfileIconImageUrl } from "@/shared/lib/profile";
import { useTierName } from "@/shared/lib/useTierName";
import {
  AdminCard,
  Button,
  Checkbox,
  ErrorAlert,
  Field,
  InlineConfirm,
  Notice,
  SelectInput,
  TABLE,
  TD,
  TH,
  TextInput,
} from "@/shared/ui/admin-form";
import { toast } from "@/shared/ui/toast";
import {
  mainSwitchSteps,
  riotIdPath,
  sortSummonerLinks,
  tierText,
  type SummonerLinkStep,
} from "../model/personForm";

export interface RegionOption {
  value: string;
  label: string;
}

type LinkVars = SummonerLinkStep;

const linksMutationKey = (personId: string) => ["esports", "admin", "summoner-links", personId] as const;

/** 차례로 보낸다. 중간에 실패하면 멈추고, 무효화는 완료 시점(onSettled)이라 목록이 실제 상태로 다시 그려진다. */
function runSteps(personId: string, steps: SummonerLinkStep[]) {
  return steps.reduce<Promise<unknown>>(
    (prev, step) =>
      prev.then(() => linkSummoner(personId, step.puuid, { main: step.main, visible: step.visible, note: step.note })),
    Promise.resolve(undefined)
  );
}

/**
 * 소환사 계정 연결. lol-server 는 puuid 만 받으므로 Riot ID → puuid 는 lol-repository 로 찾고,
 * 목록의 Riot ID·티어도 lol-repository 에서 받는다(저장된 소환사가 없으면 "소환사 정보 없음").
 * puuid 는 Riot API 키(환경)마다 다르니 환경마다 Riot ID 로 다시 찾는다.
 */
export default function SummonerLinksCard({ personId, regions }: Readonly<{ personId: string; regions: RegionOption[] }>) {
  const t = useTranslations("esportsAdmin.summoners");
  const tc = useTranslations("esportsAdmin.common");
  const linksQuery = usePersonSummonerLinks(personId);
  const links = sortSummonerLinks(linksQuery.data ?? []);
  const summoners = useQueries({ queries: links.map((l) => summonerByPuuidQuery(l.puuid)) });

  const key = linksMutationKey(personId);
  const save = useEsportsAdminMutation(
    (v: LinkVars) => linkSummoner(personId, v.puuid, { main: v.main, visible: v.visible, note: v.note }),
    key
  );
  const unlink = useEsportsAdminMutation((puuid: string) => unlinkSummoner(personId, puuid), key);
  const setMain = useEsportsAdminMutation(
    (target: AdminSummonerLink) =>
      runSteps(personId, mainSwitchSteps(links, { ...target, main: true }, false)),
    key
  );
  // 검색 쪽 연결과 줄 동작이 겹치면 대표가 둘이 되거나 없어질 수 있다 → 하나라도 진행 중이면 모두 막는다.
  const busy = useIsMutating({ mutationKey: key }) > 0;
  const rowError = [save, unlink, setMain].find((m) => m.isError)?.error;

  let listBody: ReactNode;
  if (linksQuery.isPending) {
    listBody = (
      <p className="px-5 py-8 text-center text-sm text-on-surface-medium">{tc("loading")}</p>
    );
  } else if (linksQuery.isError) {
    listBody = (
      <div role="alert" className="flex flex-col items-center gap-2 px-5 py-8">
        <p className="text-sm text-on-surface">{tc("loadFailed")}</p>
        <Button size="sm" onClick={() => linksQuery.refetch()}>
          {tc("retry")}
        </Button>
      </div>
    );
  } else if (links.length === 0) {
    listBody = (
      <p className="px-5 py-8 text-center text-sm text-on-surface-medium">{t("empty")}</p>
    );
  } else {
    listBody = (
      <div className="overflow-x-auto">
        <table className={`${TABLE} min-w-[980px]`}>
          <caption className="sr-only">{t("listCaption")}</caption>
          <colgroup>
            <col />
            <col className="w-[176px]" />
            <col className="w-[112px]" />
            <col className="w-[96px]" />
            <col className="w-[256px]" />
            <col className="w-[144px]" />
          </colgroup>
          <thead>
            <tr>
              <th scope="col" className={TH}>{t("columns.account")}</th>
              <th scope="col" className={TH}>{t("columns.tier")}</th>
              <th scope="col" className={TH}>{t("columns.main")}</th>
              <th scope="col" className={TH}>{t("columns.visible")}</th>
              <th scope="col" className={TH}>{t("columns.note")}</th>
              <th scope="col" className={TH}><span className="sr-only">{t("unlink")}</span></th>
            </tr>
          </thead>
          <tbody>
            {links.map((link, i) => (
              <LinkRow
                key={`${link.puuid}-${link.note ?? ""}`}
                link={link}
                summoner={summoners[i]?.data}
                summonerPending={summoners[i]?.isPending ?? false}
                summonerFailed={summoners[i]?.isError ?? false}
                busy={busy}
                onSave={(v) => {
                  unlink.reset();
                  setMain.reset();
                  save.mutate(v, { onSuccess: () => toast.success(tc("saved")) });
                }}
                onMain={() => {
                  save.reset();
                  unlink.reset();
                  setMain.mutate(link, { onSuccess: () => toast.success(tc("saved")) });
                }}
                onUnlink={(done) => {
                  save.reset();
                  setMain.reset();
                  unlink.mutate(link.puuid, {
                    onSuccess: () => toast.success(t("unlinked")),
                    onSettled: done,
                  });
                }}
              />
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <AdminCard
      id="summoners-title"
      title={t("title", { count: links.length })}
      description={t("description")}
      flush
    >
      <SummonerSearch personId={personId} regions={regions} links={links} />
      {rowError && (
        <div className="px-5 pt-4">
          <ErrorAlert title={tc("rejected.save")} message={getApiErrorMessage(rowError) ?? tc("requestFailed")} />
        </div>
      )}
      {listBody}
    </AdminCard>
  );
}

function SummonerIcon({ profile, size = 28 }: Readonly<{ profile?: SummonerProfile | null; size?: number }>) {
  if (profile) {
    return (
      // eslint-disable-next-line @next/next/no-img-element -- 정적 이미지 호스트의 아이콘
      <img
        src={getProfileIconImageUrl(profile.profileIconId)}
        alt=""
        width={size}
        height={size}
        className="shrink-0 rounded-md"
      />
    );
  }
  return (
    <span
      aria-hidden="true"
      style={{ width: size, height: size }}
      className="inline-flex shrink-0 items-center justify-center rounded-md bg-surface-8 text-on-surface-disabled"
    >
      <UserRound className="size-4" />
    </span>
  );
}

function RiotId({ profile }: Readonly<{ profile: SummonerProfile }>) {
  return (
    <span className="font-semibold text-on-surface">
      {profile.gameName}
      <span className="text-on-surface-medium">#{profile.tagLine}</span>
    </span>
  );
}

function LinkRow({
  link,
  summoner,
  summonerPending,
  summonerFailed,
  busy,
  onSave,
  onMain,
  onUnlink,
}: Readonly<{
  link: AdminSummonerLink;
  summoner: SummonerProfile | null | undefined;
  summonerPending: boolean;
  /** 404 가 아닌 실패(404 는 data=null 로 온다) */
  summonerFailed: boolean;
  busy: boolean;
  onSave: (v: LinkVars) => void;
  onMain: () => void;
  onUnlink: (done: () => void) => void;
}>) {
  const t = useTranslations("esportsAdmin.summoners");
  const tc = useTranslations("esportsAdmin.common");
  const tierName = useTierName();
  const [note, setNote] = useState(link.note ?? "");
  const [confirming, setConfirming] = useState(false);
  const noteChanged = note.trim() !== (link.note ?? "");
  const id = link.puuid.slice(0, 12);
  const tier = summoner ? tierText(summoner, tierName) : null;
  let unknownLabel = t("unknown");
  if (summonerPending) unknownLabel = tc("loading");
  else if (summonerFailed) unknownLabel = t("lookupFailed");

  return (
    <tr className={confirming ? "bg-error/[0.06]" : ""}>
      <td className={TD}>
        <span className="flex min-w-0 items-center gap-2.5">
          <SummonerIcon profile={summoner} />
          {summoner ? (
            <RiotId profile={summoner} />
          ) : (
            <span className="min-w-0">
              <span className="block text-on-surface-medium">{unknownLabel}</span>
              <span className="block text-xs text-on-surface-medium">
                puuid {link.puuid.slice(0, 4)}…{link.puuid.slice(-3)}
              </span>
            </span>
          )}
        </span>
      </td>
      <td className={`${TD} whitespace-nowrap`}>{tier ?? <span className="text-on-surface-medium">—</span>}</td>
      <td className={TD}>
        {link.main ? (
          <span className="inline-flex h-5 items-center rounded-full bg-primary/15 px-2 text-xs font-semibold text-primary">
            {t("main")}
          </span>
        ) : (
          <Button size="sm" variant="text" disabled={busy} onClick={onMain}>
            {t("makeMain")}
          </Button>
        )}
      </td>
      <td className={TD}>
        <Checkbox
          id={`vis-${id}`}
          small
          label={t("visible")}
          checked={link.visible}
          disabled={busy}
          onChange={(e) => onSave({ puuid: link.puuid, main: link.main, visible: e.target.checked, note: link.note })}
        />
      </td>
      <td className={TD}>
        <span className="flex items-center gap-1.5">
          <label htmlFor={`note-${id}`} className="sr-only">
            {t("columns.note")}
          </label>
          <TextInput
            id={`note-${id}`}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder={t("notePlaceholder")}
            className="h-[30px] w-40"
          />
          {noteChanged && (
            <Button
              size="sm"
              disabled={busy}
              onClick={() =>
                onSave({ puuid: link.puuid, main: link.main, visible: link.visible, note: note.trim() || null })
              }
            >
              {tc("save")}
            </Button>
          )}
        </span>
      </td>
      <td className={`${TD} text-right`}>
        {confirming ? (
          <InlineConfirm
            question={t("unlinkConfirm")}
            cancelLabel={tc("cancel")}
            confirmLabel={t("unlink")}
            pending={busy}
            onCancel={() => setConfirming(false)}
            onConfirm={() => onUnlink(() => setConfirming(false))}
          />
        ) : (
          <Button size="sm" variant="dangerText" disabled={busy} onClick={() => setConfirming(true)}>
            {t("unlink")}
          </Button>
        )}
      </td>
    </tr>
  );
}

function SummonerSearch({
  personId,
  regions,
  links,
}: Readonly<{
  personId: string;
  regions: RegionOption[];
  links: AdminSummonerLink[];
}>) {
  const t = useTranslations("esportsAdmin.summoners");
  const tc = useTranslations("esportsAdmin.common");
  const tierName = useTierName();
  const [riotId, setRiotId] = useState("");
  const [region, setRegion] = useState(regions[0]?.value ?? "kr");
  const [inputError, setInputError] = useState<string | null>(null);
  const [main, setMain] = useState(false);
  const [visible, setVisible] = useState(true);
  const [note, setNote] = useState("");

  const lookup = useMutation({
    mutationFn: (v: { path: string; region: string }) => getSummonerProfile(v.path, v.region),
  });
  const key = linksMutationKey(personId);
  const link = useEsportsAdminMutation((v: LinkVars) => runSteps(personId, mainSwitchSteps(links, v, true)), key);
  const busy = useIsMutating({ mutationKey: key }) > 0;
  const found = lookup.data;
  const conflict = getApiErrorStatus(link.error) === 409 ? found?.puuid : undefined;
  const owner = useSummonerPerson(conflict);
  let conflictDetail: string | undefined;
  if (conflict) conflictDetail = owner.data ? t("linkedTo", { name: owner.data.nickName }) : t("linkedToHidden");

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    const path = riotIdPath(riotId);
    if (!path) {
      setInputError(t("riotIdInvalid"));
      return;
    }
    setInputError(null);
    link.reset();
    lookup.mutate({ path, region });
  };

  const alreadyLinked = found ? links.some((l) => l.puuid === found.puuid) : false;
  const foundTier = found ? tierText(found, tierName) : null;
  const regionLabel = regions.find((r) => r.value === region)?.label ?? region;

  return (
    <div className="border-b border-divider px-5 py-4">
      <form onSubmit={onSearch} noValidate className="flex flex-wrap items-end gap-2">
        <Field label={t("region")} htmlFor="s-region" className="w-28">
          <SelectInput id="s-region" value={region} onChange={(e) => setRegion(e.target.value)}>
            {regions.map((r) => (
              <option key={r.value} value={r.value}>
                {r.label}
              </option>
            ))}
          </SelectInput>
        </Field>
        <Field label={t("riotId")} htmlFor="s-riot-id" className="w-80 max-w-full">
          <TextInput
            id="s-riot-id"
            value={riotId}
            onChange={(e) => setRiotId(e.target.value)}
            placeholder={t("riotIdPlaceholder")}
            invalid={!!inputError}
          />
        </Field>
        <Button type="submit" disabled={lookup.isPending}>
          {t("find")}
        </Button>
      </form>
      <p className={`mt-1 text-xs ${inputError ? "text-error" : "text-on-surface-medium"}`} role={inputError ? "alert" : undefined}>
        {inputError ?? t("riotIdHint")}
      </p>

      {lookup.isError && (
        <div className="mt-3">
          <ErrorAlert
            title={t("notFoundTitle")}
            message={
              getApiErrorStatus(lookup.error) === 404
                ? t("notFound")
                : (getApiErrorMessage(lookup.error) ?? tc("requestFailed"))
            }
          />
        </div>
      )}

      {found && (
        <div className="mt-3 flex flex-col gap-3 rounded-lg border border-primary bg-primary/[0.06] p-3">
          {link.isError && (
            <ErrorAlert
              title={t("linkRejected")}
              message={getApiErrorMessage(link.error) ?? tc("requestFailed")}
              detail={conflictDetail}
            />
          )}
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
            <div className="flex min-w-0 flex-[1_1_220px] items-center gap-2.5">
              <SummonerIcon profile={found} size={36} />
              <div className="min-w-0">
                <RiotId profile={found} />
                <p className="text-xs text-on-surface-medium">
                  {[regionLabel, foundTier, t("level", { level: found.summonerLevel })].filter(Boolean).join(" · ")}
                </p>
              </div>
            </div>
            {alreadyLinked ? (
              <Notice>{t("alreadyLinked")}</Notice>
            ) : (
              <>
                <Checkbox id="f-main" small label={t("main")} checked={main} onChange={(e) => setMain(e.target.checked)} />
                <Checkbox
                  id="f-visible"
                  small
                  label={t("visible")}
                  checked={visible}
                  onChange={(e) => setVisible(e.target.checked)}
                />
                <div className="flex-[1_1_180px]">
                  <label htmlFor="f-note" className="sr-only">
                    {t("columns.note")}
                  </label>
                  <TextInput
                    id="f-note"
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                    placeholder={t("notePlaceholder")}
                    className="h-[30px]"
                  />
                </div>
                <Button
                  size="sm"
                  variant="primary"
                  disabled={busy}
                  onClick={() =>
                    link.mutate(
                      { puuid: found.puuid, main, visible, note: note.trim() || null },
                      {
                        onSuccess: () => {
                          toast.success(t("linked"));
                          lookup.reset();
                          setRiotId("");
                          setMain(false);
                          setVisible(true);
                          setNote("");
                        },
                      }
                    )
                  }
                >
                  {t("link")}
                </Button>
              </>
            )}
          </div>
          {main && !alreadyLinked && <p className="text-xs text-on-surface-medium">{t("mainHint")}</p>}
        </div>
      )}
    </div>
  );
}
