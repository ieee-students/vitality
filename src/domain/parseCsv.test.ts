import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { CsvFormatError } from "./errors";
import { parseVitalityCsv } from "./parseCsv";

function sampleCsv(): string {
  return readFileSync(resolve(process.cwd(), "samples/sample-sb-vitality-report.csv"), "utf8");
}

function branchNamed(name: string) {
  return parseVitalityCsv(sampleCsv()).branches.find((branch) => branch.schoolName === name);
}

describe("parseVitalityCsv", () => {
  it("reads the fictional sample as an MGA file and maps R0 to Region 10", () => {
    const workbook = parseVitalityCsv(sampleCsv());
    expect(workbook.branches).toHaveLength(11);
    expect(workbook.scope.level).toBe("mga");
    expect(workbook.cycles.open.rebateYear).toBe(2027);
    expect(workbook.cycles.open.eventsAreYearToDate).toBe(true);
    expect(workbook.cycles.completed.map((cycle) => cycle.rebateYear)).toEqual([2026, 2025]);

    const harbor = branchNamed("Harbor Polytechnic");
    expect(harbor?.regionCode).toBe("R10");
    expect(harbor?.regionLabel).toBe("Region 10");
    expect(harbor?.sectionSlug).toBe("harbor-section");
    expect(harbor?.emails.chair).toBe("chair.stb90001@example.com");
  });

  it("treats a blank events cell as 0 and keeps a zero as zero", () => {
    const workbook = parseVitalityCsv(sampleCsv());
    const westmill = workbook.branches.find(
      (branch) => branch.schoolName === "Westmill Institute, City Campus",
    );
    const pine = workbook.branches.find(
      (branch) => branch.schoolName === "Pine Ridge University",
    );
    expect(westmill?.eventsByYear[2026]).toBe(0);
    expect(westmill?.plansByYear[2027]).toBe("blank");
    expect(pine?.eventsByYear[2026]).toBe(0);
    expect(westmill?.unreportedByYear[2026]).toBe(0);
    expect(pine?.unreportedByYear[2026]).toBe(3);
    expect(workbook.quality.blankEventCells).toBe(1);
  });

  it("uses only example.com addresses", () => {
    for (const branch of parseVitalityCsv(sampleCsv()).branches) {
      for (const email of Object.values(branch.emails)) {
        if (email) expect(email.endsWith("@example.com")).toBe(true);
      }
    }
  });

  it("rejects a file that is missing required columns", () => {
    expect(() => parseVitalityCsv("School Name,Total Members\nA,1\n")).toThrow(CsvFormatError);
  });

  it("rejects a header-only file", () => {
    const header = sampleCsv().split("\n")[0];
    expect(() => parseVitalityCsv(header)).toThrow(/no student branch rows/);
  });

  it("keeps the public sample identical to the fixture", () => {
    const fixture = sampleCsv();
    const published = readFileSync(
      resolve(process.cwd(), "public/sample-sb-vitality-report.csv"),
      "utf8",
    );
    expect(published).toBe(fixture);
  });

  it("ignores the local exports folder", () => {
    const ignore = readFileSync(resolve(process.cwd(), ".gitignore"), "utf8");
    expect(ignore).toMatch(/^exports\/$/m);
    expect(ignore).toMatch(/^\.cursor\/$/m);
  });

  it("excludes orphaned #NO MATCH rows and sanitizes formula-error cells on valid rows", () => {
    const lines = sampleCsv().trimEnd().split("\n");
    const header = lines[0];
    const colCount = header.split(",").length;
    const noMatchRow = Array.from({ length: colCount }, (_, idx) => (idx === 4 ? "STB28872" : "#NO MATCH")).join(",");
    const validWithCellError = lines[1].replace("chair.stb90001@example.com", "#NO MATCH");

    const workbook = parseVitalityCsv([header, validWithCellError, noMatchRow].join("\n"));
    expect(workbook.branches).toHaveLength(1);
    expect(workbook.branches[0].emails.chair).toBe("");
    expect(workbook.quality.skippedErrorRows).toBe(1);
    expect(workbook.quality.skippedErrorSpoids).toEqual(["STB28872"]);
  });
});
