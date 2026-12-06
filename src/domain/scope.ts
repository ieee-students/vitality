import { CsvFormatError } from "./errors";
import { branchPath, branchSlugFor, normalizeRegion, regionToParam, sectionPath } from "./regions";
import type { Branch, Crumb, Scope } from "./types";

export function detectScope(branches: Branch[]): Scope {
  if (branches.length === 0) {
    throw new CsvFormatError("This CSV has no student branch rows.");
  }

  if (branches.length === 1) {
    const branch = branches[0];
    return {
      level: "branch",
      regionCode: branch.regionCode,
      regionLabel: branch.regionLabel,
      sectionName: branch.sectionName,
      sectionSlug: branch.sectionSlug,
      branchSlug: branchSlugFor(branch),
      schoolName: branch.schoolName,
    };
  }

  const sectionKeys = new Set(branches.map((branch) => `${branch.regionCode}\u0000${branch.sectionName}`));
  const regionCodes = new Set(branches.map((branch) => branch.regionCode));
  if (sectionKeys.size === 1) {
    const branch = branches[0];
    return {
      level: "section",
      regionCode: branch.regionCode,
      regionLabel: branch.regionLabel,
      sectionName: branch.sectionName,
      sectionSlug: branch.sectionSlug,
      branchSlug: null,
      schoolName: null,
    };
  }
  if (regionCodes.size === 1) {
    const branch = branches[0];
    return {
      level: "region",
      regionCode: branch.regionCode,
      regionLabel: branch.regionLabel,
      sectionName: null,
      sectionSlug: null,
      branchSlug: null,
      schoolName: null,
    };
  }
  return {
    level: "mga",
    regionCode: null,
    regionLabel: null,
    sectionName: null,
    sectionSlug: null,
    branchSlug: null,
    schoolName: null,
  };
}

export function scopeHomePath(scope: Scope): string {
  if (scope.level === "branch" && scope.regionCode && scope.sectionSlug && scope.branchSlug) {
    return branchPath(scope.regionCode, scope.sectionSlug, scope.branchSlug);
  }
  if (scope.level === "section" && scope.regionCode && scope.sectionSlug) {
    return sectionPath(scope.regionCode, scope.sectionSlug);
  }
  if (scope.level === "region" && scope.regionCode) {
    return `/${regionToParam(scope.regionCode)}`;
  }
  return "/";
}

export function scopePhrase(scope: Scope, branches: Branch[]): string {
  if (scope.level === "mga") {
    const regions = new Set(branches.map((branch) => branch.regionCode)).size;
    return `MGA file · ${regions} ${regions === 1 ? "region" : "regions"}`;
  }
  if (scope.level === "region") return `Region file · ${scope.regionLabel}`;
  if (scope.level === "section") return `Section file · ${scope.sectionName}`;
  return `Student branch file · ${scope.schoolName}`;
}

export interface ReadyView {
  status: "ready";
  level: "mga" | "region" | "section";
  title: string;
  branches: Branch[];
  regionCode: string | null;
  regionLabel: string | null;
  sectionName: string | null;
  sectionSlug: string | null;
  crumbs: Crumb[];
}

export interface BlockedView {
  status: "outside-file" | "missing";
  message: string;
  backTo: string;
  backLabel: string;
}

export type ViewResolution = ReadyView | BlockedView;

function outside(scope: Scope): BlockedView {
  const message =
    scope.level === "branch"
      ? `This file only includes ${scope.schoolName}.`
      : scope.level === "section"
        ? `This file only includes ${scope.sectionName} in ${scope.regionLabel}.`
        : scope.level === "region"
          ? `This file only includes ${scope.regionLabel}.`
          : "That page is outside this file.";
  return {
    status: "outside-file",
    message,
    backTo: scopeHomePath(scope),
    backLabel: "Back to your file",
  };
}

export function resolveView(
  branches: Branch[],
  scope: Scope,
  regionParam?: string,
  sectionParam?: string,
): ViewResolution {
  if (scope.level === "branch") {
    return outside(scope);
  }
  if (!regionParam) {
    if (scope.level === "mga") {
      return {
        status: "ready",
        level: "mga",
        title: "All regions",
        branches,
        regionCode: null,
        regionLabel: null,
        sectionName: null,
        sectionSlug: null,
        crumbs: [{ label: "All regions", to: null }],
      };
    }
    if (scope.level === "region") {
      const regionBranches = branches.filter((branch) => branch.regionCode === scope.regionCode);
      return {
        status: "ready",
        level: "region",
        title: scope.regionLabel ?? "Region",
        branches: regionBranches,
        regionCode: scope.regionCode,
        regionLabel: scope.regionLabel,
        sectionName: null,
        sectionSlug: null,
        crumbs: [{ label: scope.regionLabel ?? "Region", to: null }],
      };
    }
    const sectionBranches = branches.filter(
      (branch) => branch.regionCode === scope.regionCode && branch.sectionSlug === scope.sectionSlug,
    );
    return {
      status: "ready",
      level: "section",
      title: scope.sectionName ?? "Section",
      branches: sectionBranches,
      regionCode: scope.regionCode,
      regionLabel: scope.regionLabel,
      sectionName: scope.sectionName,
      sectionSlug: scope.sectionSlug,
      crumbs: [{ label: scope.sectionName ?? "Section", to: null }],
    };
  }

  const wanted = normalizeRegion(regionParam);
  const regionBranches = branches.filter((branch) => branch.regionCode === wanted.code);
  if (scope.level === "section" && scope.regionCode !== wanted.code) return outside(scope);
  if (scope.level === "region" && scope.regionCode !== wanted.code) return outside(scope);
  if (regionBranches.length === 0) {
    if (scope.level !== "mga") return outside(scope);
    return {
      status: "missing",
      message: "That region isn't in this file.",
      backTo: "/",
      backLabel: "All regions",
    };
  }

  const regionLabel = regionBranches[0].regionLabel;
  const regionTo = `/${regionToParam(wanted.code)}`;

  if (!sectionParam) {
    if (scope.level === "section") return outside(scope);
    const crumbs: Crumb[] =
      scope.level === "mga"
        ? [
            { label: "All regions", to: "/" },
            { label: regionLabel, to: null },
          ]
        : [{ label: regionLabel, to: null }];
    return {
      status: "ready",
      level: "region",
      title: regionLabel,
      branches: regionBranches,
      regionCode: wanted.code,
      regionLabel,
      sectionName: null,
      sectionSlug: null,
      crumbs,
    };
  }

  const sectionBranches = regionBranches.filter(
    (branch) => branch.sectionSlug.toLowerCase() === sectionParam.toLowerCase(),
  );
  if (sectionBranches.length === 0) {
    if (scope.level === "section") return outside(scope);
    return {
      status: "missing",
      message: "That section isn't in this file.",
      backTo: regionTo,
      backLabel: regionLabel,
    };
  }
  if (scope.level === "section" && scope.sectionSlug !== sectionBranches[0].sectionSlug) {
    return outside(scope);
  }

  const sectionName = sectionBranches[0].sectionName;
  const sectionSlug = sectionBranches[0].sectionSlug;
  const crumbs: Crumb[] =
    scope.level === "mga"
      ? [
          { label: "All regions", to: "/" },
          { label: regionLabel, to: regionTo },
          { label: sectionName, to: null },
        ]
      : scope.level === "region"
        ? [
            { label: regionLabel, to: regionTo },
            { label: sectionName, to: null },
          ]
        : [{ label: sectionName, to: null }];

  return {
    status: "ready",
    level: "section",
    title: sectionName,
    branches: sectionBranches,
    regionCode: wanted.code,
    regionLabel,
    sectionName,
    sectionSlug,
    crumbs,
  };
}

export interface ReadyBranchView {
  status: "ready";
  branch: Branch;
  regionCode: string;
  regionLabel: string;
  regionHref: string | null;
  sectionName: string;
  sectionSlug: string;
  sectionHref: string | null;
  crumbs: Crumb[];
}

export type BranchViewResolution = ReadyBranchView | BlockedView;

export function resolveBranchView(
  branches: Branch[],
  scope: Scope,
  regionParam?: string,
  sectionParam?: string,
  branchParam?: string,
): BranchViewResolution {
  if (!regionParam || !sectionParam || !branchParam) {
    return {
      status: "missing",
      message: "That student branch isn't in this file.",
      backTo: scopeHomePath(scope),
      backLabel: "Back to overview",
    };
  }

  if (scope.level === "branch") {
    const wantedRegion = normalizeRegion(regionParam).code;
    const wantedSection = sectionParam.trim().toLowerCase();
    const wantedBranch = branchParam.trim().toLowerCase();
    const onlyBranch = branches[0];
    if (
      !onlyBranch ||
      wantedRegion !== onlyBranch.regionCode ||
      wantedSection !== onlyBranch.sectionSlug.toLowerCase() ||
      (wantedBranch !== branchSlugFor(onlyBranch) && wantedBranch !== onlyBranch.spoid.trim().toLowerCase())
    ) {
      return outside(scope);
    }
    return {
      status: "ready",
      branch: onlyBranch,
      regionCode: onlyBranch.regionCode,
      regionLabel: onlyBranch.regionLabel,
      regionHref: null,
      sectionName: onlyBranch.sectionName,
      sectionSlug: onlyBranch.sectionSlug,
      sectionHref: null,
      crumbs: [{ label: onlyBranch.schoolName, to: null }],
    };
  }

  const sectionView = resolveView(branches, scope, regionParam, sectionParam);
  if (sectionView.status !== "ready") return sectionView;

  const regionCode = sectionView.regionCode ?? normalizeRegion(regionParam).code;
  const regionLabel = sectionView.regionLabel ?? regionCode;
  const regionHref = scope.level === "mga" || scope.level === "region" ? `/${regionToParam(regionCode)}` : null;
  const sectionName = sectionView.sectionName ?? sectionParam;
  const sectionSlug = sectionView.sectionSlug ?? sectionParam;
  const sectionHref = sectionPath(regionCode, sectionSlug);

  const wanted = branchParam.trim().toLowerCase();
  const branch = sectionView.branches.find(
    (item) => branchSlugFor(item) === wanted || item.spoid.trim().toLowerCase() === wanted,
  );
  if (!branch) {
    return {
      status: "missing",
      message: "That student branch isn't in this file.",
      backTo: sectionHref,
      backLabel: sectionName,
    };
  }

  const parentCrumbs = sectionView.crumbs.map((crumb, index) =>
    index === sectionView.crumbs.length - 1 ? { ...crumb, to: sectionHref } : crumb,
  );
  const crumbs: Crumb[] = [...parentCrumbs, { label: branch.schoolName, to: null }];

  return {
    status: "ready",
    branch,
    regionCode,
    regionLabel,
    regionHref,
    sectionName,
    sectionSlug,
    sectionHref,
    crumbs,
  };
}

export function canonicalRegionParam(regionParam: string): string {
  return regionToParam(normalizeRegion(regionParam).code);
}

export { branchPath, branchSlugFor, sectionPath };
