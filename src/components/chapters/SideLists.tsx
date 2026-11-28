import { useRef } from "react";
import { chapterTypeLabel } from "../../chapters/labels";
import type { SideUnit } from "../../chapters/types";
import { formatNumber } from "../../domain/format";
import { TableScroll, VISIBLE_TABLE_ROWS } from "../TableScroll";
import { useVirtualRows } from "../useVirtualRows";

function noteFor(row: SideUnit): string {
  switch (row.role) {
    case "unplaced":
      return "No membership row. Qualifying members counted as 0.";
    case "related":
      return "Related unit from the activity table.";
    case "society":
      return "Society total in vTools. Not a chapter.";
    case "placeholder":
      return "Not a chapter.";
  }
}

export function SideList({
  title,
  lead,
  rows,
  captionId,
}: {
  title: string;
  lead: string;
  rows: SideUnit[];
  captionId: string;
}) {
  const tableRef = useRef<HTMLTableElement>(null);
  const { visibleRows, startIndex, topSpacerHeight, bottomSpacerHeight, firstRowRef } = useVirtualRows({
    rows,
    tableRef,
    getAnchor: (row) => row.name,
  });
  if (rows.length === 0) return null;

  function spacer(height: number, key: string) {
    if (height <= 0) return null;
    return (
      <tr key={key} aria-hidden="true">
        <td colSpan={4} style={{ height: `${height}px`, padding: 0, border: 0 }} />
      </tr>
    );
  }

  const rowLabel = rows.length === 1 ? "row" : "rows";

  return (
    <section className="panel side-list-panel">
      <h2>{title}</h2>
      <p className="panel-lead">{lead}</p>
      <details className="side-list-details">
        <summary>
          Show {formatNumber(rows.length)} {rowLabel}
        </summary>
        <TableScroll captionId={captionId} rowCount={rows.length} maxVisibleRows={VISIBLE_TABLE_ROWS}>
          <table ref={tableRef} className="data-table">
            <caption id={captionId} className="table-caption">
              {title}
            </caption>
            <thead>
              <tr>
                <th scope="col" className="sticky-col">
                  Name
                </th>
                <th scope="col" className="num">
                  Tech
                </th>
                <th scope="col" className="num">
                  Total events
                </th>
                <th scope="col">Note</th>
              </tr>
            </thead>
            <tbody>
              {spacer(topSpacerHeight, "top")}
              {visibleRows.map((row, index) => (
                <tr key={row.name} ref={startIndex === 0 && index === 0 ? firstRowRef : undefined}>
                  <th scope="row" className="sticky-col">
                    {row.name}
                    {row.kind ? <span className="sr-only">, {chapterTypeLabel(row.kind, row.joint)}</span> : null}
                  </th>
                  <td className="num">{formatNumber(row.tech)}</td>
                  <td className="num">{formatNumber(row.total)}</td>
                  <td>{noteFor(row)}</td>
                </tr>
              ))}
              {spacer(bottomSpacerHeight, "bottom")}
            </tbody>
          </table>
        </TableScroll>
      </details>
    </section>
  );
}
