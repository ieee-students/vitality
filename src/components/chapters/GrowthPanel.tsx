import { useState } from "react";
import { formatNumber } from "../../domain/format";
import {
  FORMED_YEAR_WINDOW,
  formedYearInGrowthWindow,
  growthGrid,
  growthPointTotal,
  growthPoints,
  growthWindow,
  januaryFirst2015Count,
  type GrowthKindFilter,
} from "../../chapters/metrics";
import type { ScoredChapter } from "../../chapters/types";

const FILTERS: { value: GrowthKindFilter; label: string }[] = [
  { value: "all", label: "Section + SB" },
  { value: "section", label: "Section" },
  { value: "student-branch", label: "Student branch" },
];

export function GrowthPanel({ chapters }: { chapters: ScoredChapter[] }) {
  const [filter, setFilter] = useState<GrowthKindFilter>("all");
  const window = growthWindow();
  const points = growthPoints(chapters, filter);
  const grid = growthGrid(chapters, filter);
  const januaryFirst2015 = januaryFirst2015Count(chapters, filter);
  if (points.length === 0) return null;

  const max = Math.max(...points.map((point) => growthPointTotal(point, filter)), 1);
  const summary = points
    .map((point) => {
      if (filter === "section") return `${point.year}: ${point.section} section`;
      if (filter === "student-branch") return `${point.year}: ${point.studentBranch} student branch`;
      return `${point.year}: ${point.section} section, ${point.studentBranch} student branch`;
    })
    .join("; ");

  const showLegend = filter === "all";

  const chart = (
    <div className="growth-chart-side">
      <div className="growth-side-head">
        <h2>Chapters by formed year</h2>
        {showLegend ? (
          <ul className="growth-legend">
            <li>
              <span className="growth-swatch growth-swatch-section" />
              Section
            </li>
            <li>
              <span className="growth-swatch growth-swatch-student" />
              Student branch
            </li>
          </ul>
        ) : null}
      </div>
      <div className="growth-chart" role="img" aria-label={`Chapters by formed year. ${summary}`}>
        {points.map((point) => {
          const total = growthPointTotal(point, filter);
          return (
            <div className="growth-col" key={point.year}>
              <div className="growth-plot">
                <div className="growth-bar" style={{ height: `${(total / max) * 100}%` }}>
                  <span className="growth-count">{formatNumber(total)}</span>
                  <span className="growth-stack">
                    {filter !== "section" && point.studentBranch > 0 ? (
                      <span className="growth-segment growth-segment-student" style={{ flexGrow: point.studentBranch }} />
                    ) : null}
                    {filter !== "student-branch" && point.section > 0 ? (
                      <span className="growth-segment growth-segment-section" style={{ flexGrow: point.section }} />
                    ) : null}
                  </span>
                </div>
              </div>
              <span className="growth-year">{point.year}</span>
            </div>
          );
        })}
      </div>
      <p className="growth-note">
        Last {FORMED_YEAR_WINDOW} years ({window.start}–{window.end}).
        {januaryFirst2015 > 0
          ? formedYearInGrowthWindow(2015)
            ? ` ${formatNumber(januaryFirst2015)} ${januaryFirst2015 === 1 ? "chapter has" : "chapters have"} a formed date of 1 January 2015, often the date stored for a chapter that already existed.`
            : ` ${formatNumber(januaryFirst2015)} ${januaryFirst2015 === 1 ? "chapter has" : "chapters have"} a formed date of 1 January 2015, often the date stored for a chapter that already existed, and ${januaryFirst2015 === 1 ? "is" : "are"} outside this window.`
          : null}
      </p>
    </div>
  );

  const matrix =
    grid.years.length > 0 && grid.rows.length > 0 ? (
      <div className="growth-matrix-wrap">
        <table className="growth-matrix">
          <caption>
            Formed year by region ({window.start}–{window.end})
          </caption>
          <thead>
            <tr>
              <th scope="col">Region</th>
              {grid.years.map((year) => (
                <th key={year} scope="col">
                  {year}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grid.rows.map((row) => (
              <tr key={row.label}>
                <th scope="row">{row.label}</th>
                {row.counts.map((count, index) => (
                  <td key={grid.years[index]} className={count === 0 ? "is-zero" : undefined}>
                    {count > 0 ? formatNumber(count) : "–"}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row">Total</th>
              {grid.years.map((year, index) => (
                <td key={year}>{formatNumber(grid.rows.reduce((sum, row) => sum + row.counts[index], 0))}</td>
              ))}
            </tr>
          </tfoot>
        </table>
      </div>
    ) : null;

  return (
    <section className="panel growth-panel">
      <div className="growth-toolbar">
        <div className="growth-filter" role="group" aria-label="Chapter type for formed-year charts">
          {FILTERS.map((option) => (
            <button
              key={option.value}
              type="button"
              className={filter === option.value ? "is-active" : undefined}
              aria-pressed={filter === option.value}
              onClick={() => setFilter(option.value)}
            >
              {option.label}
            </button>
          ))}
        </div>
      </div>
      <div className={matrix ? "growth-split" : undefined}>
        {chart}
        {matrix}
      </div>
    </section>
  );
}
