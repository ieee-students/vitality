import { Link, useLocation } from "react-router-dom";
import { formatWhen } from "../../domain/format";
import { resolveChapterView } from "../../chapters/scope";
import { useChapterRoute } from "../../routing/useChapterRoute";
import { useChapterState } from "../../state/ChapterState";

export function ChapterScopeBar() {
  const { pathname } = useLocation();
  const { model, membership, activity, setSelectedSociety } = useChapterState();
  const { regionCode, sectionSlug } = useChapterRoute();
  if (!model || pathname.endsWith("/how-to-export") || pathname.endsWith("/update")) return null;

  const view = resolveChapterView(model.chapters, regionCode, sectionSlug);
  const crumbs =
    view.kind === "missing"
      ? [
          { label: "All regions", to: "/sbc" },
          { label: "Not in this file" },
        ]
      : view.crumbs;

  const parentCrumb = [...crumbs].reverse().find((crumb) => Boolean(crumb.to));

  return (
    <div className="scope-bar">
      <div className="scope-inner">
        <nav className="scope-nav" aria-label="Scope">
          {parentCrumb?.to ? (
            <Link
              to={parentCrumb.to}
              className="scope-back-btn"
              aria-label={`Back to ${parentCrumb.label}`}
              title={`Back to ${parentCrumb.label}`}
            >
              <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
                <path
                  d="M10 3.5L5.5 8L10 12.5"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </Link>
          ) : null}
          <ol className="crumbs">
            {crumbs.map((crumb, index) => (
              <li key={`${crumb.label}-${index}`}>
                {crumb.to ? <Link to={crumb.to}>{crumb.label}</Link> : <span aria-current="page">{crumb.label}</span>}
              </li>
            ))}
          </ol>
        </nav>
        <p className="scope-meta">
          {model.society}
          {membership ? ` · ${membership.fileName}` : " · Membership not loaded"}
          {activity ? ` · ${activity.year} activity` : " · Activity not loaded"}
          {membership ? ` · Loaded ${formatWhen(membership.importedAt)}` : activity ? ` · Loaded ${formatWhen(activity.importedAt)}` : ""}
        </p>
        {model.societies.length > 1 ? (
          <label className="society-switch">
            Society
            <select
              className="text-input"
              value={model.society}
              onChange={(event) => setSelectedSociety(event.target.value)}
            >
              {model.societies.map((society) => (
                <option key={society} value={society}>
                  {society}
                </option>
              ))}
            </select>
          </label>
        ) : null}
      </div>
    </div>
  );
}
