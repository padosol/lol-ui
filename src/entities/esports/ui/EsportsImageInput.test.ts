import { act, createElement as h, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { NextIntlClientProvider } from "next-intl";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ko from "@/shared/i18n/messages/ko.json";
import { EsportsImageInput } from "./EsportsImageInput";

const upload = vi.hoisted(() => vi.fn<(file: File) => Promise<string>>());
vi.mock("../api/esportsAdminApi", () => ({ uploadEsportsImage: upload }));

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let container: HTMLDivElement;
let root: Root;
let latest = "";

/** 폼이 받은 마지막 값. 컴포넌트 밖에서 기록한다(렌더 중 바깥 변수를 바꾸지 않는다). */
function record(url: string) {
  latest = url;
}

function Harness({ initial }: { initial: string }) {
  const [value, setValue] = useState(initial);
  const onChange = (url: string) => {
    record(url);
    setValue(url);
  };
  return h(EsportsImageInput, { id: "logo", value, onChange });
}

function render(initial = "") {
  latest = initial;
  const client = new QueryClient({ defaultOptions: { mutations: { retry: false } } });
  act(() => {
    root.render(
      h(NextIntlClientProvider, {
        locale: "ko",
        messages: ko,
        children: h(QueryClientProvider, { client, children: h(Harness, { initial }) }),
      })
    );
  });
}

async function pick(file: File) {
  const input = container.querySelector<HTMLInputElement>("input[type=file]")!;
  Object.defineProperty(input, "files", { value: [file], configurable: true });
  await act(async () => {
    input.dispatchEvent(new Event("change", { bubbles: true }));
  });
  // react-query 는 상태 변경을 setTimeout(0) 으로 알린다 — 오류 상태가 그려질 때까지 한 틱 기다린다
  await act(() => new Promise((resolve) => setTimeout(resolve, 0)));
}

beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  upload.mockReset();
  latest = "";
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
});

describe("EsportsImageInput", () => {
  it("파일을 고르면 올리고, 돌려받은 URL 을 값으로 넣어 미리보기에 쓴다", async () => {
    upload.mockResolvedValue("https://static.metapick.me/esports/dev/2026/11/a.png");
    render();

    await pick(new File([new Uint8Array([1])], "t1.png", { type: "image/png" }));

    expect(upload).toHaveBeenCalledOnce();
    expect(latest).toBe("https://static.metapick.me/esports/dev/2026/11/a.png");
    expect(container.querySelector("img")?.getAttribute("src")).toBe(latest);
    expect(container.textContent).toContain("이미지 변경");
  });

  it("SVG 는 올리지 않고 형식 안내를 보여 준다", async () => {
    render();

    await pick(new File(["<svg/>"], "x.svg", { type: "image/svg+xml" }));

    expect(upload).not.toHaveBeenCalled();
    expect(container.querySelector("[role=alert]")?.textContent).toBe("PNG·JPEG·WebP 파일만 올릴 수 있습니다.");
    expect(container.querySelector("input")?.getAttribute("aria-invalid")).toBe("true");
  });

  it("서버가 거부하면 값을 바꾸지 않고 오류 문구를 보여 준다", async () => {
    upload.mockRejectedValue(new Error("boom"));
    render("https://static.metapick.me/esports/dev/old.png");

    await pick(new File([new Uint8Array([1])], "t1.png", { type: "image/png" }));

    expect(latest).toBe("https://static.metapick.me/esports/dev/old.png");
    expect(container.querySelector("[role=alert]")?.textContent).toBe("이미지를 올리지 못했습니다.");
  });

  it("지우기를 누르면 값을 비운다", async () => {
    render("https://static.metapick.me/esports/dev/old.png");

    const removeButton = [...container.querySelectorAll("button")].find((b) => b.textContent === "지우기")!;
    act(() => removeButton.click());

    expect(latest).toBe("");
    expect(container.querySelector("img")).toBeNull();
  });
});
