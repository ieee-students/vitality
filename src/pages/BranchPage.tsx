import { useEffect, useMemo } from "react";
import { Link } from "react-router-dom";
import { OfficerContacts } from "../components/OfficerContacts";
import { RiskPill, SmartsheetStatusBadge, StatusPill } from "../components/StatusPill";
import {
  MIN_EVENTS,
  MIN_MEMBERS,
  REQUIRED_OFFICER_KEYS,
  REQUIRED_OFFICER_LABELS,
  SB_BASE_MEMBER_THRESHOLD,
  TOTAL_EXCOM_OFFICERS,
} from "../config/defaults";
import {
  VTOOLS_EVENTS_KB_URL,
  VTOOLS_EVENTS_URL,
  VTOOLS_OFFICERS_KB_URL,
  VTOOLS_OFFICERS_URL,
  VTOOLS_SBR_KB_URL,
  VTOOLS_SBR_URL,
} from "../config/links";
import { operationalResult } from "../domain/dissolution";
import { formatNumber, formatUsd, planLabel } from "../domain/format";
import { collectOfficerContacts, evaluateBranch } from "../domain/metrics";
import { resolveBranchView } from "../domain/scope";
import type { Branch, BranchEvaluation, CycleResult, Cycles } from "../domain/types";
import { useVitalityRoute } from "../routing/useVitalityRoute";
import { useAppState } from "../state/AppState";

interface TrendPoint {
  label: string;
  value: number | null;
  yearToDate?: boolean;
}

function BranchThresholdChart({
  title,
  points,
  threshold,
  thresholdLabel,
  tone,
}: {
  title: string;
  points: TrendPoint[];
  threshold: number;
  thresholdLabel: string;
  tone: "blue" | "teal";
}) {
  const width = 380;
  const height = 190;
  const padLeft = 24;
  const padRight = 24;
  const padTop = 30;
  const padBottom = 38;
  const plotHeight = height - padTop - padBottom;
  const baselineY = height - padBottom;

  const numericValues = points.map((p) => p.value).filter((v): v is number => v != null);
  const maxVal = Math.max(...numericValues, threshold * 1.25, 1);
  const gap = 18;
  const barWidth =
    points.length > 0 ? Math.min(54, (width - padLeft - padRight - gap * (points.length - 1)) / points.length) : 0;
  const totalBarsWidth = points.length * barWidth + Math.max(0, points.length - 1) * gap;
  const startX = (width - totalBarsWidth) / 2;

  const thresholdY = baselineY - (threshold / maxVal) * plotHeight;
  const summary = points
    .map((p) => `${p.label} ${p.value == null ? "missing" : formatNumber(p.value)}`)
    .join(", ");

  return (
    <figure className="chart branch-trend-chart">
      <figcaption>{title}</figcaption>
      <svg role="img" aria-label={`${title}: ${summary}`} viewBox={`0 0 ${width} ${height}`}>
        <line x1={padLeft} y1={baselineY} x2={width - padRight} y2={baselineY} stroke="#d5dee6" strokeWidth="1" />
        <line
          x1={padLeft}
          y1={thresholdY}
          x2={width - padRight}
          y2={thresholdY}
          stroke="#64748b"
          strokeWidth="1.25"
          strokeDasharray="4 4"
        />
        <text x={width - padRight} y={thresholdY - 5} textAnchor="end" className="chart-threshold-label">
          {thresholdLabel}
        </text>
        {points.map((point, index) => {
          const x = startX + index * (barWidth + gap);
          const centerX = x + barWidth / 2;
          if (point.value == null) {
            return (
              <g key={point.label}>
                <text x={centerX} y={baselineY - 12} textAnchor="middle" className="chart-missing">
                  —
                </text>
                <text x={centerX} y={height - 14} textAnchor="middle" className="chart-label">
                  {point.label}
                </text>
              </g>
            );
          }
          const barHeight = Math.max((point.value / maxVal) * plotHeight, point.value > 0 ? 4 : 0);
          const y = baselineY - barHeight;
          const meets = point.value >= threshold;
          const fill = point.yearToDate
            ? "#009CA6"
            : meets
              ? tone === "teal"
                ? "#009CA6"
                : "#00629B"
              : "#d97706";
          return (
            <g key={point.label}>
              <rect x={x} y={y} width={barWidth} height={barHeight} rx="5" fill={fill} />
              <text x={centerX} y={y - 7} textAnchor="middle" className="chart-value">
                {formatNumber(point.value)}
              </text>
              <text x={centerX} y={height - 14} textAnchor="middle" className="chart-label">
                {point.label}
              </text>
            </g>
          );
        })}
      </svg>
    </figure>
  );
}

interface BranchActionItem {
  text: string;
  links?: { label: string; href: string }[];
}

const EVENTS_LINKS = [
  { label: "vTools Events", href: VTOOLS_EVENTS_URL },
  { label: "How-to guide", href: VTOOLS_EVENTS_KB_URL },
];

const OFFICERS_LINKS = [
  { label: "vTools Officer Reporting", href: VTOOLS_OFFICERS_URL },
  { label: "How-to guide", href: VTOOLS_OFFICERS_KB_URL },
];

const SBR_LINKS = [
  { label: "vTools Student Branch Reporting", href: VTOOLS_SBR_URL },
  { label: "How-to guide", href: VTOOLS_SBR_KB_URL },
];

function buildActionItems(
  evaluation: BranchEvaluation,
  cycles: Cycles,
  ignoreAnnualPlan: boolean,
): BranchActionItem[] {
  const items: BranchActionItem[] = [];
  const open = evaluation.open;
  const openYear = open.cycle.rebateYear;

  if (open.members == null) {
    items.push({
      text: "Current member count is blank in this export — verify membership records.",
    });
  } else if (open.members < MIN_MEMBERS) {
    const short = MIN_MEMBERS - open.members;
    items.push({
      text: `Recruit or renew ${formatNumber(short)} more student ${short === 1 ? "member" : "members"} to reach ${MIN_MEMBERS}.`,
    });
  }

  if (open.events == null || open.events < MIN_EVENTS) {
    const current = open.events ?? 0;
    const short = MIN_EVENTS - current;
    items.push({
      text: `Report ${formatNumber(short)} more ${short === 1 ? "event" : "events"} in vTools for ${open.cycle.eventYear} to reach ${MIN_EVENTS}.`,
      links: EVENTS_LINKS,
    });
  }

  const unreported = cycles.unreportedYears.includes(open.cycle.eventYear)
    ? (evaluation.branch.unreportedByYear[open.cycle.eventYear] ?? null)
    : null;
  if (unreported != null && unreported > 0) {
    items.push({
      text: `Submit event reports for ${formatNumber(unreported)} unreported ${open.cycle.eventYear} ${unreported === 1 ? "event" : "events"} in vTools (unreported events do not count toward the ${MIN_EVENTS}-event minimum).`,
      links: EVENTS_LINKS,
    });
  }

  if (!evaluation.hasReportedOfficers) {
    items.push({
      text: "Report Student Branch officers (especially the Chair) in vTools Officer Reporting.",
      links: OFFICERS_LINKS,
    });
  } else if (!evaluation.hasChair) {
    items.push({
      text: "Report a Student Branch Chair in vTools Officer Reporting.",
      links: OFFICERS_LINKS,
    });
  } else if (evaluation.missingOfficers.length > 0) {
    items.push({
      text: `Update missing ExCom officer roles in vTools: ${evaluation.missingOfficers.join(", ")}.`,
      links: OFFICERS_LINKS,
    });
  }

  if (!evaluation.hasCounselor) {
    items.push({
      text: "Appoint and report a Student Branch Counselor in vTools (recommended for branch continuity).",
      links: OFFICERS_LINKS,
    });
  }

  if (open.plan !== "yes") {
    items.push({
      text: ignoreAnnualPlan
        ? `Submit the ${open.cycle.planYear} Annual Plan (not due yet, but required for ${openYear} good standing).`
        : `Submit the ${open.cycle.planYear} Annual Plan (required for ${openYear} good standing).`,
      links: SBR_LINKS,
    });
  }

  return items;
}

function CycleScorecard({
  result,
  evaluation,
  cycles,
  ignoreAnnualPlan,
  showRebate,
}: {
  result: CycleResult;
  evaluation: BranchEvaluation;
  cycles: Cycles;
  ignoreAnnualPlan: boolean;
  showRebate: boolean;
}) {
  const { cycle } = result;
  const isOpen = cycle.kind === "open";
  const isNotEstablished = result.standing === "not-established";
  const membersLabel =
    cycle.members.source === "current" ? "Current members" : `Dec ${cycle.members.year} members`;
  const unreported =
    isOpen && cycles.unreportedYears.includes(cycle.eventYear)
      ? (evaluation.branch.unreportedByYear[cycle.eventYear] ?? null)
      : null;

  const membersState = isNotEstablished
    ? "neutral"
    : result.members == null
      ? "neutral"
      : result.members >= MIN_MEMBERS
        ? "pass"
        : "fail";

  const eventsState = isNotEstablished
    ? "neutral"
    : result.events == null
      ? "neutral"
      : result.events >= MIN_EVENTS
        ? "pass"
        : "fail";

  const planExcluded = isOpen && ignoreAnnualPlan;
  const planState = isNotEstablished
    ? "neutral"
    : planExcluded
      ? "neutral"
      : result.plan === "yes"
        ? "pass"
        : result.plan === "no"
          ? "fail"
          : "neutral";

  const officersState = !isOpen
    ? "neutral"
    : evaluation.hasReportedOfficers
      ? "pass"
      : "fail";

  const activityResult = isNotEstablished
    ? "unknown"
    : operationalResult(result.members, result.events);
  const activityBadge =
    activityResult === "met"
      ? { label: "Met", className: "badge-met" }
      : activityResult === "failed"
        ? { label: "Missed", className: "badge-missed" }
        : { label: "Incomplete", className: "badge-incomplete" };

  return (
    <article className={`branch-cycle-card${isOpen ? " is-open" : ""}`}>
      <header className="branch-cycle-head">
        <div>
          <span className="branch-cycle-kicker">{isOpen ? "Open cycle" : "Completed cycle"}</span>
          <h3>{cycle.rebateYear} cycle</h3>
        </div>
        <StatusPill standing={result.standing} />
      </header>
      <dl className="branch-criteria-list">
        <div className="branch-criterion">
          <dt>{membersLabel}</dt>
          <dd className={`criterion-val criterion-${membersState}`}>
            {isNotEstablished || result.members == null ? (
              <span>—</span>
            ) : (
              <>
                <strong>{formatNumber(result.members)}</strong>
                <span className="criterion-note">
                  {result.members >= MIN_MEMBERS
                    ? `✓ ≥ ${MIN_MEMBERS}`
                    : `Short by ${formatNumber(MIN_MEMBERS - result.members)}`}
                </span>
              </>
            )}
          </dd>
        </div>

        <div className="branch-criterion">
          <dt>
            {cycle.eventYear} events{cycle.eventsAreYearToDate ? " (YTD)" : ""}
          </dt>
          <dd className={`criterion-val criterion-${eventsState}`}>
            {isNotEstablished || result.events == null ? (
              <span>—</span>
            ) : (
              <>
                <strong>{formatNumber(result.events)}</strong>
                <span className="criterion-note">
                  {result.events >= MIN_EVENTS
                    ? `✓ ≥ ${MIN_EVENTS}`
                    : `Short by ${formatNumber(MIN_EVENTS - result.events)}`}
                </span>
              </>
            )}
            {unreported != null && unreported > 0 ? (
              <span className="criterion-subnote">{formatNumber(unreported)} unreported</span>
            ) : null}
          </dd>
        </div>

        <div className="branch-criterion">
          <dt>{cycle.planYear} annual plan</dt>
          <dd className={`criterion-val criterion-${planState}`}>
            {isNotEstablished ? (
              <span>—</span>
            ) : (
              <>
                <strong>{planLabel(result.plan)}</strong>
                {result.plan === "yes" ? <span className="criterion-note">✓</span> : null}
                {planExcluded ? (
                  <span className="criterion-subnote">Not due yet (excluded from standing)</span>
                ) : null}
              </>
            )}
          </dd>
        </div>

        <div className="branch-criterion">
          <dt>ExCom officers</dt>
          <dd className={`criterion-val criterion-${officersState}`}>
            {isOpen ? (
              <>
                <strong>
                  {evaluation.officerCount}/{TOTAL_EXCOM_OFFICERS}
                </strong>
                <span className="criterion-note">
                  {evaluation.hasChair ? "Chair ✓" : "No Chair"}
                </span>
              </>
            ) : (
              <span className="criterion-note">N/A (not in CSV)</span>
            )}
          </dd>
        </div>

        <div className="branch-criterion">
          <dt>{cycle.eventYear} activity test</dt>
          <dd className="criterion-val">
            {isNotEstablished ? (
              <span className="criterion-neutral">—</span>
            ) : (
              <span className={`timeline-badge ${activityBadge.className}`}>
                {activityBadge.label}
              </span>
            )}
          </dd>
        </div>
      </dl>

      {showRebate ? (
        <footer className="branch-cycle-footer">
          <span>Branch rebate</span>
          <strong>
            {isNotEstablished || result.allowance == null
              ? "—"
              : result.standing === "good"
                ? `${formatUsd(result.expectedRebate ?? 0)} projected`
                : result.foregoneRebate != null && result.foregoneRebate > 0
                  ? `${formatUsd(result.foregoneRebate)} at risk`
                  : "$0"}
          </strong>
        </footer>
      ) : null}
    </article>
  );
}

export function BranchDetailContent({
  branch,
  cycles,
  regionLabel,
  regionHref = null,
  sectionName,
  sectionHref,
  ignoreAnnualPlan,
  showRebate,
}: {
  branch: Branch;
  cycles: Cycles;
  regionLabel: string;
  regionHref?: string | null;
  sectionName: string;
  sectionHref: string | null;
  ignoreAnnualPlan: boolean;
  showRebate: boolean;
}) {
  const evaluation = useMemo(
    () => evaluateBranch(branch, cycles, ignoreAnnualPlan),
    [branch, cycles, ignoreAnnualPlan],
  );

  const open = evaluation.open;
  const openYear = open.cycle.rebateYear;
  const previousSnapshotYear = cycles.snapshotYears[cycles.snapshotYears.length - 1];
  const previousMembers = previousSnapshotYear != null ? (branch.membersByYear[previousSnapshotYear] ?? null) : null;
  const memberDelta =
    branch.currentMembers != null && previousMembers != null
      ? branch.currentMembers - previousMembers
      : null;

  const unreported = cycles.unreportedYears.includes(open.cycle.eventYear)
    ? (branch.unreportedByYear[open.cycle.eventYear] ?? null)
    : null;

  const memberTrend: TrendPoint[] = [
    ...cycles.snapshotYears.map((year) => ({
      label: `Dec ${year}`,
      value: branch.membersByYear[year] ?? null,
    })),
    {
      label: "Current",
      value: branch.currentMembers,
      yearToDate: true,
    },
  ];

  const eventTrend: TrendPoint[] = cycles.eventsYears.map((year) => ({
    label: year === open.cycle.eventYear && open.cycle.eventsAreYearToDate ? `${year} YTD` : String(year),
    value: branch.eventsByYear[year] ?? null,
    yearToDate: year === open.cycle.eventYear && open.cycle.eventsAreYearToDate,
  }));

  const chronologicalCycles = useMemo(
    () => [...evaluation.cycles].sort((a, b) => a.cycle.rebateYear - b.cycle.rebateYear),
    [evaluation.cycles],
  );
  const actionItems = useMemo(
    () => buildActionItems(evaluation, cycles, ignoreAnnualPlan),
    [evaluation, cycles, ignoreAnnualPlan],
  );
  const branchContacts = useMemo(() => collectOfficerContacts([branch], "branch"), [branch]);
  const sectionContacts = useMemo(() => collectOfficerContacts([branch], "section"), [branch]);
  const regionContacts = useMemo(() => collectOfficerContacts([branch], "region"), [branch]);

  return (
    <div className="page branch-page">
      <div className="branch-hero">
        <div className="branch-hero-main">
          <p className="eyebrow">Student branch</p>
          <h1>{branch.schoolName}</h1>
          <p className="branch-hero-meta">
            <span>SPOID: {branch.spoid || "—"}</span>
            <span>·</span>
            <span className="branch-smartsheet-meta">
              Smartsheet status: <SmartsheetStatusBadge raw={branch.sourceStatus} />
            </span>
            <span>·</span>
            {sectionHref ? <Link to={sectionHref}>{sectionName}</Link> : <span>{sectionName}</span>}
            <span>·</span>
            {regionHref ? <Link to={regionHref}>{regionLabel}</Link> : <span>{regionLabel}</span>}
          </p>
        </div>
        <div className="branch-hero-badges">
          <div className="branch-badge-item">
            <span className="branch-badge-label">{openYear} standing</span>
            <StatusPill standing={open.standing} />
          </div>
          <div className="branch-badge-item">
            <span className="branch-badge-label">Dissolution risk</span>
            <RiskPill tier={evaluation.dissolution.tier} />
          </div>
        </div>
      </div>

      <section className={`kpi-grid${showRebate ? " with-rebate" : ""}`} aria-label="Branch summary">
        <article className="kpi-card">
          <h3>Student members</h3>
          <p className="kpi-value">
            {branch.currentMembers == null ? "—" : formatNumber(branch.currentMembers)}
          </p>
          <p className="kpi-note">
            {branch.currentMembers == null
              ? "Blank member cell in export."
              : branch.currentMembers >= SB_BASE_MEMBER_THRESHOLD
                ? `Meets ${MIN_MEMBERS}-member minimum (${SB_BASE_MEMBER_THRESHOLD}+ tier).`
                : branch.currentMembers >= MIN_MEMBERS
                  ? `Meets ${MIN_MEMBERS}-member minimum.`
                  : `${formatNumber(MIN_MEMBERS - branch.currentMembers)} short of ${MIN_MEMBERS}-member minimum.`}
            {memberDelta != null && previousSnapshotYear != null
              ? ` ${memberDelta > 0 ? `+${formatNumber(memberDelta)}` : formatNumber(memberDelta)} vs Dec ${previousSnapshotYear}.`
              : ""}
          </p>
        </article>

        <article className="kpi-card">
          <h3>
            {open.cycle.eventYear} reported events
            {open.cycle.eventsAreYearToDate ? " (YTD)" : ""}
          </h3>
          <p className="kpi-value">
            {open.events == null ? "—" : formatNumber(open.events)}
          </p>
          <p className="kpi-note">
            {open.events != null && open.events >= MIN_EVENTS
              ? `Meets ${MIN_EVENTS}-event minimum.`
              : `${formatNumber(MIN_EVENTS - (open.events ?? 0))} short of ${MIN_EVENTS}-event minimum.`}
            {unreported != null && unreported > 0
              ? ` ${formatNumber(unreported)} unreported (outside minimum).`
              : ""}
          </p>
        </article>

        <article className="kpi-card">
          <h3>Leadership &amp; officers</h3>
          <p className="kpi-value">
            {evaluation.officerCount}/{TOTAL_EXCOM_OFFICERS}
          </p>
          <div className="branch-role-pills" aria-label="Officer role status">
            {REQUIRED_OFFICER_KEYS.map((key) => {
              const present = Boolean(branch.emails[key]?.trim());
              return (
                <span key={key} className={`role-chip ${present ? "role-present" : "role-missing"}`}>
                  {REQUIRED_OFFICER_LABELS[key]} {present ? "✓" : "—"}
                </span>
              );
            })}
            <span className={`role-chip ${evaluation.hasCounselor ? "role-present" : "role-missing"}`}>
              Counselor {evaluation.hasCounselor ? "✓" : "—"}
            </span>
          </div>
        </article>

        {showRebate ? (
          <article className="kpi-card">
            <h3>{openYear} approximate rebate</h3>
            <p className="kpi-value">
              {open.allowance == null
                ? "—"
                : open.standing === "good"
                  ? formatUsd(open.expectedRebate ?? 0)
                  : formatUsd(open.foregoneRebate ?? 0)}
            </p>
            <p className="kpi-note">
              {open.allowance == null
                ? "Incomplete data for branch rebate estimate."
                : open.standing === "good"
                  ? "Projected student branch rebate."
                  : "Student branch rebate at risk."}
            </p>
          </article>
        ) : null}
      </section>

      <section className="panel">
        <p className="eyebrow">Three-year picture</p>
        <h2>Membership and reported events</h2>
        <div className="chart-row">
          <BranchThresholdChart
            title="Student members (Dec snapshots + current)"
            points={memberTrend}
            threshold={MIN_MEMBERS}
            thresholdLabel={`Min ${MIN_MEMBERS}`}
            tone="blue"
          />
          <BranchThresholdChart
            title="Reported events by year"
            points={eventTrend}
            threshold={MIN_EVENTS}
            thresholdLabel={`Min ${MIN_EVENTS}`}
            tone="teal"
          />
        </div>
      </section>

      <section className="panel">
        <p className="eyebrow">Cycle by cycle</p>
        <h2>Three-year vitality scorecard</h2>
        <div className="branch-cycles-grid">
          {chronologicalCycles.map((result) => (
            <CycleScorecard
              key={result.cycle.rebateYear}
              result={result}
              evaluation={evaluation}
              cycles={cycles}
              ignoreAnnualPlan={ignoreAnnualPlan}
              showRebate={showRebate}
            />
          ))}
        </div>
      </section>

      <section className="panel">
        <p className="eyebrow">Follow-up &amp; next steps</p>
        <h2>What&apos;s needed for {openYear}</h2>
        <div className="branch-dissolution-summary">
          <RiskPill tier={evaluation.dissolution.tier} />
          <p>{evaluation.dissolution.detail}</p>
        </div>
        {actionItems.length === 0 ? (
          <p className="branch-all-good">
            All {openYear} vitality requirements are currently met for this Student Branch.
          </p>
        ) : (
          <ul className="branch-action-list">
            {actionItems.map((item) => (
              <li key={item.text}>
                <span>{item.text}</span>
                {item.links && item.links.length > 0 ? (
                  <span className="branch-action-links">
                    {item.links.map((link) => (
                      <a key={link.href} href={link.href} target="_blank" rel="noreferrer">
                        {link.label} ↗
                      </a>
                    ))}
                  </span>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="panel">
        <p className="eyebrow">Contacts</p>
        <h2>Reach out &amp; coordinate</h2>
        <div className="branch-contacts-grid">
          {branchContacts ? (
            <OfficerContacts contacts={branchContacts} scopeTitle={branch.schoolName} />
          ) : null}
          <div className="branch-support-contacts">
            {sectionContacts ? (
              <OfficerContacts contacts={sectionContacts} scopeTitle={sectionName} />
            ) : null}
            {regionContacts ? (
              <OfficerContacts contacts={regionContacts} scopeTitle={regionLabel} />
            ) : null}
          </div>
        </div>
      </section>
    </div>
  );
}

export function BranchPage() {
  const { model, ignoreAnnualPlan, showRebate } = useAppState();
  const { regionCode, sectionSlug, branchSlug } = useVitalityRoute();

  const view = useMemo(
    () =>
      model
        ? resolveBranchView(model.branches, model.scope, regionCode, sectionSlug, branchSlug)
        : null,
    [model, regionCode, sectionSlug, branchSlug],
  );

  useEffect(() => {
    if (view?.status === "ready") {
      document.title = `${view.branch.schoolName} — Student Branch Vitality`;
    } else {
      document.title = "Student Branch Vitality Analytics";
    }
  }, [view]);

  if (!model || !view) return null;

  if (view.status !== "ready") {
    return (
      <div className="page">
        <div className="panel notice">
          <h1>{view.status === "outside-file" ? "Outside this file" : "Not in this file"}</h1>
          <p>{view.message}</p>
          <p>
            <Link className="button button-primary" to={view.backTo}>
              {view.backLabel}
            </Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <BranchDetailContent
      branch={view.branch}
      cycles={model.cycles}
      regionLabel={view.regionLabel}
      regionHref={view.regionHref}
      sectionName={view.sectionName}
      sectionHref={view.sectionHref}
      ignoreAnnualPlan={ignoreAnnualPlan}
      showRebate={showRebate}
    />
  );
}
