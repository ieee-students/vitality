import { useMemo, useRef, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  chapterStatusClass,
  chapterStatusLabel,
  chapterTotalMembers,
  chapterTypeLabel,
  gradesPresent,
  shortGradeLabel,
} from "../../chapters/labels";
import { chapterRegionPath } from "../../chapters/paths";
import type { ChapterKind, ScoredChapter } from "../../chapters/types";
import { formatNumber } from "../../domain/format";
import { TableScroll, VISIBLE_TABLE_ROWS } from "../TableScroll";
import { useVirtualRows } from "../useVirtualRows";

const GRADUATE_STUDENT_GRADE = "Graduate Student Member";

type SortKey =
  | "name"
  | "type"
  | "region"
  | "section"
  | "formed"
  | "members"
  | "events"
  | "qualifying"
  | "graduates"
  | "students"
  | "tech"
  | "prof"
  | "nonTech"
  | "admin"
  | "hum"
  | "preU"
  | "status"
  | `grade:${string}`;

const NUMERIC_BASE = new Set<SortKey>([
  "formed",
  "members",
  "events",
  "qualifying",
  "graduates",
  "students",
  "tech",
  "prof",
  "nonTech",
  "admin",
  "hum",
  "preU",
]);

function isNumericKey(key: SortKey): boolean {
  return NUMERIC_BASE.has(key) || key.startsWith("grade:");
}

function gradeKey(grade: string): SortKey {
  return `grade:${grade}`;
}

function graduateStudentMembers(chapter: ScoredChapter): number | null {
  if (chapter.studentMembers == null) return null;
  return chapter.grades[GRADUATE_STUDENT_GRADE] ?? 0;
}

function cellValue(chapter: ScoredChapter, key: SortKey): string | number | null {
  if (key.startsWith("grade:")) {
    const grade = key.slice("grade:".length);
    return chapter.grades[grade] ?? 0;
  }
  switch (key) {
    case "name":
      return chapter.name;
    case "type":
      return chapterTypeLabel(chapter.kind, chapter.joint);
    case "region":
      return chapter.regionLabel;
    case "section":
      return chapter.sectionName;
    case "formed":
      return chapter.formedDisplay || chapter.formedYear;
    case "members":
      return chapterTotalMembers(chapter);
    case "events":
      return chapter.totalEvents;
    case "qualifying":
      return chapter.qualifyingMembers;
    case "graduates":
      return graduateStudentMembers(chapter);
    case "students":
      return chapter.studentMembers;
    case "tech":
      return chapter.tech;
    case "prof":
      return chapter.prof;
    case "nonTech":
      return chapter.nonTech;
    case "admin":
      return chapter.admin;
    case "hum":
      return chapter.hum;
    case "preU":
      return chapter.preU;
    case "status":
      return chapterStatusLabel(chapter.status, chapter.kind);
    default:
      return null;
  }
}

function compareChapters(left: ScoredChapter, right: ScoredChapter, key: SortKey, direction: "asc" | "desc"): number {
  const factor = direction === "asc" ? 1 : -1;
  const a = cellValue(left, key);
  const b = cellValue(right, key);
  if (a == null && b == null) return left.name.localeCompare(right.name);
  if (a == null) return 1;
  if (b == null) return -1;
  if (typeof a === "number" && typeof b === "number") return (a - b) * factor || left.name.localeCompare(right.name);
  return String(a).localeCompare(String(b), undefined, { numeric: true }) * factor || left.name.localeCompare(right.name);
}

function countText(value: number | null): string {
  return value == null ? "—" : formatNumber(value);
}

function sumField(rows: ScoredChapter[], field: keyof ScoredChapter): number {
  return rows.reduce((sum, chapter) => {
    const value = chapter[field];
    return sum + (typeof value === "number" ? value : 0);
  }, 0);
}

const TABLE_COPY: Record<
  ChapterKind,
  {
    title: string;
    search: string;
    lead: string;
    empty: string;
  }
> = {
  section: {
    title: "Section chapters",
    search: "Search section chapters",
    lead: "Section chapters and joint section chapters. Higher grade members are Graduate Student Member, Member, Senior Member, Fellow, Life Member, Life Senior, and Life Fellow. The minimum is 12. Student members are listed and do not count toward that minimum.",
    empty: "No section chapters in this view.",
  },
  "student-branch": {
    title: "Student branch chapters",
    search: "Search student branch chapters",
    lead: "Student branch chapters and joint student branch chapters. Qualifying members are Student Member and Graduate Student Member. The minimum is 5. These chapters do not receive the section-chapter rebate.",
    empty: "No student branch chapters in this view.",
  },
};

export function ChapterUnitTable({
  kind,
  chapters,
  showRegion,
  showSection,
  showGrades = false,
}: {
  kind: ChapterKind;
  chapters: ScoredChapter[];
  showRegion: boolean;
  showSection: boolean;
  showGrades?: boolean;
}) {
  const copy = TABLE_COPY[kind];
  const isSectionTable = kind === "section";
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState<{ key: SortKey; direction: "asc" | "desc" }>({ key: "name", direction: "asc" });
  const tableRef = useRef<HTMLTableElement>(null);
  const needle = query.trim().toLowerCase();
  const roster = useMemo(() => chapters.filter((chapter) => chapter.kind === kind), [chapters, kind]);
  const gradeColumns = useMemo(
    () => (showGrades ? gradesPresent(roster) : []),
    [roster, showGrades],
  );
  const filtered = useMemo(() => {
    const rows = needle
      ? roster.filter((chapter) => {
          const haystack = [
            chapter.name,
            chapterTypeLabel(chapter.kind, chapter.joint),
            chapter.regionLabel ?? "",
            chapter.sectionName ?? "",
            chapterStatusLabel(chapter.status, chapter.kind),
          ]
            .join(" ")
            .toLowerCase();
          return haystack.includes(needle);
        })
      : roster;
    return [...rows].sort((left, right) => compareChapters(left, right, sort.key, sort.direction));
  }, [needle, roster, sort.direction, sort.key]);

  const { visibleRows, startIndex, topSpacerHeight, bottomSpacerHeight, firstRowRef } = useVirtualRows({
    rows: filtered,
    tableRef,
    getAnchor: (row) => row.id,
  });

  function onSort(key: SortKey) {
    setSort((current) =>
      current.key === key
        ? { key, direction: current.direction === "asc" ? "desc" : "asc" }
        : { key, direction: isNumericKey(key) ? "desc" : "asc" },
    );
  }

  const columnCount =
    14 + (showRegion ? 1 : 0) + (showSection ? 1 : 0) + (showGrades ? 1 + gradeColumns.length : 0);
  const membersTotal = filtered.reduce((sum, chapter) => sum + (chapterTotalMembers(chapter) ?? 0), 0);
  const eventsTotal = sumField(filtered, "totalEvents");
  const qualifyingTotal = sumField(filtered, "qualifyingMembers");
  const graduateTotal = filtered.reduce((sum, chapter) => sum + (graduateStudentMembers(chapter) ?? 0), 0);
  const studentTotal = sumField(filtered, "studentMembers");
  const techTotal = sumField(filtered, "tech");
  const profTotal = sumField(filtered, "prof");
  const nonTechTotal = sumField(filtered, "nonTech");
  const adminTotal = sumField(filtered, "admin");
  const humTotal = sumField(filtered, "hum");
  const preUTotal = sumField(filtered, "preU");
  const gradeTotals = gradeColumns.map((grade) =>
    filtered.reduce((sum, chapter) => sum + (chapter.grades[grade] ?? 0), 0),
  );

  function header(key: SortKey, label: string, className?: string, hint?: string) {
    const ariaSort = sort.key === key ? (sort.direction === "asc" ? "ascending" : "descending") : "none";
    return (
      <th scope="col" className={className} aria-sort={ariaSort} title={hint}>
        <button type="button" onClick={() => onSort(key)}>
          {label}
        </button>
      </th>
    );
  }

  function spacer(height: number, key: string): ReactNode {
    if (height <= 0) return null;
    return (
      <tr key={key} aria-hidden="true" style={{ height: `${height}px` }}>
        <td colSpan={columnCount} style={{ height: `${height}px`, padding: 0, border: 0, background: "transparent" }} />
      </tr>
    );
  }

  if (roster.length === 0) {
    return (
      <section className="panel">
        <h2>{copy.title}</h2>
        <p className="panel-lead">{copy.empty}</p>
      </section>
    );
  }

  const captionId = kind === "section" ? "section-chapter-units" : "student-branch-chapter-units";

  return (
    <section className="panel">
      <div className="table-toolbar">
        <h2>{copy.title}</h2>
        <div className="table-search">
          <label className="search">
            <span className="sr-only">{copy.search}</span>
            <input value={query} placeholder={copy.search} onChange={(event) => setQuery(event.target.value)} />
          </label>
        </div>
      </div>
      <p className="panel-lead">{copy.lead} Technical meetings are the Tech column.</p>
      <TableScroll captionId={captionId} rowCount={filtered.length} maxVisibleRows={VISIBLE_TABLE_ROWS}>
        <table ref={tableRef} className="data-table chapter-table">
          <caption id={captionId} className="table-caption">
            {copy.title} in this view
          </caption>
          <thead>
            <tr>
              {header("name", "Name", "sticky-col")}
              {header("type", "Type")}
              {showRegion ? header("region", "Region") : null}
              {showSection ? header("section", "Section") : null}
              {header("formed", "Formed", "num")}
              {showGrades ? header("members", "Members", "num", "All grades reported for this chapter.") : null}
              {gradeColumns.map((grade) =>
                header(gradeKey(grade), shortGradeLabel(grade), "num", grade),
              )}
              {isSectionTable ? (
                <>
                  {header(
                    "qualifying",
                    "Higher grade members",
                    "num",
                    "Higher grade members that count toward the section-chapter minimum of 12.",
                  )}
                  {header("students", "Student members", "num", "Student members do not count toward the 12.")}
                </>
              ) : (
                <>
                  {header(
                    "graduates",
                    "Graduate Student members",
                    "num",
                    "Graduate Student Member grade. Counts toward the student branch chapter minimum of 5.",
                  )}
                  {header(
                    "students",
                    "Student members",
                    "num",
                    "Student Member grade. Counts toward the student branch chapter minimum of 5.",
                  )}
                </>
              )}
              {header("members", "Total members", "num", "All grades reported for this chapter.")}
              {header("events", "Total Events", "num", "All reported event categories for this chapter.")}
              {header("tech", "Tech", "num", "Technical meetings. Two are required.")}
              {header("prof", "Prof", "num")}
              {header("nonTech", "Non-tech", "num")}
              {header("admin", "Admin", "num")}
              {header("hum", "Hum", "num")}
              {header("preU", "Pre-U", "num")}
              {header("status", "Status")}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 ? (
              <tr>
                <td colSpan={columnCount}>No {copy.title.toLowerCase()} match that search.</td>
              </tr>
            ) : (
              <>
                {spacer(topSpacerHeight, "top")}
                {visibleRows.map((chapter, index) => (
                  <tr key={chapter.id} id={chapter.id} ref={startIndex === 0 && index === 0 ? firstRowRef : undefined}>
                    <th scope="row" className="sticky-col">
                      {chapter.name}
                    </th>
                    <td>{chapterTypeLabel(chapter.kind, chapter.joint)}</td>
                    {showRegion ? (
                      <td>
                        {chapter.regionCode && chapter.regionLabel ? (
                          <Link to={chapterRegionPath(chapter.regionCode)}>{chapter.regionLabel}</Link>
                        ) : (
                          "—"
                        )}
                      </td>
                    ) : null}
                    {showSection ? (
                      <td>
                        {chapter.href && chapter.sectionName ? (
                          <Link to={chapter.href}>{chapter.sectionName}</Link>
                        ) : (
                          (chapter.sectionName ?? "—")
                        )}
                      </td>
                    ) : null}
                    <td className="num">{chapter.formedDisplay || "—"}</td>
                    {showGrades ? <td className="num">{countText(chapterTotalMembers(chapter))}</td> : null}
                    {gradeColumns.map((grade) => {
                      const count = chapter.grades[grade] ?? 0;
                      return (
                        <td key={grade} className={`num${count === 0 ? " is-zero" : ""}`}>
                          {count > 0 ? formatNumber(count) : "–"}
                        </td>
                      );
                    })}
                    {isSectionTable ? (
                      <td className="num">{countText(chapter.qualifyingMembers)}</td>
                    ) : (
                      <td className="num">{countText(graduateStudentMembers(chapter))}</td>
                    )}
                    <td className="num">{countText(chapter.studentMembers)}</td>
                    <td className="num">{countText(chapterTotalMembers(chapter))}</td>
                    <td className="num">{countText(chapter.totalEvents)}</td>
                    <td className="num">{countText(chapter.tech)}</td>
                    <td className="num">{countText(chapter.prof)}</td>
                    <td className="num">{countText(chapter.nonTech)}</td>
                    <td className="num">{countText(chapter.admin)}</td>
                    <td className="num">{countText(chapter.hum)}</td>
                    <td className="num">{countText(chapter.preU)}</td>
                    <td>
                      <span className={chapterStatusClass(chapter.status)}>
                        {chapterStatusLabel(chapter.status, chapter.kind)}
                      </span>
                    </td>
                  </tr>
                ))}
                {spacer(bottomSpacerHeight, "bottom")}
              </>
            )}
          </tbody>
          {filtered.length > 0 ? (
            <tfoot>
              <tr>
                <th scope="row" className="sticky-col">
                  {formatNumber(filtered.length)} listed
                </th>
                <td />
                {showRegion ? <td /> : null}
                {showSection ? <td /> : null}
                <td />
                {showGrades ? <td className="num">{formatNumber(membersTotal)}</td> : null}
                {gradeTotals.map((total, index) => (
                  <td key={gradeColumns[index]} className="num">
                    {formatNumber(total)}
                  </td>
                ))}
                <td className="num">{formatNumber(isSectionTable ? qualifyingTotal : graduateTotal)}</td>
                <td className="num">{formatNumber(studentTotal)}</td>
                <td className="num">{formatNumber(membersTotal)}</td>
                <td className="num">{formatNumber(eventsTotal)}</td>
                <td className="num">{formatNumber(techTotal)}</td>
                <td className="num">{formatNumber(profTotal)}</td>
                <td className="num">{formatNumber(nonTechTotal)}</td>
                <td className="num">{formatNumber(adminTotal)}</td>
                <td className="num">{formatNumber(humTotal)}</td>
                <td className="num">{formatNumber(preUTotal)}</td>
                <td />
              </tr>
            </tfoot>
          ) : null}
        </table>
      </TableScroll>
    </section>
  );
}
