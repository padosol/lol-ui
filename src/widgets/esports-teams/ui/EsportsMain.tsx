import type { ReactNode } from "react";

/** e스포츠 공개 화면(팀 리스트·스토브리그·팀 상세·선수 상세)의 본문 틀 — 탭을 오가도 너비가 바뀌지 않게 한 곳에서 정한다. */
export default function EsportsMain({ children }: Readonly<{ children: ReactNode }>) {
  return (
    <main className="mx-auto flex w-full max-w-[1200px] flex-1 flex-col gap-5 px-4 py-8 sm:px-6">{children}</main>
  );
}
