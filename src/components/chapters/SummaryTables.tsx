import { Link } from "react-router-dom";
import { formatNumber, formatPercent } from "../../domain/format";
import {
  sumRegionRows,
  sumSectionRows,
  type RegionSummary,
  type SectionSummary,
} from "../../chapters/metrics";
import { TableScroll, VISIBLE_TABLE_ROWS } from "../TableScroll";

function vitalityCell(met: number, total: number, ready: boolean) {
  if (total === 0) return "—";
  if (!ready) return "—";
  return `${formatNumber(met)} (${formatPercent(met / total)})`;
}

function SummaryCells({
  row,
  hasActivity,
  hasMembership,
}: {
  row: RegionSummary | SectionSummary;
  hasActivity: boolean;
  hasMembership: boolean;
}) {
  return (
    <>
      <td className="num">{hasMembership ? formatNumber(row.totalMembers) : "—"}</td>
      <td className="num after-vitality">{formatNumber(row.sectionChapters)}</td>
      <td className="num">{formatNumber(row.jointSectionChapters)}</td>
      <td className="num" title="Section chapters with at least 12 qualifying members.">
        {hasMembership ? formatNumber(row.sectionMemberRuleMet) : "—"}
      </td>
      <td className="num" title="Section chapters with at least 2 technical meetings reported.">
        {hasActivity ? formatNumber(row.sectionMeetingRuleMet) : "—"}
      </td>
      <td
        className="num"
        title="Section chapters that meet both the member minimum and the two-meeting rule."
      >
        {vitalityCell(row.sectionVitalityMet, row.sectionChapters, hasMembership && hasActivity)}
      </td>
      <td className="num after-vitality" title="Student Member plus Graduate Student Member in student branch chapters.">
        {hasMembership ? formatNumber(row.studentMembers) : "—"}
      </td>
      <td className="num">{formatNumber(row.studentBranchChapters)}</td>
      <td className="num">{formatNumber(row.jointStudentBranchChapters)}</td>
      <td className="num" title="Student branch chapters with at least 5 qualifying members.">
        {hasMembership ? formatNumber(row.studentMemberRuleMet) : "—"}
      </td>
      <td className="num" title="Student branch chapters with at least 2 technical meetings reported.">
        {hasActivity ? formatNumber(row.studentMeetingRuleMet) : "—"}
      </td>
      <td
        className="num"
        title="Student branch chapters that meet both the member minimum and the two-meeting rule."
      >
        {vitalityCell(row.studentVitalityMet, row.studentBranchChapters, hasMembership && hasActivity)}
      </td>
    </>
  );
}

function SummaryColumnHeaders() {
  return (
    <tr>
      <th scope="col" className="num after-vitality">
        Chapters
      </th>
      <th scope="col" className="num">
        Joint
      </th>
      <th scope="col" className="num" title="Chapters with at least 12 qualifying members.">
        ≥12 Members
      </th>
      <th scope="col" className="num" title="Chapters with at least 2 technical meetings reported.">
        ≥2 Tech Events
      </th>
      <th scope="col" className="num" title="Both rules met; section rebate allowance applies.">
        Vitality
      </th>
      <th scope="col" className="num after-vitality" title="Student Member plus Graduate Student Member.">
        Student + GSM
      </th>
      <th scope="col" className="num">
        Chapters
      </th>
      <th scope="col" className="num">
        Joint
      </th>
      <th scope="col" className="num" title="Chapters with at least 5 qualifying members.">
        ≥5 Members
      </th>
      <th scope="col" className="num" title="Chapters with at least 2 technical meetings reported.">
        ≥2 Tech Events
      </th>
      <th scope="col" className="num" title="Both rules met.">
        Vitality
      </th>
    </tr>
  );
}

export function RegionSummaryTable({
  rows,
  hasActivity,
  hasMembership,
}: {
  rows: RegionSummary[];
  hasActivity: boolean;
  hasMembership: boolean;
}) {
  if (rows.length === 0) return null;
  const total = sumRegionRows(rows);
  return (
    <section className="panel">
      <h2>Regions</h2>
      <TableScroll captionId="chapter-regions" rowCount={rows.length}>
        <table className="data-table summary-table">
          <caption id="chapter-regions" className="table-caption">
            Chapter counts by region
          </caption>
          <thead>
            <tr>
              <th scope="col" rowSpan={2} className="sticky-col">
                Region
              </th>
              <th scope="col" rowSpan={2} className="num">
                Members
              </th>
              <th scope="colgroup" colSpan={5} className="group-heading after-vitality">
                Section chapters
              </th>
              <th scope="colgroup" colSpan={6} className="group-heading after-vitality">
                Student branch chapters
              </th>
            </tr>
            <SummaryColumnHeaders />
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.code}>
                <th scope="row" className="sticky-col">
                  <Link to={row.href}>{row.label}</Link>
                </th>
                <SummaryCells row={row} hasActivity={hasActivity} hasMembership={hasMembership} />
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className="sticky-col">
                Total
              </th>
              <SummaryCells row={total} hasActivity={hasActivity} hasMembership={hasMembership} />
            </tr>
          </tfoot>
        </table>
      </TableScroll>
    </section>
  );
}

export function SectionSummaryTable({
  rows,
  hasActivity,
  hasMembership,
}: {
  rows: SectionSummary[];
  hasActivity: boolean;
  hasMembership: boolean;
}) {
  if (rows.length === 0) return null;
  const total = sumSectionRows(rows);
  return (
    <section className="panel">
      <h2>Sections</h2>
      <TableScroll captionId="chapter-sections" rowCount={rows.length} maxVisibleRows={VISIBLE_TABLE_ROWS}>
        <table className="data-table summary-table">
          <caption id="chapter-sections" className="table-caption">
            Chapter counts by section
          </caption>
          <thead>
            <tr>
              <th scope="col" rowSpan={2} className="sticky-col">
                Section
              </th>
              <th scope="col" rowSpan={2} className="num">
                Members
              </th>
              <th scope="colgroup" colSpan={5} className="group-heading after-vitality">
                Section chapters
              </th>
              <th scope="colgroup" colSpan={6} className="group-heading after-vitality">
                Student branch chapters
              </th>
            </tr>
            <SummaryColumnHeaders />
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.key}>
                <th scope="row" className="sticky-col">
                  <Link to={row.href}>{row.sectionName}</Link>
                </th>
                <SummaryCells row={row} hasActivity={hasActivity} hasMembership={hasMembership} />
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className="sticky-col">
                Total
              </th>
              <SummaryCells row={total} hasActivity={hasActivity} hasMembership={hasMembership} />
            </tr>
          </tfoot>
        </table>
      </TableScroll>
    </section>
  );
}
