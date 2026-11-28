import { Link } from "react-router-dom";
import { ChapterKpis } from "../../components/chapters/ChapterKpis";
import { ChapterUnitTable } from "../../components/chapters/ChapterUnitTable";
import { GrowthPanel } from "../../components/chapters/GrowthPanel";
import { SideList } from "../../components/chapters/SideLists";
import { RegionSummaryTable, SectionSummaryTable } from "../../components/chapters/SummaryTables";
import { chapterKpis, regionSummaries, sectionSummaries } from "../../chapters/metrics";
import { resolveChapterView } from "../../chapters/scope";
import { useChapterRoute } from "../../routing/useChapterRoute";
import { useChapterState } from "../../state/ChapterState";
import { formatNumber } from "../../domain/format";

export function ChapterDashboardPage() {
  const { model, error, memoryOnly } = useChapterState();
  const { regionCode, sectionSlug } = useChapterRoute();
  if (!model) return null;

  const view = resolveChapterView(model.chapters, regionCode, sectionSlug);
  if (view.kind === "missing") {
    return (
      <div className="page">
        <div className="page-intro">
          <h1>That page is not in this file</h1>
          <p>The chapters loaded in this browser do not include that region or section.</p>
          <p>
            <Link to="/sbc">Back to all regions</Link>
          </p>
        </div>
      </div>
    );
  }

  const kpis = chapterKpis(view.chapters, model.activityYear, model.hasMembership, model.hasActivity);
  const title =
    view.kind === "all" ? model.society : view.kind === "region" ? view.regionLabel : view.sectionName;
  const subtitle = view.kind === "all" ? "Chapter summary" : model.society;

  return (
    <div className="page">
      {error ? (
        <p className="banner banner-warn" role="alert">
          {error} The previous chapter data is still in use.
        </p>
      ) : null}
      {memoryOnly ? (
        <p className="banner banner-warn">
          This browser did not keep the chapter data for a later visit. It stays available until you close the tab.
        </p>
      ) : null}
      {!model.hasMembership ? (
        <p className="banner">Add the chapter membership CSV to score membership, formed dates, and the rebate allowance.</p>
      ) : null}
      {!model.hasActivity ? (
        <p className="banner">
          Add the vTools activity table to score the two-meeting rule. Chapters are not marked short of meetings until
          that table is here.
        </p>
      ) : null}
      <div className="page-intro">
        <h1>{title}</h1>
        <p>
          {subtitle}. {formatNumber(view.chapters.length)} {view.chapters.length === 1 ? "chapter" : "chapters"} in this
          view.
        </p>
      </div>
      <ChapterKpis kpis={kpis} />
      <GrowthPanel chapters={view.chapters} />
      {view.kind === "all" ? (
        <RegionSummaryTable
          rows={regionSummaries(view.chapters)}
          hasActivity={model.hasActivity}
          hasMembership={model.hasMembership}
        />
      ) : null}
      {view.kind === "region" ? (
        <SectionSummaryTable
          rows={sectionSummaries(view.chapters)}
          hasActivity={model.hasActivity}
          hasMembership={model.hasMembership}
        />
      ) : null}
      <ChapterUnitTable
        key={`section-${view.kind}-${regionCode ?? "all"}-${sectionSlug ?? ""}`}
        kind="section"
        chapters={view.chapters}
        showRegion={view.kind === "all"}
        showSection={view.kind !== "section"}
        showGrades={view.kind === "section"}
      />
      <ChapterUnitTable
        key={`student-branch-${view.kind}-${regionCode ?? "all"}-${sectionSlug ?? ""}`}
        kind="student-branch"
        chapters={view.chapters}
        showRegion={view.kind === "all"}
        showSection={view.kind !== "section"}
        showGrades={view.kind === "section"}
      />
      {view.kind === "all" ? (
        <>
          <SideList
            title="Not in the membership file"
            lead="These activity rows use this society's code, and the crosstab has no grade row for them. Qualifying members are counted as 0. They are not included in the scores above."
            rows={model.unplaced}
            captionId="unplaced-units"
          />
          <SideList
            title="Related units"
            lead="vTools included these because child organizational units were set to All. They are not scored for this society."
            rows={model.related}
            captionId="related-units"
          />
          <SideList
            title="Society and committee rows"
            lead="These event counts stay visible and are not chapters."
            rows={model.otherUnits}
            captionId="other-units"
          />
        </>
      ) : null}
    </div>
  );
}
