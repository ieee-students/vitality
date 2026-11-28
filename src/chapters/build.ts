import { slugify } from "../domain/regions";
import {
  chapterKind,
  dominantSocietyCode,
  isJointChapter,
  isPlaceholderUnit,
  looksLikeSocietyRow,
  nameHasCode,
  normalizeOuName,
} from "./names";
import { parseActivityPaste, type ActivityRow } from "./parseActivity";
import { parseMembership, type MembershipUnit } from "./parseMembership";
import { chapterSectionPath } from "./paths";
import { qualifyingMemberCount, scoreChapter, studentMemberCount } from "./score";
import type { ChapterModel, ScoredChapter, SideRole, SideUnit } from "./types";

export interface BuildChapterInput {
  membershipText: string | null;
  activityText: string | null;
  activityYear: number | null;
  selectedSociety?: string | null;
}

export function buildChapterModel(input: BuildChapterInput): ChapterModel {
  const membership = input.membershipText ? parseMembership(input.membershipText) : [];
  const activity = input.activityText ? parseActivityPaste(input.activityText) : [];
  const societies = societyChoices(membership);
  const society = chooseSociety(societies, input.selectedSociety ?? null);
  const units = society ? membership.filter((unit) => unit.society === society) : [];
  const societyCode = dominantSocietyCode(units.map((unit) => unit.name)) || dominantSocietyCode(activity.map((row) => row.name));
  const societyName = society || inferSocietyName(activity) || "Chapters";
  const activityByName = indexActivity(activity);

  if (units.length > 0) {
    return modelFromMembership({
      societyName,
      societyCode,
      societies,
      units,
      activityByName,
      activityYear: input.activityYear,
      hasActivity: activity.length > 0,
    });
  }

  return modelFromActivity({
    societyName,
    societyCode,
    activity,
    activityYear: input.activityYear,
  });
}

function societyChoices(units: MembershipUnit[]): string[] {
  const counts = new Map<string, number>();
  for (const unit of units) counts.set(unit.society, (counts.get(unit.society) ?? 0) + 1);
  return [...counts.entries()]
    .sort((left, right) => right[1] - left[1] || left[0].localeCompare(right[0]))
    .map(([name]) => name);
}

function chooseSociety(societies: string[], selected: string | null): string {
  if (selected && societies.includes(selected)) return selected;
  return societies[0] ?? "";
}

function inferSocietyName(rows: ActivityRow[]): string {
  const candidates = rows.filter((row) => looksLikeSocietyRow(row.name));
  candidates.sort((left, right) => right.total - left.total || left.name.localeCompare(right.name));
  return candidates[0]?.name ?? "";
}

function indexActivity(rows: ActivityRow[]): Map<string, ActivityRow> {
  const indexed = new Map<string, ActivityRow>();
  for (const row of rows) indexed.set(normalizeOuName(row.name), row);
  return indexed;
}

function modelFromMembership(input: {
  societyName: string;
  societyCode: string;
  societies: string[];
  units: MembershipUnit[];
  activityByName: Map<string, ActivityRow>;
  activityYear: number | null;
  hasActivity: boolean;
}): ChapterModel {
  const usedIds = new Set<string>();
  const matched = new Set<string>();
  const chapters = input.units.map((unit) => {
    const key = normalizeOuName(unit.name);
    const activity = input.activityByName.get(key);
    if (activity) matched.add(key);
    const meetings = !input.hasActivity ? "not-loaded" : activity ? "counted" : "missing";
    const qualifying = qualifyingMemberCount(unit.kind, unit.grades);
    const scored = scoreChapter({
      kind: unit.kind,
      qualifying,
      meetings,
      tech: activity?.tech ?? null,
    });
    const href =
      unit.regionCode && unit.sectionSlug ? chapterSectionPath(unit.regionCode, unit.sectionSlug) : null;
    return {
      id: uniqueId(unit.name, usedIds),
      name: unit.name,
      kind: unit.kind,
      joint: unit.joint,
      regionCode: unit.regionCode,
      regionLabel: unit.regionLabel,
      sectionName: unit.sectionName,
      sectionSlug: unit.sectionSlug,
      href,
      formedDisplay: unit.formedDisplay,
      formedYear: unit.formedYear,
      formedOnJanuaryFirst2015: unit.formedOnJanuaryFirst2015,
      grades: unit.grades,
      studentMembers: studentMemberCount(unit.grades),
      qualifyingMembers: qualifying,
      meetings,
      tech: activity ? activity.tech : null,
      prof: activity ? activity.prof : null,
      nonTech: activity ? activity.nonTech : null,
      admin: activity ? activity.admin : null,
      hum: activity ? activity.hum : null,
      preU: activity ? activity.preU : null,
      totalEvents: activity ? activity.total : null,
      status: scored.status,
      rebateUsd: scored.rebateUsd,
    } satisfies ScoredChapter;
  });

  const unplaced: SideUnit[] = [];
  const related: SideUnit[] = [];
  const otherUnits: SideUnit[] = [];
  for (const [key, row] of input.activityByName) {
    if (matched.has(key)) continue;
    const role = sideRole(row.name, input.societyName, input.societyCode);
    const side = sideUnit(row, role);
    if (role === "unplaced") unplaced.push(side);
    else if (role === "related") related.push(side);
    else otherUnits.push(side);
  }

  return {
    society: input.societyName,
    societyCode: input.societyCode,
    societies: input.societies,
    hasMembership: true,
    hasActivity: input.hasActivity,
    activityYear: input.hasActivity ? input.activityYear : null,
    chapters,
    unplaced,
    related,
    otherUnits,
  };
}

function modelFromActivity(input: {
  societyName: string;
  societyCode: string;
  activity: ActivityRow[];
  activityYear: number | null;
}): ChapterModel {
  const usedIds = new Set<string>();
  const chapters: ScoredChapter[] = [];
  const related: SideUnit[] = [];
  const otherUnits: SideUnit[] = [];
  for (const row of indexActivity(input.activity).values()) {
    const role = sideRole(row.name, input.societyName, input.societyCode);
    if (role === "unplaced") {
      const kind = chapterKind(row.name);
      const scored = scoreChapter({ kind, qualifying: null, meetings: "counted", tech: row.tech });
      chapters.push({
        id: uniqueId(row.name, usedIds),
        name: row.name,
        kind,
        joint: isJointChapter(row.name),
        regionCode: null,
        regionLabel: null,
        sectionName: null,
        sectionSlug: null,
        href: null,
        formedDisplay: "",
        formedYear: null,
        formedOnJanuaryFirst2015: false,
        grades: {},
        studentMembers: null,
        qualifyingMembers: null,
        meetings: "counted",
        tech: row.tech,
        prof: row.prof,
        nonTech: row.nonTech,
        admin: row.admin,
        hum: row.hum,
        preU: row.preU,
        totalEvents: row.total,
        status: scored.status,
        rebateUsd: null,
      });
      continue;
    }
    const side = sideUnit(row, role === "related" ? "related" : role);
    if (role === "related") related.push(side);
    else otherUnits.push(side);
  }

  return {
    society: input.societyName || "Chapters",
    societyCode: input.societyCode,
    societies: [],
    hasMembership: false,
    hasActivity: true,
    activityYear: input.activityYear,
    chapters,
    unplaced: [],
    related,
    otherUnits,
  };
}

function sideRole(name: string, societyName: string, societyCode: string): SideRole {
  if (societyName && normalizeOuName(name) === normalizeOuName(societyName)) return "society";
  if (isPlaceholderUnit(name)) return "placeholder";
  if (looksLikeSocietyRow(name)) return "society";
  if (!societyCode || nameHasCode(name, societyCode)) return "unplaced";
  return "related";
}

function sideUnit(row: ActivityRow, role: SideRole): SideUnit {
  const kind = role === "unplaced" || role === "related" ? chapterKind(row.name) : null;
  return {
    name: row.name,
    role,
    kind,
    joint: kind ? isJointChapter(row.name) : false,
    tech: row.tech,
    prof: row.prof,
    nonTech: row.nonTech,
    admin: row.admin,
    hum: row.hum,
    preU: row.preU,
    total: row.total,
    qualifyingMembers: role === "unplaced" ? 0 : null,
  };
}

function uniqueId(name: string, used: Set<string>): string {
  const base = slugify(name);
  let id = base || "chapter";
  let n = 2;
  while (used.has(id)) {
    id = `${base}-${n}`;
    n += 1;
  }
  used.add(id);
  return id;
}
