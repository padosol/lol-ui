import { readFileSync, readdirSync, statSync } from "node:fs";
import { join, relative } from "node:path";
import { describe, expect, it } from "vitest";
import { TABLE } from "@/shared/ui/admin-form";

/**
 * 관리자 표는 칸 너비를 내용이 아니라 <colgroup> 으로 정한다(table-fixed).
 * 내용 길이로 칸이 정해지면 검색·페이지를 넘길 때마다 칸이 움직인다.
 */
const ROOT = join(process.cwd(), "src");
const DIRS = ["views/esports-admin", "features"].map((dir) => join(ROOT, dir));

function tsxFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return tsxFiles(path);
    return path.endsWith(".tsx") ? [path] : [];
  });
}

const tables = DIRS.flatMap(tsxFiles).flatMap((file) => {
  const source = readFileSync(file, "utf8");
  return [...source.matchAll(/<table[\s\S]*?<\/table>/g)].map((match, index) => ({
    name: `${relative(ROOT, file)} #${index + 1}`,
    source: match[0],
  }));
});

describe("관리자 표 칸 너비", () => {
  it("공통 표 클래스가 table-fixed 다", () => {
    expect(TABLE.split(" ")).toContain("table-fixed");
  });

  it("관리자 표를 찾았다", () => {
    expect(tables.length).toBeGreaterThanOrEqual(9);
  });

  it.each(tables)("$name — 머리 칸마다 <col> 이 있고, 너비 없는 칸(남는 폭을 받는 칸)은 하나뿐", ({ source }) => {
    // AdminTableHead 는 columns 하나로 <col> 과 <th> 를 함께 그리므로 칸 수는 늘 맞다 → 너비만 본다.
    const head = /<AdminTableHead[\s\S]*?\/>/.exec(source)?.[0];
    if (head) {
      const columns = head.match(/\{ id: [^}]*\}/g) ?? [];
      expect(columns.length).toBeGreaterThan(0);
      expect(columns.filter((column) => !column.includes("width:")).length).toBeLessThanOrEqual(1);
      return;
    }

    const cols = source.match(/<col\b(?!group)[^>]*>/g) ?? [];
    const headers = source.match(/<th\b/g) ?? [];

    expect(source).toContain("<colgroup>");
    expect(cols).toHaveLength(headers.length);
    expect(cols.filter((col) => !col.includes("w-[")).length).toBeLessThanOrEqual(1);
  });
});
