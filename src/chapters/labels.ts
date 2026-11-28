import {
  MIN_TECHNICAL_MEETINGS,
  SECTION_CHAPTER_MIN_MEMBERS,
  STUDENT_BRANCH_CHAPTER_MIN_MEMBERS,
} from "./thresholds";
import type { ChapterKind, ChapterStatus, ScoredChapter } from "./types";

export function chapterTypeLabel(kind: ChapterKind, joint: boolean): string {
  if (kind === "section") return joint ? "Joint section chapter" : "Section chapter";
  return joint ? "Joint student branch chapter" : "Student branch chapter";
}

export function chapterStatusLabel(status: ChapterStatus, kind: ChapterKind = "section"): string {
  const memberMin = kind === "section" ? SECTION_CHAPTER_MIN_MEMBERS : STUDENT_BRANCH_CHAPTER_MIN_MEMBERS;
  switch (status) {
    case "rebate-eligible":
    case "meets-both":
      return "Requirements met";
    case "members-short":
      return `Members <${memberMin}`;
    case "meetings-short":
      return `Tech <${MIN_TECHNICAL_MEETINGS}`;
    case "both-short":
      return `Members <${memberMin} · Tech <${MIN_TECHNICAL_MEETINGS}`;
    case "meetings-not-loaded":
      return "Meetings not loaded";
    case "not-in-activity":
      return "Not in the activity table";
    case "members-not-loaded":
      return "Members not loaded";
  }
}

export function chapterStatusClass(status: ChapterStatus): string {
  switch (status) {
    case "rebate-eligible":
    case "meets-both":
      return "status status-good";
    case "members-short":
    case "meetings-short":
      return "status status-needs-support";
    case "both-short":
      return "status status-inactive";
    default:
      return "status status-incomplete";
  }
}

export const GRADE_COLUMN_ORDER = [
  "Student Member",
  "Graduate Student Member",
  "Associate Member",
  "Member",
  "Senior Member",
  "Fellow",
  "Life Member",
  "Life Senior",
  "Life Fellow",
  "Affiliate",
] as const;

const SHORT_GRADE_LABELS: Record<string, string> = {
  "Student Member": "SM",
  "Graduate Student Member": "GSM",
  "Associate Member": "Assoc",
  Member: "Mem",
  "Senior Member": "Sr",
  Fellow: "Fell",
  "Life Member": "LM",
  "Life Senior": "LS",
  "Life Fellow": "LF",
  Affiliate: "Aff",
};

export function shortGradeLabel(grade: string): string {
  return SHORT_GRADE_LABELS[grade] ?? grade;
}

export function chapterTotalMembers(chapter: ScoredChapter): number | null {
  const values = Object.values(chapter.grades);
  if (values.length === 0) return null;
  return values.reduce((sum, count) => sum + count, 0);
}

export function gradesPresent(chapters: ScoredChapter[]): string[] {
  const seen = new Set<string>();
  for (const chapter of chapters) {
    for (const [grade, count] of Object.entries(chapter.grades)) {
      if (count > 0) seen.add(grade);
    }
  }
  const known = GRADE_COLUMN_ORDER.filter((grade) => seen.has(grade));
  const extra = [...seen]
    .filter((grade) => !GRADE_COLUMN_ORDER.includes(grade as (typeof GRADE_COLUMN_ORDER)[number]))
    .sort((left, right) => left.localeCompare(right));
  return [...known, ...extra];
}
