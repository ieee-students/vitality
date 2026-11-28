export type ChapterKind = "section" | "student-branch";

export type MeetingState = "not-loaded" | "missing" | "counted";

export type ChapterStatus =
  | "rebate-eligible"
  | "meets-both"
  | "members-short"
  | "meetings-short"
  | "both-short"
  | "meetings-not-loaded"
  | "not-in-activity"
  | "members-not-loaded";

export interface ScoredChapter {
  id: string;
  name: string;
  kind: ChapterKind;
  joint: boolean;
  regionCode: string | null;
  regionLabel: string | null;
  sectionName: string | null;
  sectionSlug: string | null;
  href: string | null;
  formedDisplay: string;
  formedYear: number | null;
  formedOnJanuaryFirst2015: boolean;
  grades: Record<string, number>;
  studentMembers: number | null;
  qualifyingMembers: number | null;
  meetings: MeetingState;
  tech: number | null;
  prof: number | null;
  nonTech: number | null;
  admin: number | null;
  hum: number | null;
  preU: number | null;
  totalEvents: number | null;
  status: ChapterStatus;
  rebateUsd: number | null;
}

export type SideRole = "unplaced" | "related" | "society" | "placeholder";

export interface SideUnit {
  name: string;
  role: SideRole;
  kind: ChapterKind | null;
  joint: boolean;
  tech: number;
  prof: number;
  nonTech: number;
  admin: number;
  hum: number;
  preU: number;
  total: number;
  qualifyingMembers: number | null;
}

export interface ChapterModel {
  society: string;
  societyCode: string;
  societies: string[];
  hasMembership: boolean;
  hasActivity: boolean;
  activityYear: number | null;
  chapters: ScoredChapter[];
  unplaced: SideUnit[];
  related: SideUnit[];
  otherUnits: SideUnit[];
}
