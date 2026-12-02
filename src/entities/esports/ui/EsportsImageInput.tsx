"use client";

import { useState, type ChangeEvent } from "react";
import { ImageIcon, Loader2, Upload } from "lucide-react";
import { useTranslations } from "next-intl";
import { useIsMutating, useMutation } from "@tanstack/react-query";
import { getApiErrorMessage } from "@/shared/api/error";
import { Button, buttonClass } from "@/shared/ui/admin-form";
import { uploadEsportsImage } from "../api/esportsAdminApi";
import { checkEsportsImageFile, ESPORTS_IMAGE_TYPES } from "../lib/admin";

const UPLOAD_KEY = ["esports", "admin", "image-upload"] as const;

/** 폼 안에서 업로드가 진행 중인지. 저장 버튼을 막아 옛 URL 로 저장되지 않게 한다. */
export function useEsportsImageUploading(): boolean {
  return useIsMutating({ mutationKey: UPLOAD_KEY }) > 0;
}

interface EsportsImageInputProps {
  /** 파일 입력의 id. Field 의 htmlFor 와 같게 둔다 */
  id: string;
  /** 지금 이미지 URL. 비어 있으면 "" */
  value: string;
  onChange: (url: string) => void;
  /** 다크 모드 로고 — 어두운 배경에 미리 보여 준다 */
  dark?: boolean;
  /** 인물 사진은 둥글게 미리 보여 준다 */
  shape?: "logo" | "photo";
  /** Field 가 붙여 주는 안내 문구 연결 */
  "aria-describedby"?: string;
}

/**
 * 로고·인물 사진 업로드. 파일을 고르면 바로 전용 버킷에 올리고, 돌려받은 공개 URL 을 폼 값으로 넣는다.
 * 형식(PNG·JPEG·WebP)과 용량(2MB)은 올리기 전에 먼저 막고, 서버가 거부하면 서버 문구를 그대로 보여 준다.
 */
export function EsportsImageInput({
  id,
  value,
  onChange,
  dark,
  shape = "logo",
  "aria-describedby": describedBy,
}: Readonly<EsportsImageInputProps>) {
  const t = useTranslations("esportsAdmin.image");
  const [problem, setProblem] = useState<string | null>(null);
  const upload = useMutation({
    mutationKey: UPLOAD_KEY,
    mutationFn: uploadEsportsImage,
    onSuccess: (url) => onChange(url),
  });
  const busy = upload.isPending;
  const errorText = problem ?? (upload.isError ? (getApiErrorMessage(upload.error) ?? t("failed")) : null);
  const errorId = `${id}-upload-error`;
  const hintId = `${id}-upload-hint`;

  const onPick = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    // 같은 파일을 다시 골라도 change 가 나도록 비운다
    e.target.value = "";
    if (!file) return;
    const check = checkEsportsImageFile(file);
    if (check) {
      upload.reset();
      setProblem(t(check === "type" ? "errors.type" : "errors.size"));
      return;
    }
    setProblem(null);
    upload.mutate(file);
  };

  const remove = () => {
    upload.reset();
    setProblem(null);
    onChange("");
  };

  let pickLabel = t("choose");
  if (busy) pickLabel = t("uploading");
  else if (value) pickLabel = t("change");

  return (
    <div className="flex items-center gap-3">
      <div
        className={`flex size-16 shrink-0 items-center justify-center overflow-hidden border border-divider ${
          shape === "photo" ? "rounded-full" : "rounded-md"
        } ${dark ? "bg-neutral-900" : "bg-surface-2"}`}
      >
        {value ? (
          // eslint-disable-next-line @next/next/no-img-element -- 관리자 미리보기, 업로드 직후 URL 그대로
          <img
            src={value}
            alt={t("previewAlt")}
            className={`size-full ${shape === "photo" ? "object-cover" : "object-contain p-1.5"}`}
          />
        ) : (
          <ImageIcon aria-hidden="true" className="size-6 text-on-surface-disabled" />
        )}
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <div className="flex flex-wrap items-center gap-2">
          <input
            id={id}
            type="file"
            accept={ESPORTS_IMAGE_TYPES.join(",")}
            className="peer sr-only"
            disabled={busy}
            onChange={onPick}
            aria-describedby={[describedBy, hintId, errorText ? errorId : null].filter(Boolean).join(" ")}
            aria-invalid={errorText ? true : undefined}
          />
          <label
            htmlFor={id}
            className={`${buttonClass("secondary", "sm")} peer-focus-visible:ring-2 peer-focus-visible:ring-primary ${
              busy ? "pointer-events-none opacity-60" : ""
            }`}
          >
            {busy ? (
              <Loader2 aria-hidden="true" className="size-4 animate-spin" />
            ) : (
              <Upload aria-hidden="true" className="size-4" />
            )}
            {pickLabel}
          </label>
          {value && !busy && (
            <Button size="sm" variant="text" onClick={remove}>
              {t("remove")}
            </Button>
          )}
        </div>
        <p id={hintId} className="text-xs text-on-surface-medium">
          {t("hint")}
        </p>
        {errorText && (
          <p id={errorId} role="alert" className="break-keep text-xs text-error">
            {errorText}
          </p>
        )}
      </div>
    </div>
  );
}
