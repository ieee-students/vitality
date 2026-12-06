import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { parseVitalityCsv } from "../domain/parseCsv";
import { branchPath, branchSlugFor } from "../domain/regions";
import { detectScope, resolveBranchView } from "../domain/scope";
import { BranchDetailContent } from "./BranchPage";

const sampleWorkbook = parseVitalityCsv(
  readFileSync(resolve(process.cwd(), "samples/sample-sb-vitality-report.csv"), "utf8"),
);

describe("Student Branch routing and scope", () => {
  it("builds clean lowercase SPOID slugs and paths with school-name fallback", () => {
    expect(branchSlugFor({ spoid: "STB62281", schoolName: "Tsinghua University" })).toBe("stb62281");
    expect(branchSlugFor({ spoid: "", schoolName: "North Harbor Institute" })).toBe("north-harbor-institute");
    expect(branchPath("R10", "harbor-section", { spoid: "STB62281", schoolName: "Tsinghua" })).toBe(
      "/r10/harbor-section/stb62281",
    );
  });

  it("resolves a branch inside an MGA file with 4-level breadcrumbs", () => {
    const target = sampleWorkbook.branches[0];
    const resolved = resolveBranchView(
      sampleWorkbook.branches,
      sampleWorkbook.scope,
      target.regionCode,
      target.sectionSlug,
      branchSlugFor(target),
    );
    expect(resolved.status).toBe("ready");
    if (resolved.status !== "ready") return;
    expect(resolved.branch.schoolName).toBe(target.schoolName);
    expect(resolved.crumbs.map((c) => c.label)).toEqual([
      "All regions",
      target.regionLabel,
      target.sectionName,
      target.schoolName,
    ]);
    expect(resolved.crumbs[2].to).toBe(resolved.sectionHref);
    expect(resolved.crumbs[3].to).toBeNull();
  });

  it("blocks branches outside a section-scoped file", () => {
    const firstSection = sampleWorkbook.branches[0].sectionSlug;
    const sectionOnly = sampleWorkbook.branches.filter((b) => b.sectionSlug === firstSection);
    const otherBranch = sampleWorkbook.branches.find((b) => b.sectionSlug !== firstSection)!;
    const scope = detectScope(sectionOnly);

    const blocked = resolveBranchView(
      sectionOnly,
      scope,
      otherBranch.regionCode,
      otherBranch.sectionSlug,
      branchSlugFor(otherBranch),
    );
    expect(blocked.status).toBe("outside-file");
  });
});

describe("BranchDetailContent", () => {
  it("renders 3-year scorecard, activity test, and local SB/Section/Region officer contacts", () => {
    const branch = sampleWorkbook.branches[0];
    const html = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        null,
        createElement(BranchDetailContent, {
          branch,
          cycles: sampleWorkbook.cycles,
          regionLabel: branch.regionLabel,
          sectionName: branch.sectionName,
          sectionHref: `/${branch.regionCode.toLowerCase()}/${branch.sectionSlug}`,
          ignoreAnnualPlan: true,
          showRebate: false,
        }),
      ),
    );

    expect(html).toContain(branch.schoolName);
    expect(html).toContain(`SPOID: ${branch.spoid}`);
    expect(html).toContain("Three-year vitality scorecard");
    expect(html).toContain("activity test");
    expect(html).toContain("What&#x27;s needed for");
    expect(html.indexOf("2025 cycle")).toBeLessThan(html.indexOf("2026 cycle"));
    expect(html.indexOf("2026 cycle")).toBeLessThan(html.indexOf("2027 cycle"));
    expect(html).not.toContain("approximate rebate");
    expect(html).toContain("Student Branch officers");
    expect(html).toContain("Section officers");
    expect(html).toContain("Region officers");
    if (branch.emails.chair) expect(html).toContain(`mailto:${branch.emails.chair}`);
    if (branch.emails.counselor) expect(html).toContain(`mailto:${branch.emails.counselor}`);
  });

  it("shows approximate rebate details when showRebate is enabled", () => {
    const branch = sampleWorkbook.branches[0];
    const html = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        null,
        createElement(BranchDetailContent, {
          branch,
          cycles: sampleWorkbook.cycles,
          regionLabel: branch.regionLabel,
          sectionName: branch.sectionName,
          sectionHref: `/${branch.regionCode.toLowerCase()}/${branch.sectionSlug}`,
          ignoreAnnualPlan: true,
          showRebate: true,
        }),
      ),
    );

    expect(html).toContain("approximate rebate");
    expect(html).toContain("Branch rebate");
    expect(html).not.toContain("Section student portion");
  });

  it("links action items to vTools portals and IEEE Knowledge Base guides even when annual plan is not due yet", () => {
    const branch = sampleWorkbook.branches.find((b) => (b.eventsByYear[2026] ?? 0) < 4) ?? sampleWorkbook.branches[0];
    const html = renderToStaticMarkup(
      createElement(
        MemoryRouter,
        null,
        createElement(BranchDetailContent, {
          branch,
          cycles: sampleWorkbook.cycles,
          regionLabel: branch.regionLabel,
          sectionName: branch.sectionName,
          sectionHref: null,
          ignoreAnnualPlan: true,
          showRebate: false,
        }),
      ),
    );

    expect(html).toContain('href="https://events.vtools.ieee.org/"');
    expect(html).toContain('href="https://kb.ieee.org/vtools/blog/kbtopic/events/"');
    expect(html).toContain('href="https://sbr.vtools.ieee.org/"');
    expect(html).toContain('href="https://kb.ieee.org/vtools/blog/kbtopic/student-branch-reporting/"');
    expect(html).toContain("Not due yet (excluded from standing)");
  });
});
