import { cloneElement, isValidElement, type ComponentProps, type ReactElement, type ReactNode } from "react";
import { AlertCircle, ChevronDown, Info, Lock } from "lucide-react";

/**
 * 관리자 화면용 단순 폼 부품. 문구는 모두 호출부가 번역해서 넘긴다.
 * 입력값은 react-hook-form 의 register 결과를 그대로 펼쳐 넣는다(ref 는 React 19 에서 prop 으로 전달된다).
 */

const CONTROL =
  "block h-9 w-full min-w-0 rounded-md border bg-surface-2 px-2.5 text-sm text-on-surface " +
  "placeholder:text-on-surface-disabled focus:outline-none focus:ring-2 focus:ring-primary/50 " +
  "disabled:cursor-not-allowed disabled:bg-transparent disabled:text-on-surface-disabled " +
  "[.theme-dark_&]:[color-scheme:dark]";

function controlClass(invalid: boolean | undefined, extra = "") {
  return `${CONTROL} ${invalid ? "border-error" : "border-divider"} ${extra}`;
}

/** 안내 문구 색: 오류 > 경고 > 일반 안내 순. */
function descTone(error: string | undefined, warning: ReactNode) {
  if (error) return "text-error";
  if (warning) return "text-warning";
  return "text-on-surface-medium";
}

interface FieldProps {
  label: ReactNode;
  htmlFor: string;
  required?: boolean;
  hint?: ReactNode;
  /** 있으면 hint 대신 빨간 글씨로 보인다 */
  error?: string;
  /** 경고 톤 안내(예: 막힌 이유) */
  warning?: ReactNode;
  className?: string;
  children: ReactNode;
}

export function Field({ label, htmlFor, required, hint, error, warning, className = "", children }: Readonly<FieldProps>) {
  const describedBy = error || warning || hint ? `${htmlFor}-desc` : undefined;
  return (
    <div className={`min-w-0 ${className}`}>
      <label htmlFor={htmlFor} className="mb-1 block text-xs font-medium text-on-surface-medium">
        {label}
        {required && (
          <span aria-hidden="true" className="text-primary">
            {" *"}
          </span>
        )}
      </label>
      {/* 안내·오류 문구와 필수 여부를 입력에 연결한다(화면 낭독기). 자식은 TextInput·SelectInput 하나다. */}
      {isValidElement(children)
        ? cloneElement(children as ReactElement<Record<string, unknown>>, {
            "aria-describedby": describedBy,
            "aria-required": required || undefined,
          })
        : children}
      {describedBy && (
        <p
          id={describedBy}
          role={error ? "alert" : undefined}
          className={`mt-1 break-keep text-xs ${descTone(error, warning)}`}
        >
          {error ?? warning ?? hint}
        </p>
      )}
    </div>
  );
}

type InputProps = ComponentProps<"input"> & { invalid?: boolean };

export function TextInput({ invalid, className, ...props }: InputProps) {
  return <input aria-invalid={invalid || undefined} className={controlClass(invalid, className)} {...props} />;
}

type SelectProps = ComponentProps<"select"> & { invalid?: boolean };

export function SelectInput({ invalid, className, children, ...props }: SelectProps) {
  return (
    <div className={`relative min-w-0 ${className ?? ""}`}>
      <select
        aria-invalid={invalid || undefined}
        className={controlClass(invalid, "cursor-pointer appearance-none pr-8")}
        {...props}
      >
        {children}
      </select>
      <ChevronDown
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 top-2.5 size-4 text-on-surface-medium"
      />
    </div>
  );
}

type CheckboxProps = Omit<ComponentProps<"input">, "type"> & { label: ReactNode; small?: boolean };

export function Checkbox({ label, small, id, className = "", ...props }: CheckboxProps) {
  return (
    <label
      htmlFor={id}
      className={`inline-flex cursor-pointer items-center gap-2 whitespace-nowrap text-on-surface ${small ? "text-[13px]" : "text-sm"} ${className}`}
    >
      <input id={id} type="checkbox" className="size-4 cursor-pointer accent-primary" {...props} />
      {label}
    </label>
  );
}

/** 잠긴 값(등록 후 바꿀 수 없는 ID 등). */
export function ReadonlyField({ label, value, hint }: Readonly<{ label: ReactNode; value: ReactNode; hint?: ReactNode }>) {
  return (
    <div className="min-w-0">
      <span className="mb-1 block text-xs font-medium text-on-surface-medium">{label}</span>
      <div className="flex h-9 items-center gap-1.5 rounded-md border border-dashed border-divider px-2.5 text-sm text-on-surface-medium">
        <Lock aria-hidden="true" className="size-3.5 text-on-surface-disabled" />
        <span className="truncate">{value}</span>
      </div>
      {hint && <p className="mt-1 text-xs text-on-surface-medium">{hint}</p>}
    </div>
  );
}

export type ButtonVariant = "primary" | "secondary" | "selected" | "text" | "danger" | "dangerSolid" | "dangerText";

const VARIANT: Record<ButtonVariant, string> = {
  primary: "border border-primary bg-primary text-on-primary hover:opacity-90",
  secondary: "border border-divider text-on-surface hover:bg-surface-4",
  selected: "border border-primary bg-primary/15 text-primary",
  text: "border border-transparent px-1.5 text-primary hover:underline",
  danger: "border border-error/60 text-error hover:bg-error/10",
  dangerSolid: "border border-error bg-error text-on-primary hover:opacity-90",
  dangerText: "border border-transparent px-1.5 text-error hover:underline",
};

export function buttonClass(variant: ButtonVariant = "secondary", size: "sm" | "md" = "md"): string {
  const sizing = size === "sm" ? "h-[30px] px-2.5 text-[13px]" : "h-9 px-3.5 text-sm";
  return (
    `inline-flex shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-md font-semibold ` +
    `disabled:cursor-not-allowed disabled:opacity-50 ${sizing} ${VARIANT[variant]}`
  );
}

type ButtonProps = ComponentProps<"button"> & { variant?: ButtonVariant; size?: "sm" | "md" };

export function Button({ variant = "secondary", size = "md", className = "", type = "button", ...props }: ButtonProps) {
  return <button type={type} className={`${buttonClass(variant, size)} ${className}`} {...props} />;
}

/** 서버가 거부했을 때. message 는 서버 문구를 그대로 넣는다. */
export function ErrorAlert({ title, message, detail }: Readonly<{ title: ReactNode; message: ReactNode; detail?: ReactNode }>) {
  return (
    <div role="alert" className="flex gap-2.5 rounded-md border border-error/45 bg-error/10 px-3 py-2.5">
      <AlertCircle aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-error" />
      <div className="min-w-0 text-[13px] leading-[18px]">
        <p className="font-semibold text-error">{title}</p>
        <p className="mt-0.5 text-on-surface">{message}</p>
        {detail && <p className="mt-0.5 text-xs text-on-surface-medium">{detail}</p>}
      </div>
    </div>
  );
}

export function Notice({ children, tone = "info" }: Readonly<{ children: ReactNode; tone?: "info" | "warning" }>) {
  const Icon = tone === "warning" ? AlertCircle : Info;
  return (
    <p
      className={`flex gap-2 rounded-md px-3 py-2 text-xs leading-[18px] text-on-surface ${tone === "warning" ? "bg-warning/10" : "bg-surface-2"}`}
    >
      <Icon aria-hidden="true" className={`mt-px size-3.5 shrink-0 ${tone === "warning" ? "text-warning" : "text-on-surface-medium"}`} />
      <span>{children}</span>
    </p>
  );
}

interface AdminCardProps {
  id: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  danger?: boolean;
  /** 본문 여백 없이(표를 바로 넣을 때) */
  flush?: boolean;
  children: ReactNode;
}

export function AdminCard({ id, title, description, actions, danger, flush, children }: Readonly<AdminCardProps>) {
  return (
    <section
      aria-labelledby={id}
      className={`min-w-0 overflow-hidden rounded-lg border bg-surface-1 ${danger ? "border-error/45" : "border-divider"}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-divider px-5 py-3.5">
        <div className="min-w-0">
          <h2 id={id} className={`text-base font-bold ${danger ? "text-error" : "text-on-surface"}`}>
            {title}
          </h2>
          {description && <p className="mt-0.5 text-xs text-on-surface-medium">{description}</p>}
        </div>
        {actions}
      </div>
      <div className={flush ? "" : "p-5"}>{children}</div>
    </section>
  );
}

/** 그 줄에서 바로 묻는 삭제 확인. */
export function InlineConfirm({
  question,
  cancelLabel,
  confirmLabel,
  onCancel,
  onConfirm,
  pending,
}: Readonly<{
  question: ReactNode;
  cancelLabel: ReactNode;
  confirmLabel: ReactNode;
  onCancel: () => void;
  onConfirm: () => void;
  pending?: boolean;
}>) {
  return (
    // 좁은 고정 칸(표의 작업 칸)에서는 질문이 윗줄, 버튼이 아랫줄로 접힌다
    <span className="inline-flex flex-wrap items-center justify-end gap-1.5">
      <span className="whitespace-nowrap text-xs text-error">{question}</span>
      <Button size="sm" onClick={onCancel} disabled={pending}>
        {cancelLabel}
      </Button>
      <Button size="sm" variant="dangerSolid" onClick={onConfirm} disabled={pending}>
        {confirmLabel}
      </Button>
    </span>
  );
}

/** 표 공통 클래스. */
/**
 * relative: 표 안의 sr-only(absolute) 글자가 가로 스크롤 상자 밖으로 빠져 문서 폭을 늘리지 않게 한다.
 * table-fixed: 칸 너비는 표마다 <colgroup> 으로 정한다 — 내용 길이로 정하면 검색·페이지를 넘길 때마다 칸이 움직인다.
 * 표마다 min-w-[…] 를 함께 줘, 좁은 화면에서는 칸을 줄이지 않고 가로로 스크롤한다.
 */
export const TABLE = "relative w-full table-fixed border-collapse text-sm tabular-nums";
export const TH = "whitespace-nowrap bg-surface-2 px-3 py-2 text-left text-xs font-medium text-on-surface-medium";
/** 고정 칸을 넘는 긴 ID·이름은 칸 안에서 줄을 바꾼다(옆 칸으로 넘치지 않게). */
export const TD = "border-t border-divider px-3 py-2.5 align-middle text-on-surface [overflow-wrap:anywhere]";

export interface AdminTableColumn {
  /** 칸 식별자(React key). */
  id: string;
  label: ReactNode;
  /** 칸 너비 클래스(예: w-[88px]). 비우면 남는 폭을 가져간다. */
  width?: string;
  /** 작업 칸처럼 제목을 화면 낭독기에만 들려줄 때 */
  srOnly?: boolean;
}

/** 표 머리: <colgroup> 으로 칸 너비를 고정하고(TABLE 의 table-fixed 와 짝), 같은 순서로 제목 줄을 그린다. */
export function AdminTableHead({ columns }: Readonly<{ columns: readonly AdminTableColumn[] }>) {
  return (
    <>
      <colgroup>
        {columns.map((c) => (
          <col key={c.id} className={c.width} />
        ))}
      </colgroup>
      <thead>
        <tr>
          {columns.map((c) => (
            <th key={c.id} scope="col" className={TH}>
              {c.srOnly ? <span className="sr-only">{c.label}</span> : c.label}
            </th>
          ))}
        </tr>
      </thead>
    </>
  );
}
