import {
  dissolutionLabel,
  SMARTSHEET_STATUS_HINT,
  smartsheetStatusInfo,
  standingLabel,
} from "../domain/format";
import type { DissolutionTier, Standing } from "../domain/types";

export function StatusPill({ standing }: { standing: Standing }) {
  return <span className={`status status-${standing}`}>{standingLabel(standing)}</span>;
}

export function RiskPill({ tier }: { tier: DissolutionTier }) {
  return <span className={`status risk-${tier}`}>{dissolutionLabel(tier)}</span>;
}

export function SmartsheetStatusBadge({ raw }: { raw: string }) {
  const info = smartsheetStatusInfo(raw);
  if (info.tone === "unknown" && info.label === "—") {
    return <span>—</span>;
  }
  return (
    <span className={`smartsheet-status smartsheet-status-${info.tone}`} title={SMARTSHEET_STATUS_HINT}>
      {info.symbol ? (
        <span className="smartsheet-status-symbol" aria-hidden="true">
          {info.symbol}
        </span>
      ) : null}
      <span>{info.label}</span>
    </span>
  );
}
