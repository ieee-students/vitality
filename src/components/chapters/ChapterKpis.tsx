import { formatNumber, formatUsd } from "../../domain/format";
import type { ChapterKpis as Kpis, RuleCount } from "../../chapters/metrics";
import { SECTION_CHAPTER_MIN_MEMBERS, SECTION_CHAPTER_REBATE_USD, STUDENT_BRANCH_CHAPTER_MIN_MEMBERS } from "../../chapters/thresholds";

const GRADE_LABELS: Record<string, string> = {
  "Student Member": "Student",
  "Graduate Student Member": "Graduate student",
  "Associate Member": "Associate",
  Member: "Member",
  "Senior Member": "Senior",
  Fellow: "Fellow",
  "Life Member": "Life member",
  "Life Senior": "Life senior",
  "Life Fellow": "Life fellow",
  Affiliate: "Affiliate",
};

function gradeLabel(grade: string): string {
  return GRADE_LABELS[grade] ?? grade;
}

function RuleSplit({
  section,
  student,
  sectionDetail,
  studentDetail,
}: {
  section: RuleCount | null;
  student: RuleCount | null;
  sectionDetail: string;
  studentDetail: string;
}) {
  if (!section || !student) return <p className="kpi-value">—</p>;
  return (
    <div className="kpi-pair">
      {section.total > 0 ? (
        <p>
          <strong>{formatNumber(section.met)}</strong>
          <span>
            of {formatNumber(section.total)} section {section.total === 1 ? "chapter" : "chapters"}
            {sectionDetail}
          </span>
        </p>
      ) : null}
      {student.total > 0 ? (
        <p>
          <strong>{formatNumber(student.met)}</strong>
          <span>
            of {formatNumber(student.total)} student branch {student.total === 1 ? "chapter" : "chapters"}
            {studentDetail}
          </span>
        </p>
      ) : null}
    </div>
  );
}

export function ChapterKpis({ kpis }: { kpis: Kpis }) {
  return (
    <section className="chapter-kpi-grid" aria-label="Chapter summary">
      <article className="kpi-card">
        <h2>Members</h2>
        <p className="kpi-value">{kpis.totalMembers == null ? "—" : formatNumber(kpis.totalMembers)}</p>
        {kpis.grades.length > 0 ? (
          <p className="member-breakdown">
            {kpis.grades.map((grade) => `${gradeLabel(grade.grade)} ${formatNumber(grade.count)}`).join(" · ")}
          </p>
        ) : (
          <p className="kpi-note">Add the membership CSV to see the headcount.</p>
        )}
      </article>
      <article className="kpi-card">
        <h2>Events</h2>
        <p className="kpi-value">{kpis.totalEvents == null ? "—" : formatNumber(kpis.totalEvents)}</p>
        {kpis.eventCategories.length > 0 ? (
          <p className="member-breakdown">
            {kpis.eventCategories.map((category) => `${category.label} ${formatNumber(category.count)}`).join(" · ")}
          </p>
        ) : (
          <p className="kpi-note">Add the vTools activity table to see reported events.</p>
        )}
      </article>
      <article className="kpi-card">
        <h2>Technical events</h2>
        <p className="kpi-value">{kpis.technicalEvents == null ? "—" : formatNumber(kpis.technicalEvents)}</p>
        <p className="kpi-note">
          {kpis.technicalEvents == null
            ? "Technical events are the vTools Tech column."
            : "Tech column only. The two-meeting rule uses this count."}
        </p>
      </article>
      <article className="kpi-card">
        <h2>Chapters</h2>
        <p className="kpi-value">{formatNumber(kpis.units)}</p>
        <p className="kpi-note">
          {formatNumber(kpis.sectionChapters)} section {kpis.sectionChapters === 1 ? "chapter" : "chapters"}
          {kpis.jointSectionChapters > 0 ? ` (${formatNumber(kpis.jointSectionChapters)} joint)` : ""}.{" "}
          {formatNumber(kpis.studentBranchChapters)} student branch{" "}
          {kpis.studentBranchChapters === 1 ? "chapter" : "chapters"}
          {kpis.jointStudentBranchChapters > 0 ? ` (${formatNumber(kpis.jointStudentBranchChapters)} joint)` : ""}.
        </p>
      </article>
      <article className="kpi-card">
        <h2>Member minimum</h2>
        <RuleSplit
          section={kpis.sectionMemberRule}
          student={kpis.studentMemberRule}
          sectionDetail={` meet ${SECTION_CHAPTER_MIN_MEMBERS}`}
          studentDetail={` meet ${STUDENT_BRANCH_CHAPTER_MIN_MEMBERS}`}
        />
        {kpis.sectionMemberRule ? (
          <p className="kpi-note">Section chapters need 12 qualifying members. Student branch chapters need 5.</p>
        ) : (
          <p className="kpi-note">Add the membership CSV to score the member minimum.</p>
        )}
      </article>
      <article className="kpi-card">
        <h2>Technical meetings</h2>
        <RuleSplit
          section={kpis.sectionMeetingRule}
          student={kpis.studentMeetingRule}
          sectionDetail=" have 2 or more"
          studentDetail=" have 2 or more"
        />
        {kpis.sectionMeetingRule ? (
          <p className="kpi-note">
            {kpis.meetingsMissing > 0
              ? `${formatNumber(kpis.meetingsMissing)} ${kpis.meetingsMissing === 1 ? "chapter is" : "chapters are"} not in the activity table and ${kpis.meetingsMissing === 1 ? "is" : "are"} not counted as meeting the rule.`
              : "At least 2 technical meetings."}
          </p>
        ) : (
          <p className="kpi-note">Add the vTools activity table to score the two-meeting rule.</p>
        )}
      </article>
      <article className="kpi-card">
        <h2>Rebate allowance</h2>
        <p className="kpi-value">{kpis.rebateUsd == null ? "—" : formatUsd(kpis.rebateUsd)}</p>
        <p className="kpi-note">
          {kpis.rebateEligible == null
            ? "A section chapter needs both the member minimum and 2 technical meetings."
            : `${formatNumber(kpis.rebateEligible)} section ${kpis.rebateEligible === 1 ? "chapter" : "chapters"} × ${formatUsd(SECTION_CHAPTER_REBATE_USD)}. This is the published allowance, not a payment. Student branch chapters are not included.`}
        </p>
      </article>
      <article className="kpi-card">
        <h2>Sections without a section chapter</h2>
        <p className="kpi-value">
          {kpis.sectionsWithOnlyStudentBranches == null ? "—" : formatNumber(kpis.sectionsWithOnlyStudentBranches)}
        </p>
        <p className="kpi-note">
          {kpis.sectionsWithOnlyStudentBranches == null
            ? "Section grouping comes from the membership file."
            : "Sections in this view that have student branch chapters and no section chapter."}
        </p>
      </article>
    </section>
  );
}
