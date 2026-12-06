import { useState } from "react";
import { Link } from "react-router-dom";
import { formatWhen } from "../domain/format";
import { resolveBranchView, resolveView, scopeHomePath, scopePhrase } from "../domain/scope";
import type { Crumb, Scope } from "../domain/types";
import { useVitalityRoute } from "../routing/useVitalityRoute";
import { useAppState } from "../state/AppState";

function homeCrumbs(scope: Scope): Crumb[] {
  const home = scopeHomePath(scope);
  if (scope.level === "mga") return [{ label: "All regions", to: home }];
  if (scope.level === "region") return [{ label: scope.regionLabel ?? "Region", to: home }];
  if (scope.level === "section") return [{ label: scope.sectionName ?? "Section", to: home }];
  return [{ label: scope.schoolName ?? "Student branch", to: home }];
}

export function ScopeBar() {
  const { model, stored } = useAppState();
  const { regionCode, sectionSlug, branchSlug } = useVitalityRoute();
  if (!model || !stored) return null;

  const view = branchSlug
    ? resolveBranchView(model.branches, model.scope, regionCode, sectionSlug, branchSlug)
    : resolveView(model.branches, model.scope, regionCode, sectionSlug);
  const crumbs = view.status === "ready" ? view.crumbs : homeCrumbs(model.scope);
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
                {crumb.to ? (
                  <Link to={crumb.to}>{crumb.label}</Link>
                ) : (
                  <span aria-current="page">{crumb.label}</span>
                )}
              </li>
            ))}
          </ol>
        </nav>
        <p className="scope-meta">
          {scopePhrase(model.scope, model.branches)} · Loaded {formatWhen(stored.importedAt)} ·{" "}
          {stored.fileName}
        </p>
      </div>
    </div>
  );
}

export function DashboardOptionsBar() {
  const { model, stored, ignoreAnnualPlan, setIgnoreAnnualPlan, showRebate, setShowRebate } = useAppState();
  const [showPlanHelp, setShowPlanHelp] = useState(false);
  const [showRebateHelp, setShowRebateHelp] = useState(false);
  if (!model || !stored) return null;

  const openYear = model.cycles.open.rebateYear;

  return (
    <div className="options-bar">
      <div className="options-inner">
        <div className="scope-toggles" role="group" aria-label="Dashboard options">
          <div className={`plan-toggle ${showPlanHelp ? "help-open" : ""}`}>
            <label className="plan-toggle-control">
              <input
                type="checkbox"
                checked={ignoreAnnualPlan}
                aria-describedby="plan-toggle-help"
                onChange={(event) => setIgnoreAnnualPlan(event.target.checked)}
              />
              <span className="plan-toggle-title">
                <strong>{openYear} annual plan is not due yet</strong>
              </span>
            </label>
            <button
              type="button"
              className="toggle-info-btn"
              aria-expanded={showPlanHelp}
              aria-controls="plan-toggle-help"
              aria-label={`${openYear} annual plan explanation`}
              title="Explain annual plan setting"
              onClick={() => setShowPlanHelp((prev) => !prev)}
            >
              <span aria-hidden="true">ℹ</span>
            </button>
            <small
              id="plan-toggle-help"
              className="toggle-help-text"
            >
              {ignoreAnnualPlan
                ? "The open cycle is judged on members and reported events. Completed cycles still require their plan. Dissolution risk does not use the plan."
                : "The open cycle now requires the annual plan as well. Dissolution risk still does not use the plan."}
            </small>
          </div>
          <div className={`plan-toggle ${showRebateHelp ? "help-open" : ""}`}>
            <label className="plan-toggle-control">
              <input
                type="checkbox"
                checked={showRebate}
                aria-describedby="rebate-toggle-help"
                onChange={(event) => setShowRebate(event.target.checked)}
              />
              <span className="plan-toggle-title">
                <strong>Show approximate rebate information</strong>
              </span>
            </label>
            <button
              type="button"
              className="toggle-info-btn"
              aria-expanded={showRebateHelp}
              aria-controls="rebate-toggle-help"
              aria-label="Rebate information explanation"
              title="Explain rebate setting"
              onClick={() => setShowRebateHelp((prev) => !prev)}
            >
              <span aria-hidden="true">ℹ</span>
            </button>
            <small
              id="rebate-toggle-help"
              className="toggle-help-text"
            >
              Approximate planning estimates only. Rebates require meeting all 4 vitality requirements. Sections receive official amounts from IEEE in Q3 and distribute them to branches.
            </small>
          </div>
        </div>
      </div>
    </div>
  );
}
