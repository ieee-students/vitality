import Papa from "papaparse";
import { CsvFormatError } from "../domain/errors";
import { normalizeRegion, slugify } from "../domain/regions";
import { chapterKind, isJointChapter, normalizeOuName } from "./names";
import type { ChapterKind } from "./types";

const REQUIRED = [
  "OU Name",
  "Society",
  "Region Name",
  "Region Geo SPO ID",
  "Section Geo SPO ID",
  "Section Name",
  "OU Formed Date",
  "Grade",
  "Member Count",
] as const;

export interface MembershipUnit {
  name: string;
  society: string;
  regionCode: string;
  regionLabel: string;
  sectionName: string;
  sectionSlug: string;
  formedDisplay: string;
  formedYear: number | null;
  formedOnJanuaryFirst2015: boolean;
  grades: Record<string, number>;
  kind: ChapterKind;
  joint: boolean;
}

export function sniffDelimiter(text: string): "\t" | "," {
  const line = text.split(/\r?\n/).find((item) => item.trim()) ?? "";
  const tabs = line.split("\t").length;
  const commas = line.split(",").length;
  return tabs > commas ? "\t" : ",";
}

export function parseFormedDate(raw: string): {
  year: number | null;
  januaryFirst: boolean;
  display: string;
  iso: string | null;
} {
  const trimmed = raw.trim();
  if (!trimmed) return { year: null, januaryFirst: false, display: "", iso: null };
  const mdy = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/.exec(trimmed);
  if (mdy) {
    const month = Number(mdy[1]);
    const day = Number(mdy[2]);
    const year = Number(mdy[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      const iso = `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
      return { year, januaryFirst: month === 1 && day === 1, display: formatIsoDate(iso), iso };
    }
  }
  const isoMatch = /^(\d{4})-(\d{2})-(\d{2})$/.exec(trimmed);
  if (isoMatch) {
    const year = Number(isoMatch[1]);
    const month = Number(isoMatch[2]);
    const day = Number(isoMatch[3]);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      return {
        year,
        januaryFirst: month === 1 && day === 1,
        display: formatIsoDate(trimmed),
        iso: trimmed,
      };
    }
  }
  return { year: null, januaryFirst: false, display: trimmed, iso: null };
}

function formatIsoDate(iso: string): string {
  return iso;
}

function parseCount(raw: string, context: string): number {
  const trimmed = raw.trim().replace(/,/g, "");
  if (!/^\d+$/.test(trimmed)) {
    throw new CsvFormatError(`Member count "${raw.trim()}" is not a whole number (${context}).`);
  }
  return Number(trimmed);
}

interface Draft extends MembershipUnit {
  sectionKey: string;
}

export function parseMembership(text: string): MembershipUnit[] {
  const trimmed = text.replace(/^\uFEFF/, "").trim();
  if (!trimmed) throw new CsvFormatError("The membership file is empty.");

  const parsed = Papa.parse<Record<string, string>>(trimmed, {
    header: true,
    skipEmptyLines: "greedy",
    delimiter: sniffDelimiter(trimmed),
    transformHeader: (header) => header.trim(),
  });
  const fatal = parsed.errors.filter((error) => error.type === "Quotes" || error.type === "Delimiter");
  if (fatal.length > 0) {
    throw new CsvFormatError("The membership CSV could not be read. Check that quotes are closed.");
  }
  const headers = parsed.meta.fields ?? [];
  const missing = REQUIRED.filter((name) => !headers.includes(name));
  if (missing.length > 0) {
    throw new CsvFormatError(
      `This is not a Chapter Summary membership file. It is missing: ${missing.join(", ")}.`,
    );
  }

  const grouped = new Map<string, Draft>();
  for (const row of parsed.data) {
    const name = (row["OU Name"] ?? "").trim();
    const society = (row.Society ?? "").trim();
    const grade = (row.Grade ?? "").trim();
    if (!name && !society && !grade) continue;
    if (!name || !society || !grade) {
      throw new CsvFormatError("A membership row is missing an organizational unit, society, or grade.");
    }
    const count = parseCount(row["Member Count"] ?? "", name);
    const key = `${society}\u0000${normalizeOuName(name)}`;
    let draft = grouped.get(key);
    if (!draft) {
      const region = normalizeRegion((row["Region Geo SPO ID"] ?? "").trim() || (row["Region Name"] ?? "").trim());
      const sectionId = (row["Section Geo SPO ID"] ?? "").trim();
      const sectionName = (row["Section Name"] ?? "").trim();
      const multi = sectionName === "*" || sectionId === "*" || sectionName === "";
      const formed = parseFormedDate(row["OU Formed Date"] ?? "");
      const kind = chapterKind(name);
      draft = {
        name,
        society,
        regionCode: region.code,
        regionLabel: region.label,
        sectionName: multi ? name : sectionName,
        sectionSlug: "",
        sectionKey: multi ? `ou:${normalizeOuName(name)}` : `sec:${sectionId}|${normalizeOuName(sectionName)}`,
        formedDisplay: formed.display,
        formedYear: formed.year,
        formedOnJanuaryFirst2015: formed.iso === "2015-01-01",
        grades: {},
        kind,
        joint: isJointChapter(name),
      };
      grouped.set(key, draft);
    }
    draft.grades[grade] = (draft.grades[grade] ?? 0) + count;
  }

  const units = [...grouped.values()];
  if (units.length === 0) throw new CsvFormatError("The membership file has no chapter rows.");
  assignSectionSlugs(units);
  return units;
}

function assignSectionSlugs(units: Draft[]): void {
  const used = new Map<string, Set<string>>();
  const slugByGroup = new Map<string, string>();
  for (const unit of units) {
    const groupKey = `${unit.regionCode}|${unit.sectionKey}`;
    if (slugByGroup.has(groupKey)) continue;
    const base = slugify(unit.sectionName);
    const taken = used.get(unit.regionCode) ?? new Set<string>();
    let slug = base || "section";
    let n = 2;
    while (taken.has(slug)) {
      slug = `${base}-${n}`;
      n += 1;
    }
    taken.add(slug);
    used.set(unit.regionCode, taken);
    slugByGroup.set(groupKey, slug);
  }
  for (const unit of units) {
    unit.sectionSlug = slugByGroup.get(`${unit.regionCode}|${unit.sectionKey}`) ?? slugify(unit.sectionName);
  }
}
