import { ChapterScoring } from "../../components/chapters/ChapterScoring";
import { ChapterSourceGuide } from "../../components/chapters/ChapterSourceGuide";
import { formatWhen } from "../../domain/format";
import { useChapterState } from "../../state/ChapterState";

export function ChapterHelpPage() {
  const { model, membership, activity } = useChapterState();

  return (
    <div className="page help-page">
      <div className="page-intro">
        <h1>How to export chapter data</h1>
        <p>
          Pick one society in both places. Another person can pick a different society. The page uses the society named
          in the membership file.
        </p>
        {model ? <p className="chapter-society-line">Society in use: {model.society}</p> : null}
      </div>
      <ChapterSourceGuide
        membershipStatus={
          membership ? `Loaded: ${membership.fileName} · ${formatWhen(membership.importedAt)}` : "Not loaded yet."
        }
        activityStatus={
          activity ? `Loaded: ${activity.year} activity · ${formatWhen(activity.importedAt)}` : "Not loaded yet."
        }
      />
      <ChapterScoring />
    </div>
  );
}
