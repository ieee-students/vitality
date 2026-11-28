import { useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { readChapterFile } from "../../chapters/decode";
import { FIXTURE_ACTIVITY_YEAR } from "../../chapters/thresholds";
import { ChapterFileDrop } from "../../components/chapters/ChapterFileDrop";
import { ChapterScoring } from "../../components/chapters/ChapterScoring";
import { ChapterSourceGuide } from "../../components/chapters/ChapterSourceGuide";
import { formatWhen } from "../../domain/format";
import { useChapterState } from "../../state/ChapterState";

export function ChapterOnboardingPage() {
  const { model, membership, activity, replaceMembership, replaceActivity, error, clearError, reportError } =
    useChapterState();
  const navigate = useNavigate();
  const location = useLocation();
  const updating = model != null;
  const [busy, setBusy] = useState(false);
  const [year, setYear] = useState(String(activity?.year ?? new Date().getFullYear()));
  const [paste, setPaste] = useState(activity?.text ?? "");
  const [localError, setLocalError] = useState<string | null>(null);

  useEffect(() => {
    setYear(String(activity?.year ?? new Date().getFullYear()));
    setPaste(activity?.text ?? "");
  }, [activity?.importedAt, activity?.text, activity?.year]);

  useEffect(() => {
    const id = location.hash.replace(/^#/, "");
    if (!id) return;
    const target = document.getElementById(id);
    if (target) target.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [location.hash]);

  async function onFile(file: File) {
    setBusy(true);
    clearError();
    setLocalError(null);
    try {
      const text = await readChapterFile(file);
      const ok = await replaceMembership(text, file.name);
      if (ok) navigate("/sbc");
    } catch (loadError) {
      reportError(loadError instanceof Error ? loadError.message : "That file could not be read.");
    } finally {
      setBusy(false);
    }
  }

  async function saveActivity() {
    setBusy(true);
    clearError();
    setLocalError(null);
    const ok = await replaceActivity(paste, Number(year));
    setBusy(false);
    if (ok) navigate("/sbc");
  }

  async function loadSample() {
    setBusy(true);
    clearError();
    setLocalError(null);
    try {
      const base = import.meta.env.BASE_URL;
      const [membershipResponse, activityResponse] = await Promise.all([
        fetch(`${base}sample-chapters-membership.csv`),
        fetch(`${base}sample-chapters-activity.txt`),
      ]);
      if (!membershipResponse.ok || !activityResponse.ok) throw new Error("The sample files could not be loaded.");
      const membershipOk = await replaceMembership(await membershipResponse.text(), "sample-chapters-membership.csv");
      if (!membershipOk) return;
      const activityOk = await replaceActivity(await activityResponse.text(), FIXTURE_ACTIVITY_YEAR);
      if (activityOk) navigate("/sbc");
    } catch (loadError) {
      setLocalError(loadError instanceof Error ? loadError.message : "The sample files could not be loaded.");
    } finally {
      setBusy(false);
    }
  }

  const message = localError ?? error;

  return (
    <div className="page">
      <div className="page-intro">
        <h1>{updating ? "Update chapter data" : "Explore society chapters"}</h1>
        <p>
          Pick one society in both places. The page uses the society named in the membership file. Load membership,
          activity, or both.
        </p>
        {updating && model ? <p className="chapter-society-line">Society in use: {model.society}</p> : null}
      </div>
      <ChapterSourceGuide
        membershipStatus={
          membership ? `Loaded: ${membership.fileName} · ${formatWhen(membership.importedAt)}` : "Not loaded yet."
        }
        activityStatus={activity ? `Loaded: ${activity.year} activity · ${formatWhen(activity.importedAt)}` : "Not loaded yet."}
        membershipAction={<ChapterFileDrop busy={busy} onFile={(file) => void onFile(file)} />}
        activityAction={
          <div className="stack-form">
            <label>
              Activity year
              <input
                className="text-input year-field"
                inputMode="numeric"
                value={year}
                onChange={(event) => setYear(event.target.value)}
              />
            </label>
            <label>
              Paste the vTools breakdown table
              <textarea className="paste-box" value={paste} onChange={(event) => setPaste(event.target.value)} />
            </label>
            <button
              type="button"
              className="button"
              disabled={busy || paste.trim() === ""}
              onClick={() => void saveActivity()}
            >
              {busy ? "Reading…" : updating ? "Save activity" : "Use activity table"}
            </button>
          </div>
        }
        privacyExtra={
          <>
            <button
              type="button"
              className="button button-secondary sample-button"
              disabled={busy}
              onClick={() => void loadSample()}
            >
              Load fictional sample
            </button>
            <p className="sample-note">
              The sample is an invented society, with {FIXTURE_ACTIVITY_YEAR} as the activity year. It is not a real
              society export.
            </p>
            {message ? (
              <p className="form-error" role="alert">
                {message}
              </p>
            ) : null}
          </>
        }
      />
      <ChapterScoring />
    </div>
  );
}
