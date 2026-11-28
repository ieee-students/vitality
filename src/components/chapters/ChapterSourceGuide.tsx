import type { ReactNode } from "react";
import { ActivityExportCopy, ChapterPrivacyCopy, LoadEitherCopy, MembershipExportCopy } from "./ChapterSteps";

export function ChapterSourceGuide({
  membershipStatus,
  activityStatus,
  membershipAction,
  activityAction,
  privacyExtra,
}: {
  membershipStatus?: string;
  activityStatus?: string;
  membershipAction?: ReactNode;
  activityAction?: ReactNode;
  privacyExtra?: ReactNode;
}) {
  return (
    <div className="chapter-source-grid">
      <section id="membership" className="panel chapter-source-card">
        <h2>Membership</h2>
        {membershipStatus ? <p className="chapter-load-status">{membershipStatus}</p> : null}
        <MembershipExportCopy />
        {membershipAction}
      </section>
      <section id="activity" className="panel chapter-source-card">
        <h2>Activity</h2>
        {activityStatus ? <p className="chapter-load-status">{activityStatus}</p> : null}
        <ActivityExportCopy />
        {activityAction}
      </section>
      <section className="panel chapter-source-notes">
        <div>
          <h2>Either file is enough</h2>
          <LoadEitherCopy />
        </div>
        <div>
          <h2>Your files stay on this device</h2>
          <ChapterPrivacyCopy />
          {privacyExtra}
        </div>
      </section>
    </div>
  );
}
