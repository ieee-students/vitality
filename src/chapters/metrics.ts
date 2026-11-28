import { chapterRegionPath, chapterSectionPath } from "./paths";
import { MIN_TECHNICAL_MEETINGS, STUDENT_BRANCH_QUALIFYING_GRADES } from "./thresholds";
import { memberMinimum } from "./score";
import type { ChapterKind, ScoredChapter } from "./types";

const GRADE_ORDER = [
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
];

export type GrowthKindFilter = "all" | "section" | "student-branch";

/** Formed-year chart and matrix keep this many recent calendar years. */
export const FORMED_YEAR_WINDOW = 10;

export function growthWindow(referenceYear = new Date().getFullYear()): { start: number; end: number } {
  return { start: referenceYear - (FORMED_YEAR_WINDOW - 1), end: referenceYear };
}

export function formedYearInGrowthWindow(year: number, referenceYear = new Date().getFullYear()): boolean {
  const { start, end } = growthWindow(referenceYear);
  return year >= start && year <= end;
}

export interface RuleCount {
  met: number;
  total: number;
}

export interface GradeTotal {
  grade: string;
  count: number;
}

export interface EventCategoryTotal {
  label: string;
  count: number;
}

export interface ChapterKpis {
  units: number;
  sectionChapters: number;
  jointSectionChapters: number;
  studentBranchChapters: number;
  jointStudentBranchChapters: number;
  totalMembers: number | null;
  grades: GradeTotal[];
  totalEvents: number | null;
  eventCategories: EventCategoryTotal[];
  technicalEvents: number | null;
  memberRuleMet: number | null;
  memberRuleTotal: number | null;
  sectionMemberRule: RuleCount | null;
  studentMemberRule: RuleCount | null;
  meetingRuleMet: number | null;
  meetingRuleKnown: number | null;
  sectionMeetingRule: RuleCount | null;
  studentMeetingRule: RuleCount | null;
  meetingsMissing: number;
  rebateEligible: number | null;
  rebateUsd: number | null;
  sectionsWithOnlyStudentBranches: number | null;
  formedInFocusYear: number | null;
  focusYear: number | null;
  qualifyingMembers: number | null;
  januaryFirst2015: number;
}

export interface RegionSummary {
  code: string;
  label: string;
  href: string;
  totalMembers: number;
  sectionChapters: number;
  jointSectionChapters: number;
  sectionMemberRuleMet: number;
  sectionMeetingRuleMet: number;
  sectionVitalityMet: number;
  studentMembers: number;
  studentBranchChapters: number;
  jointStudentBranchChapters: number;
  studentMemberRuleMet: number;
  studentMeetingRuleMet: number;
  studentVitalityMet: number;
}

export interface SectionSummary {
  key: string;
  regionCode: string;
  regionLabel: string;
  sectionName: string;
  sectionSlug: string;
  href: string;
  totalMembers: number;
  sectionChapters: number;
  jointSectionChapters: number;
  sectionMemberRuleMet: number;
  sectionMeetingRuleMet: number;
  sectionVitalityMet: number;
  studentMembers: number;
  studentBranchChapters: number;
  jointStudentBranchChapters: number;
  studentMemberRuleMet: number;
  studentMeetingRuleMet: number;
  studentVitalityMet: number;
}

export interface GrowthPoint {
  year: number;
  section: number;
  studentBranch: number;
}

export interface GrowthGridRow {
  label: string;
  counts: number[];
}

export function focusYear(chapters: ScoredChapter[], activityYear: number | null): number | null {
  if (activityYear != null) return activityYear;
  const years = chapters.map((chapter) => chapter.formedYear).filter((year): year is number => year != null);
  if (years.length === 0) return null;
  return Math.max(...years);
}

export function chapterKpis(
  chapters: ScoredChapter[],
  activityYear: number | null,
  hasMembership: boolean,
  hasActivity: boolean,
): ChapterKpis {
  const year = focusYear(chapters, hasActivity ? activityYear : null);
  let sectionChapters = 0;
  let jointSectionChapters = 0;
  let studentBranchChapters = 0;
  let jointStudentBranchChapters = 0;
  let memberRuleMet = 0;
  let sectionMemberRuleMet = 0;
  let studentMemberRuleMet = 0;
  let meetingRuleMet = 0;
  let meetingRuleKnown = 0;
  let sectionMeetingRuleMet = 0;
  let studentMeetingRuleMet = 0;
  let meetingsMissing = 0;
  let rebateEligible = 0;
  let rebateUsd = 0;
  let qualifyingMembers = 0;
  let totalMembers = 0;
  let totalEvents = 0;
  let technicalEvents = 0;
  let profEvents = 0;
  let nonTechEvents = 0;
  let adminEvents = 0;
  let humEvents = 0;
  let preUEvents = 0;
  let formedInFocusYear = 0;
  let januaryFirst2015 = 0;
  let membersKnown = 0;
  const gradeCounts = new Map<string, number>();

  for (const chapter of chapters) {
    const section = chapter.kind === "section";
    if (section) {
      sectionChapters += 1;
      if (chapter.joint) jointSectionChapters += 1;
    } else {
      studentBranchChapters += 1;
      if (chapter.joint) jointStudentBranchChapters += 1;
    }
    for (const [grade, count] of Object.entries(chapter.grades)) {
      totalMembers += count;
      gradeCounts.set(grade, (gradeCounts.get(grade) ?? 0) + count);
    }
    if (chapter.qualifyingMembers != null) {
      membersKnown += 1;
      qualifyingMembers += chapter.qualifyingMembers;
      if (chapter.qualifyingMembers >= memberMinimum(chapter.kind)) {
        memberRuleMet += 1;
        if (section) sectionMemberRuleMet += 1;
        else studentMemberRuleMet += 1;
      }
    }
    if (chapter.meetings === "counted") {
      meetingRuleKnown += 1;
      totalEvents += chapter.totalEvents ?? 0;
      technicalEvents += chapter.tech ?? 0;
      profEvents += chapter.prof ?? 0;
      nonTechEvents += chapter.nonTech ?? 0;
      adminEvents += chapter.admin ?? 0;
      humEvents += chapter.hum ?? 0;
      preUEvents += chapter.preU ?? 0;
      if ((chapter.tech ?? 0) >= MIN_TECHNICAL_MEETINGS) {
        meetingRuleMet += 1;
        if (section) sectionMeetingRuleMet += 1;
        else studentMeetingRuleMet += 1;
      }
    } else if (chapter.meetings === "missing") {
      meetingsMissing += 1;
    }
    if (chapter.rebateUsd != null) {
      rebateEligible += 1;
      rebateUsd += chapter.rebateUsd;
    }
    if (year != null && chapter.formedYear === year) formedInFocusYear += 1;
    if (chapter.formedOnJanuaryFirst2015) januaryFirst2015 += 1;
  }

  return {
    units: chapters.length,
    sectionChapters,
    jointSectionChapters,
    studentBranchChapters,
    jointStudentBranchChapters,
    totalMembers: hasMembership ? totalMembers : null,
    grades: hasMembership ? gradeTotals(gradeCounts) : [],
    totalEvents: hasActivity ? totalEvents : null,
    eventCategories: hasActivity
      ? eventCategoryTotals({
          Tech: technicalEvents,
          Prof: profEvents,
          "Non-tech": nonTechEvents,
          Admin: adminEvents,
          Hum: humEvents,
          "Pre-U": preUEvents,
        })
      : [],
    technicalEvents: hasActivity ? technicalEvents : null,
    memberRuleMet: hasMembership ? memberRuleMet : null,
    memberRuleTotal: hasMembership ? membersKnown : null,
    sectionMemberRule: hasMembership ? { met: sectionMemberRuleMet, total: sectionChapters } : null,
    studentMemberRule: hasMembership ? { met: studentMemberRuleMet, total: studentBranchChapters } : null,
    meetingRuleMet: hasActivity ? meetingRuleMet : null,
    meetingRuleKnown: hasActivity ? meetingRuleKnown : null,
    sectionMeetingRule: hasActivity ? { met: sectionMeetingRuleMet, total: sectionChapters } : null,
    studentMeetingRule: hasActivity ? { met: studentMeetingRuleMet, total: studentBranchChapters } : null,
    meetingsMissing: hasActivity ? meetingsMissing : 0,
    rebateEligible: hasMembership && hasActivity ? rebateEligible : null,
    rebateUsd: hasMembership && hasActivity ? rebateUsd : null,
    sectionsWithOnlyStudentBranches: hasMembership ? sectionsWithOnlyStudentBranches(chapters) : null,
    formedInFocusYear: hasMembership ? formedInFocusYear : null,
    focusYear: hasMembership ? year : null,
    qualifyingMembers: hasMembership ? qualifyingMembers : null,
    januaryFirst2015,
  };
}

export function sectionsWithOnlyStudentBranches(chapters: ScoredChapter[]): number {
  const groups = new Map<string, { section: number; student: number }>();
  for (const chapter of chapters) {
    if (!chapter.regionCode || !chapter.sectionSlug) continue;
    const key = `${chapter.regionCode}|${chapter.sectionSlug}`;
    const group = groups.get(key) ?? { section: 0, student: 0 };
    if (chapter.kind === "section") group.section += 1;
    else group.student += 1;
    groups.set(key, group);
  }
  let count = 0;
  for (const group of groups.values()) {
    if (group.student > 0 && group.section === 0) count += 1;
  }
  return count;
}

export function regionSummaries(chapters: ScoredChapter[]): RegionSummary[] {
  const groups = new Map<string, RegionSummary>();
  for (const chapter of chapters) {
    if (!chapter.regionCode || !chapter.regionLabel) continue;
    let row = groups.get(chapter.regionCode);
    if (!row) {
      row = emptyRegion(chapter.regionCode, chapter.regionLabel);
      groups.set(chapter.regionCode, row);
    }
    addCounts(row, chapter);
  }
  return [...groups.values()].sort(
    (left, right) => regionOrder(left.code) - regionOrder(right.code) || left.label.localeCompare(right.label),
  );
}

export function sectionSummaries(chapters: ScoredChapter[]): SectionSummary[] {
  const groups = new Map<string, SectionSummary>();
  for (const chapter of chapters) {
    if (!chapter.regionCode || !chapter.sectionSlug || !chapter.sectionName || !chapter.regionLabel) continue;
    const key = `${chapter.regionCode}|${chapter.sectionSlug}`;
    let row = groups.get(key);
    if (!row) {
      row = {
        key,
        regionCode: chapter.regionCode,
        regionLabel: chapter.regionLabel,
        sectionName: chapter.sectionName,
        sectionSlug: chapter.sectionSlug,
        href: chapterSectionPath(chapter.regionCode, chapter.sectionSlug),
        ...emptyCounts(),
      };
      groups.set(key, row);
    }
    addCounts(row, chapter);
  }
  return [...groups.values()].sort((left, right) => left.sectionName.localeCompare(right.sectionName));
}

export function sumRegionRows(rows: RegionSummary[]): RegionSummary {
  return rows.reduce(
    (total, row) => ({
      code: "total",
      label: "Total",
      href: "",
      totalMembers: total.totalMembers + row.totalMembers,
      sectionChapters: total.sectionChapters + row.sectionChapters,
      jointSectionChapters: total.jointSectionChapters + row.jointSectionChapters,
      sectionMemberRuleMet: total.sectionMemberRuleMet + row.sectionMemberRuleMet,
      sectionMeetingRuleMet: total.sectionMeetingRuleMet + row.sectionMeetingRuleMet,
      sectionVitalityMet: total.sectionVitalityMet + row.sectionVitalityMet,
      studentMembers: total.studentMembers + row.studentMembers,
      studentBranchChapters: total.studentBranchChapters + row.studentBranchChapters,
      jointStudentBranchChapters: total.jointStudentBranchChapters + row.jointStudentBranchChapters,
      studentMemberRuleMet: total.studentMemberRuleMet + row.studentMemberRuleMet,
      studentMeetingRuleMet: total.studentMeetingRuleMet + row.studentMeetingRuleMet,
      studentVitalityMet: total.studentVitalityMet + row.studentVitalityMet,
    }),
    emptyRegion("total", "Total"),
  );
}

export function sumSectionRows(rows: SectionSummary[]): SectionSummary {
  return rows.reduce(
    (total, row) => ({
      key: "total",
      regionCode: "",
      regionLabel: "",
      sectionName: "Total",
      sectionSlug: "",
      href: "",
      totalMembers: total.totalMembers + row.totalMembers,
      sectionChapters: total.sectionChapters + row.sectionChapters,
      jointSectionChapters: total.jointSectionChapters + row.jointSectionChapters,
      sectionMemberRuleMet: total.sectionMemberRuleMet + row.sectionMemberRuleMet,
      sectionMeetingRuleMet: total.sectionMeetingRuleMet + row.sectionMeetingRuleMet,
      sectionVitalityMet: total.sectionVitalityMet + row.sectionVitalityMet,
      studentMembers: total.studentMembers + row.studentMembers,
      studentBranchChapters: total.studentBranchChapters + row.studentBranchChapters,
      jointStudentBranchChapters: total.jointStudentBranchChapters + row.jointStudentBranchChapters,
      studentMemberRuleMet: total.studentMemberRuleMet + row.studentMemberRuleMet,
      studentMeetingRuleMet: total.studentMeetingRuleMet + row.studentMeetingRuleMet,
      studentVitalityMet: total.studentVitalityMet + row.studentVitalityMet,
    }),
    {
      key: "total",
      regionCode: "",
      regionLabel: "",
      sectionName: "Total",
      sectionSlug: "",
      href: "",
      ...emptyCounts(),
    },
  );
}

export function growthPoints(
  chapters: ScoredChapter[],
  filter: GrowthKindFilter = "all",
  referenceYear = new Date().getFullYear(),
): GrowthPoint[] {
  const byYear = new Map<number, GrowthPoint>();
  for (const chapter of chapters) {
    if (!matchesGrowthFilter(chapter.kind, filter) || chapter.formedYear == null) continue;
    if (!formedYearInGrowthWindow(chapter.formedYear, referenceYear)) continue;
    const point = byYear.get(chapter.formedYear) ?? { year: chapter.formedYear, section: 0, studentBranch: 0 };
    if (chapter.kind === "section") point.section += 1;
    else point.studentBranch += 1;
    byYear.set(chapter.formedYear, point);
  }
  return [...byYear.values()].sort((left, right) => left.year - right.year);
}

export function growthGrid(
  chapters: ScoredChapter[],
  filter: GrowthKindFilter = "all",
  referenceYear = new Date().getFullYear(),
): { years: number[]; rows: GrowthGridRow[] } {
  const points = growthPoints(chapters, filter, referenceYear);
  const years = points.map((point) => point.year);
  const regions = new Map<string, GrowthGridRow>();
  for (const chapter of chapters) {
    if (!chapter.regionLabel || !matchesGrowthFilter(chapter.kind, filter) || chapter.formedYear == null) continue;
    const label = chapter.regionLabel;
    let row = regions.get(label);
    if (!row) {
      row = { label, counts: years.map(() => 0) };
      regions.set(label, row);
    }
    const index = years.indexOf(chapter.formedYear);
    if (index >= 0) row.counts[index] += 1;
  }
  const rows = [...regions.values()].sort((left, right) =>
    left.label.localeCompare(right.label, undefined, { numeric: true }),
  );
  return { years, rows };
}

export function chaptersMissingFormedYear(chapters: ScoredChapter[], filter: GrowthKindFilter = "all"): number {
  return chapters.filter(
    (chapter) => chapter.regionCode != null && chapter.formedYear == null && matchesGrowthFilter(chapter.kind, filter),
  ).length;
}

export function januaryFirst2015Count(chapters: ScoredChapter[], filter: GrowthKindFilter = "all"): number {
  return chapters.filter(
    (chapter) => chapter.formedOnJanuaryFirst2015 && matchesGrowthFilter(chapter.kind, filter),
  ).length;
}

export function growthPointTotal(point: GrowthPoint, filter: GrowthKindFilter): number {
  if (filter === "section") return point.section;
  if (filter === "student-branch") return point.studentBranch;
  return point.section + point.studentBranch;
}

export function matchesGrowthFilter(kind: ChapterKind, filter: GrowthKindFilter): boolean {
  if (filter === "all") return true;
  return kind === filter;
}

function gradeTotals(counts: Map<string, number>): GradeTotal[] {
  const known = GRADE_ORDER.filter((grade) => (counts.get(grade) ?? 0) > 0).map((grade) => ({
    grade,
    count: counts.get(grade) ?? 0,
  }));
  const extra = [...counts.keys()]
    .filter((grade) => !GRADE_ORDER.includes(grade) && (counts.get(grade) ?? 0) > 0)
    .sort((left, right) => left.localeCompare(right))
    .map((grade) => ({ grade, count: counts.get(grade) ?? 0 }));
  return [...known, ...extra];
}

function eventCategoryTotals(counts: Record<string, number>): EventCategoryTotal[] {
  return Object.entries(counts)
    .filter(([, count]) => count > 0)
    .map(([label, count]) => ({ label, count }));
}

function emptyCounts() {
  return {
    totalMembers: 0,
    sectionChapters: 0,
    jointSectionChapters: 0,
    sectionMemberRuleMet: 0,
    sectionMeetingRuleMet: 0,
    sectionVitalityMet: 0,
    studentMembers: 0,
    studentBranchChapters: 0,
    jointStudentBranchChapters: 0,
    studentMemberRuleMet: 0,
    studentMeetingRuleMet: 0,
    studentVitalityMet: 0,
  };
}

function emptyRegion(code: string, label: string): RegionSummary {
  return {
    code,
    label,
    href: code === "total" ? "" : chapterRegionPath(code),
    ...emptyCounts(),
  };
}

function studentMemberGrades(grades: Record<string, number>): number {
  return STUDENT_BRANCH_QUALIFYING_GRADES.reduce((sum, grade) => sum + (grades[grade] ?? 0), 0);
}

function addCounts(
  row: {
    totalMembers: number;
    sectionChapters: number;
    jointSectionChapters: number;
    sectionMemberRuleMet: number;
    sectionMeetingRuleMet: number;
    sectionVitalityMet: number;
    studentMembers: number;
    studentBranchChapters: number;
    jointStudentBranchChapters: number;
    studentMemberRuleMet: number;
    studentMeetingRuleMet: number;
    studentVitalityMet: number;
  },
  chapter: ScoredChapter,
): void {
  const section = chapter.kind === "section";
  for (const count of Object.values(chapter.grades)) row.totalMembers += count;
  if (section) {
    row.sectionChapters += 1;
    if (chapter.joint) row.jointSectionChapters += 1;
  } else {
    row.studentBranchChapters += 1;
    if (chapter.joint) row.jointStudentBranchChapters += 1;
    row.studentMembers += studentMemberGrades(chapter.grades);
  }
  if (chapter.qualifyingMembers != null && chapter.qualifyingMembers >= memberMinimum(chapter.kind)) {
    if (section) row.sectionMemberRuleMet += 1;
    else row.studentMemberRuleMet += 1;
  }
  if (chapter.meetings === "counted" && (chapter.tech ?? 0) >= MIN_TECHNICAL_MEETINGS) {
    if (section) row.sectionMeetingRuleMet += 1;
    else row.studentMeetingRuleMet += 1;
  }
  if (section && chapter.status === "rebate-eligible") row.sectionVitalityMet += 1;
  if (!section && chapter.status === "meets-both") row.studentVitalityMet += 1;
}

function regionOrder(code: string): number {
  const match = /^R(\d+)$/.exec(code);
  return match ? Number(match[1]) : 999;
}
