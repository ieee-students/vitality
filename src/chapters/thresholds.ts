/**
 * Chapter membership, meeting, and rebate rules.
 * Normative text: docs/chapters.md.
 */

export const SECTION_CHAPTER_MIN_MEMBERS = 12;
export const STUDENT_BRANCH_CHAPTER_MIN_MEMBERS = 5;
export const MIN_TECHNICAL_MEETINGS = 2;
export const SECTION_CHAPTER_REBATE_USD = 200;

export const SECTION_QUALIFYING_GRADES = [
  "Graduate Student Member",
  "Member",
  "Senior Member",
  "Fellow",
  "Life Member",
  "Life Senior",
  "Life Fellow",
] as const;

export const STUDENT_BRANCH_QUALIFYING_GRADES = ["Student Member", "Graduate Student Member"] as const;

export const STUDENT_MEMBER_GRADE = "Student Member";

/** The fictional public sample describes activity in this year. */
export const FIXTURE_ACTIVITY_YEAR = 2026;

export const PLACEHOLDER_SUFFIXES = [
  "editors",
  "society representatives",
  "standing committees",
  "technical committees",
  "corresponding members",
] as const;
