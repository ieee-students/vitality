import {
  MIN_TECHNICAL_MEETINGS,
  SECTION_CHAPTER_MIN_MEMBERS,
  SECTION_CHAPTER_REBATE_USD,
  SECTION_QUALIFYING_GRADES,
  STUDENT_BRANCH_CHAPTER_MIN_MEMBERS,
  STUDENT_BRANCH_QUALIFYING_GRADES,
  STUDENT_MEMBER_GRADE,
} from "./thresholds";
import type { ChapterKind, ChapterStatus, MeetingState } from "./types";

export function memberMinimum(kind: ChapterKind): number {
  return kind === "section" ? SECTION_CHAPTER_MIN_MEMBERS : STUDENT_BRANCH_CHAPTER_MIN_MEMBERS;
}

export function qualifyingGrades(kind: ChapterKind): readonly string[] {
  return kind === "section" ? SECTION_QUALIFYING_GRADES : STUDENT_BRANCH_QUALIFYING_GRADES;
}

export function sumGrades(grades: Record<string, number>, keys: readonly string[]): number {
  return keys.reduce((sum, key) => sum + (grades[key] ?? 0), 0);
}

export function qualifyingMemberCount(kind: ChapterKind, grades: Record<string, number>): number {
  return sumGrades(grades, qualifyingGrades(kind));
}

export function studentMemberCount(grades: Record<string, number>): number {
  return grades[STUDENT_MEMBER_GRADE] ?? 0;
}

export function scoreChapter(input: {
  kind: ChapterKind;
  qualifying: number | null;
  meetings: MeetingState;
  tech: number | null;
}): { status: ChapterStatus; rebateUsd: number | null } {
  if (input.qualifying == null) {
    return { status: "members-not-loaded", rebateUsd: null };
  }
  const membersOk = input.qualifying >= memberMinimum(input.kind);
  if (input.meetings === "not-loaded") {
    return { status: "meetings-not-loaded", rebateUsd: null };
  }
  if (input.meetings === "missing") {
    return { status: "not-in-activity", rebateUsd: null };
  }
  const meetingsOk = (input.tech ?? 0) >= MIN_TECHNICAL_MEETINGS;
  if (membersOk && meetingsOk) {
    return {
      status: input.kind === "section" ? "rebate-eligible" : "meets-both",
      rebateUsd: input.kind === "section" ? SECTION_CHAPTER_REBATE_USD : null,
    };
  }
  if (!membersOk && !meetingsOk) return { status: "both-short", rebateUsd: null };
  if (!membersOk) return { status: "members-short", rebateUsd: null };
  return { status: "meetings-short", rebateUsd: null };
}
