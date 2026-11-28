import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { buildChapterModel } from "./build";
import { decodeChapterBytes } from "./decode";
import { chapterKpis, chaptersMissingFormedYear, growthPoints, regionSummaries } from "./metrics";
import { chapterKind, isJointChapter, isSectionChapter } from "./names";
import { parseActivityPaste } from "./parseActivity";
import { parseMembership, sniffDelimiter } from "./parseMembership";
import { FIXTURE_ACTIVITY_YEAR } from "./thresholds";

const root = process.cwd();
const membershipPath = resolve(root, "samples/sample-chapters-membership.csv");
const activityPath = resolve(root, "samples/sample-chapters-activity.txt");

function readPair(): { membership: string; activity: string } {
  return {
    membership: readFileSync(membershipPath, "utf8"),
    activity: readFileSync(activityPath, "utf8"),
  };
}

describe("chapter fixtures", () => {
  it("keeps the public copies identical to the samples", () => {
    expect(readFileSync(resolve(root, "public/sample-chapters-membership.csv"), "utf8")).toBe(
      readFileSync(membershipPath, "utf8"),
    );
    expect(readFileSync(resolve(root, "public/sample-chapters-activity.txt"), "utf8")).toBe(
      readFileSync(activityPath, "utf8"),
    );
  });
});

describe("chapter names", () => {
  const sectionNames = [
    "Madras Section Chapter, EX07",
    "Kerala Section Jt. Chapter,PC26/EX07",
    "Binghamton Section Jt Chapter, RL07/EX07",
    "Tunisia Section JT Chapter, SIT30/EX07",
    "SCV/SF/OEB Jt. Section Chapter, EX07",
    "Indonesia Section Joint Chapter,OE22/EX07",
    "Nigeria Section Jt Chpt,MTT17/EX07",
    "Philadelphia Section Jt. Chap,EX07/SIT30",
    "Oklahoma City Section Joint Chap, EX07/EMB18",
    "Toronto Jt Ch,RL07/EX07",
    "Southeastern Michigan Section, Chapter EX07",
    "Austria/Czech/Hungary/Slovenia Jt Chapter,EX07",
    "Washington/Northern Virginia Jt Chapter,EX07",
    "UK and Ireland Section Jt Chapter, EX07/PC26",
  ];

  it("treats geographic chapter names as section chapters", () => {
    for (const name of sectionNames) expect(isSectionChapter(name), name).toBe(true);
  });

  it("treats a school name as a student branch chapter", () => {
    expect(isSectionChapter("Example Institute of Technology, EX07")).toBe(false);
    expect(chapterKind("Adi Shankara Inst of Eng and Tech,RA/BIO/NANO/SEN/SYS")).toBe("student-branch");
    expect(isJointChapter("Adi Shankara Inst of Eng and Tech,RA/BIO/NANO/SEN/SYS")).toBe(true);
    expect(isJointChapter("Example Institute of Technology, EX07")).toBe(false);
    expect(isJointChapter("Nanjing Section Chapter,EX07/CIS11")).toBe(true);
    expect(isSectionChapter("Nanjing Section Chapter,EX07/CIS11")).toBe(true);
  });
});

describe("chapter parsing", () => {
  it("sniffs a tab-separated export and a comma-separated export", () => {
    expect(sniffDelimiter("OU Name\tSociety\n")).toBe("\t");
    expect(sniffDelimiter("OU Name,Society\n")).toBe(",");
  });

  it("reads a UTF-16 membership file", () => {
    const text = [
      "OU Name\tSociety\tRegion Name\tRegion Geo SPO ID\tSection Geo SPO ID\tSection Name\tOU Formed Date\tGrade\tMember Count",
      "Cedar School, EX07\tIEEE Example Robotics Society\tRegion 8\tR8\tS1\tCedar Section\t1/2/2024\tStudent Member\t6",
    ].join("\n");
    const encoded = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(text, "utf16le")]);
    const units = parseMembership(decodeChapterBytes(new Uint8Array(encoded)));
    expect(units).toHaveLength(1);
    expect(units[0]?.grades["Student Member"]).toBe(6);
  });

  it("rejects an Excel workbook and accepts a quoted comma-separated name", () => {
    expect(() => decodeChapterBytes(Uint8Array.from([0x50, 0x4b, 0x03, 0x04]))).toThrow(/CSV/);
    const csv = [
      "OU Name,Society,Region Name,Region Geo SPO ID,Section Geo SPO ID,Section Name,OU Formed Date,Grade,Member Count",
      '"Harbor Section Chapter, EX07",IEEE Example Robotics Society,Region 10,R10,S1,Harbor Section,1/1/2015,Member,"1,308"',
    ].join("\n");
    const units = parseMembership(csv);
    expect(units[0]?.grades.Member).toBe(1308);
  });

  it("reads a one-line activity row and the wrapped paste", () => {
    const inline = parseActivityPaste(
      "Name\tProf\tTech\tNon-Tech\tAdmin\tHum\tPre-U\tTotal\nCedar School, EX07\t0\t2\t0\t0\t0\t0\t2\n",
    );
    expect(inline[0]).toMatchObject({ name: "Cedar School, EX07", tech: 2, total: 2 });
    const wrapped = parseActivityPaste(readFileSync(activityPath, "utf8"));
    expect(wrapped.some((row) => row.name === "Summit Section Chapter, EX07" && row.tech === 5)).toBe(true);
  });
});

describe("chapter model", () => {
  const { membership, activity } = readPair();

  function model() {
    return buildChapterModel({
      membershipText: membership,
      activityText: activity,
      activityYear: FIXTURE_ACTIVITY_YEAR,
    });
  }

  it("follows the society in the file", () => {
    const built = model();
    expect(built.society).toBe("IEEE Example Robotics Society");
    expect(built.societyCode).toBe("EX07");
    expect(built.societyCode).not.toBe("TEM14");
    expect(built.chapters).toHaveLength(10);
  });

  it("counts life grades toward the 12 and leaves students, associates, and affiliates out", () => {
    const harbor = model().chapters.find((chapter) => chapter.name === "Harbor Section Chapter, EX07");
    expect(harbor?.qualifyingMembers).toBe(12);
    expect(harbor?.studentMembers).toBe(40);
    expect(harbor?.status).toBe("rebate-eligible");
    expect(harbor?.rebateUsd).toBe(200);
  });

  it("scores meetings, rebate, and student branch chapters separately", () => {
    const built = model();
    const byName = new Map(built.chapters.map((chapter) => [chapter.name, chapter]));
    expect(byName.get("Northwind Section Chapter, EX07")?.status).toBe("meetings-short");
    expect(byName.get("Cedar Section Chapter, EX07")?.qualifyingMembers).toBe(6);
    expect(byName.get("Cedar Section Chapter, EX07")?.status).toBe("members-short");
    expect(byName.get("Example College of Science, EX07")?.tech).toBe(0);
    expect(byName.get("Example College of Science, EX07")?.status).toBe("both-short");
    expect(byName.get("Example Institute of Technology, EX07")?.status).toBe("meets-both");
    expect(byName.get("Example Institute of Technology, EX07")?.rebateUsd).toBeNull();
    expect(byName.get("River Polytechnic, EX07/BIO46")?.joint).toBe(true);
    expect(byName.get("Dune Section Chapter, EX07")?.status).toBe("not-in-activity");
    expect(byName.get("Dune Section Chapter, EX07")?.rebateUsd).toBeNull();
    expect(byName.get("Harbor Section Chapter, EX07")?.tech).toBe(2);

    const kpis = chapterKpis(built.chapters, built.activityYear, true, true);
    expect(kpis.sectionChapters).toBe(6);
    expect(kpis.jointSectionChapters).toBe(2);
    expect(kpis.studentBranchChapters).toBe(4);
    expect(kpis.jointStudentBranchChapters).toBe(1);
    expect(kpis.totalMembers).toBe(160);
    expect(kpis.grades.find((grade) => grade.grade === "Student Member")?.count).toBe(66);
    expect(kpis.grades.find((grade) => grade.grade === "Life Member")?.count).toBe(2);
    expect(kpis.totalEvents).toBe(24);
    expect(kpis.technicalEvents).toBe(19);
    expect(kpis.eventCategories).toEqual(
      expect.arrayContaining([
        { label: "Tech", count: 19 },
        { label: "Prof", count: expect.any(Number) },
      ]),
    );
    expect(kpis.eventCategories.reduce((sum, category) => sum + category.count, 0)).toBe(24);
    expect(kpis.memberRuleMet).toBe(8);
    expect(kpis.sectionMemberRule).toEqual({ met: 5, total: 6 });
    expect(kpis.studentMemberRule).toEqual({ met: 3, total: 4 });
    expect(kpis.meetingRuleMet).toBe(7);
    expect(kpis.meetingRuleKnown).toBe(9);
    expect(kpis.sectionMeetingRule).toEqual({ met: 4, total: 6 });
    expect(kpis.studentMeetingRule).toEqual({ met: 3, total: 4 });
    expect(kpis.meetingsMissing).toBe(1);
    expect(kpis.rebateEligible).toBe(3);
    expect(kpis.rebateUsd).toBe(600);
    expect(kpis.sectionsWithOnlyStudentBranches).toBe(1);
    expect(kpis.formedInFocusYear).toBe(1);
    expect(kpis.januaryFirst2015).toBe(2);
    expect(chaptersMissingFormedYear(built.chapters)).toBe(1);
    expect(growthPoints(built.chapters).find((point) => point.year === 2015)).toBeUndefined();
    expect(growthPoints(built.chapters).every((point) => point.year >= new Date().getFullYear() - 9)).toBe(true);
    expect(growthPoints(built.chapters).some((point) => point.year === 2026)).toBe(true);
    expect(regionSummaries(built.chapters).map((row) => row.code)).toEqual(["R1", "R6", "R8", "R10"]);
    const r10 = regionSummaries(built.chapters).find((row) => row.code === "R10");
    expect(r10?.totalMembers).toBeGreaterThan(0);
    expect(r10?.sectionVitalityMet).toBeGreaterThanOrEqual(0);
    expect(growthPoints(built.chapters, "section").every((point) => point.studentBranch === 0)).toBe(true);
    expect(growthPoints(built.chapters, "student-branch").every((point) => point.section === 0)).toBe(true);
  });

  it("does not join chapters that share only the text before the comma", () => {
    const built = model();
    expect(built.related.map((row) => row.name)).toContain("Harbor Section Chapter, SYS45");
    expect(built.unplaced.map((row) => row.name)).toEqual(["Summit Section Chapter, EX07"]);
    expect(built.unplaced[0]?.qualifyingMembers).toBe(0);
    expect(built.otherUnits.map((row) => row.name).sort()).toEqual([
      "EX-Editors",
      "IEEE Example Robotics Society",
    ]);
  });

  it("keeps membership results when the activity paste is absent", () => {
    const built = buildChapterModel({ membershipText: membership, activityText: null, activityYear: null });
    expect(built.chapters.every((chapter) => chapter.status === "meetings-not-loaded")).toBe(true);
    const kpis = chapterKpis(built.chapters, null, true, false);
    expect(kpis.rebateUsd).toBeNull();
    expect(kpis.totalMembers).toBe(160);
    expect(kpis.totalEvents).toBeNull();
    expect(kpis.technicalEvents).toBeNull();
    expect(kpis.memberRuleMet).toBe(8);
    expect(kpis.sectionMemberRule).toEqual({ met: 5, total: 6 });
    expect(kpis.studentMemberRule).toEqual({ met: 3, total: 4 });
    expect(kpis.meetingRuleMet).toBeNull();
    expect(kpis.sectionMeetingRule).toBeNull();
  });

  it("lists activity without treating missing members as a shortfall", () => {
    const built = buildChapterModel({
      membershipText: null,
      activityText: activity,
      activityYear: FIXTURE_ACTIVITY_YEAR,
    });
    expect(built.society).toBe("IEEE Example Robotics Society");
    expect(built.societyCode).toBe("EX07");
    expect(built.hasMembership).toBe(false);
    expect(built.chapters).toHaveLength(10);
    expect(built.chapters.every((chapter) => chapter.status === "members-not-loaded")).toBe(true);
    expect(built.related).toHaveLength(2);
    const kpis = chapterKpis(built.chapters, built.activityYear, false, true);
    expect(kpis.rebateUsd).toBeNull();
    expect(kpis.totalMembers).toBeNull();
    expect(kpis.sectionMemberRule).toBeNull();
    expect(kpis.meetingRuleMet).toBe(8);
    expect(kpis.sectionMeetingRule).toEqual({ met: 5, total: 6 });
    expect(kpis.studentMeetingRule).toEqual({ met: 3, total: 4 });
  });

  it("matches a name that differs only by spacing", () => {
    const built = buildChapterModel({
      membershipText: membership,
      activityText:
        "Name\tProf\tTech\tNon-Tech\tAdmin\tHum\tPre-U\tTotal\nExample  Institute of Technology, EX07\t0\t4\t0\t0\t0\t0\t4\n",
      activityYear: 2026,
    });
    expect(built.chapters.find((chapter) => chapter.name.startsWith("Example Institute"))?.tech).toBe(4);
  });

  it("can switch society when a file contains more than one", () => {
    const header =
      "OU Name\tSociety\tRegion Name\tRegion Geo SPO ID\tSection Geo SPO ID\tSection Name\tOU Formed Date\tGrade\tMember Count";
    const text = [
      header,
      "Harbor Section Chapter, EX07\tIEEE Example Robotics Society\tRegion 10\tR10\tS1\tHarbor Section\t1/1/2020\tMember\t12",
      "Cedar School, EX07\tIEEE Example Robotics Society\tRegion 10\tR10\tS1\tHarbor Section\t1/1/2020\tStudent Member\t5",
      "Oak Section Chapter, ZZ01\tIEEE Example Photonics Society\tRegion 8\tR8\tS2\tOak Section\t1/1/2021\tMember\t3",
    ].join("\n");
    const first = buildChapterModel({ membershipText: text, activityText: null, activityYear: null });
    expect(first.society).toBe("IEEE Example Robotics Society");
    expect(first.societies).toEqual(["IEEE Example Robotics Society", "IEEE Example Photonics Society"]);
    const second = buildChapterModel({
      membershipText: text,
      activityText: null,
      activityYear: null,
      selectedSociety: "IEEE Example Photonics Society",
    });
    expect(second.society).toBe("IEEE Example Photonics Society");
    expect(second.societyCode).toBe("ZZ01");
    expect(second.chapters).toHaveLength(1);
    expect(second.chapters[0]?.qualifyingMembers).toBe(3);
  });

  it("uses a multi-section chapter name as its section label", () => {
    const bay = model().chapters.find((chapter) => chapter.name.startsWith("Bay Jt."));
    expect(bay?.sectionName).toBe("Bay Jt. Section Chapter, EX07");
    expect(bay?.joint).toBe(true);
    expect(bay?.regionCode).toBe("R6");
  });
});
