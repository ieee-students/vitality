import { PLACEHOLDER_SUFFIXES } from "./thresholds";
import type { ChapterKind } from "./types";

const SOCIETY_CODE = /[A-Za-z]{1,6}\d{2,4}/g;

export function normalizeOuName(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[.'’]/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

export function isSectionChapter(name: string): boolean {
  const n = name.toLowerCase();
  if (/section(?:s)?\s*,?\s*(?:jt\.?|joint)?\s*(?:chapter|chap|chpt|ch)\b/.test(n)) return true;
  if (/\bjt\.?\s+section\s+chapter\b/.test(n)) return true;
  if (/\bjt\.?\s+ch(?:apter|ap|pt)?\b/.test(n)) return true;
  if (/\bjoint\s+chap/.test(n)) return true;
  return false;
}

export function chapterKind(name: string): ChapterKind {
  return isSectionChapter(name) ? "section" : "student-branch";
}

export function isJointChapter(name: string): boolean {
  if (/\bjt\.?\b|\bjoint\b/i.test(name)) return true;
  const comma = name.indexOf(",");
  const suffix = comma === -1 ? "" : name.slice(comma + 1);
  return suffix.includes("/");
}

export function isPlaceholderUnit(name: string): boolean {
  const normalized = name.trim().toLowerCase();
  return PLACEHOLDER_SUFFIXES.some((suffix) => {
    return normalized.endsWith(suffix) && (normalized.length === suffix.length || /[\s-]$/.test(normalized.slice(0, -suffix.length)));
  });
}

export function nameHasCode(name: string, code: string): boolean {
  if (!code) return false;
  const tokens = name.toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean);
  return tokens.includes(code.toUpperCase());
}

export function dominantSocietyCode(names: string[]): string {
  const counts = new Map<string, number>();
  for (const name of names) {
    const seen = new Set<string>();
    for (const match of name.matchAll(SOCIETY_CODE)) seen.add(match[0].toUpperCase());
    for (const code of seen) counts.set(code, (counts.get(code) ?? 0) + 1);
  }
  let best = "";
  let bestCount = -1;
  for (const [code, count] of counts) {
    if (count > bestCount || (count === bestCount && code < best)) {
      best = code;
      bestCount = count;
    }
  }
  return best;
}

export function looksLikeSocietyRow(name: string): boolean {
  return /\bsociety\b/i.test(name) && !isSectionChapter(name) && !isPlaceholderUnit(name);
}
