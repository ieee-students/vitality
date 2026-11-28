import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { buildChapterModel } from "../chapters/build";
import type { ChapterModel } from "../chapters/types";
import {
  deleteStoredChapters,
  loadStoredActivity,
  loadStoredMembership,
  saveStoredActivity,
  saveStoredMembership,
  type StoredActivity,
  type StoredMembership,
} from "../chapters/storage";
import { CsvFormatError } from "../domain/errors";

type Status = "loading" | "ready" | "empty";

interface ChapterStateValue {
  status: Status;
  model: ChapterModel | null;
  membership: StoredMembership | null;
  activity: StoredActivity | null;
  error: string | null;
  memoryOnly: boolean;
  setSelectedSociety: (society: string) => void;
  replaceMembership: (text: string, fileName: string) => Promise<boolean>;
  replaceActivity: (text: string, year: number) => Promise<boolean>;
  remove: () => Promise<void>;
  clearError: () => void;
  reportError: (message: string) => void;
}

const ChapterStateContext = createContext<ChapterStateValue | null>(null);

function errorMessage(error: unknown): string {
  if (error instanceof CsvFormatError) return error.message;
  if (error instanceof Error && error.message) return error.message;
  return "That file could not be read.";
}

function assertYear(year: number): void {
  if (!Number.isInteger(year) || year < 1990 || year > 2200) {
    throw new CsvFormatError("Enter the activity year from vTools, such as 2026.");
  }
}

export function ChapterStateProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<Status>("loading");
  const [membership, setMembership] = useState<StoredMembership | null>(null);
  const [activity, setActivity] = useState<StoredActivity | null>(null);
  const [societyChoice, setSocietyChoice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [memoryOnly, setMemoryOnly] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([loadStoredMembership(), loadStoredActivity()])
      .then(([storedMembership, storedActivity]) => {
        if (cancelled) return;
        let nextMembership = storedMembership;
        let nextActivity = storedActivity;
        let message: string | null = null;
        if (nextMembership) {
          try {
            buildChapterModel({ membershipText: nextMembership.text, activityText: null, activityYear: null });
          } catch (loadError) {
            nextMembership = null;
            message = errorMessage(loadError);
          }
        }
        if (nextActivity) {
          try {
            buildChapterModel({
              membershipText: nextMembership?.text ?? null,
              activityText: nextActivity.text,
              activityYear: nextActivity.year,
            });
          } catch (loadError) {
            nextActivity = null;
            message = errorMessage(loadError);
          }
        }
        setMembership(nextMembership);
        setActivity(nextActivity);
        setError(message);
        setStatus(nextMembership || nextActivity ? "ready" : "empty");
      })
      .catch(() => {
        if (!cancelled) setStatus("empty");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const model = useMemo(() => {
    if (!membership && !activity) return null;
    try {
      return buildChapterModel({
        membershipText: membership?.text ?? null,
        activityText: activity?.text ?? null,
        activityYear: activity?.year ?? null,
        selectedSociety: societyChoice,
      });
    } catch {
      return null;
    }
  }, [activity, membership, societyChoice]);

  const replaceMembership = useCallback(
    async (text: string, fileName: string) => {
      try {
        buildChapterModel({
          membershipText: text,
          activityText: activity?.text ?? null,
          activityYear: activity?.year ?? null,
          selectedSociety: societyChoice,
        });
      } catch (parseError) {
        setError(errorMessage(parseError));
        return false;
      }
      const next: StoredMembership = { text, fileName, importedAt: new Date().toISOString() };
      try {
        await saveStoredMembership(next);
        setMemoryOnly(false);
      } catch {
        setMemoryOnly(true);
      }
      setMembership(next);
      setError(null);
      setStatus("ready");
      return true;
    },
    [activity, societyChoice],
  );

  const replaceActivity = useCallback(
    async (text: string, year: number) => {
      try {
        assertYear(year);
        buildChapterModel({
          membershipText: membership?.text ?? null,
          activityText: text,
          activityYear: year,
          selectedSociety: societyChoice,
        });
      } catch (parseError) {
        setError(errorMessage(parseError));
        return false;
      }
      const next: StoredActivity = { text, year, importedAt: new Date().toISOString() };
      try {
        await saveStoredActivity(next);
        setMemoryOnly(false);
      } catch {
        setMemoryOnly(true);
      }
      setActivity(next);
      setError(null);
      setStatus("ready");
      return true;
    },
    [membership, societyChoice],
  );

  const remove = useCallback(async () => {
    try {
      await deleteStoredChapters();
    } catch {
      // The in-memory copy is still cleared.
    }
    setMembership(null);
    setActivity(null);
    setSocietyChoice(null);
    setMemoryOnly(false);
    setError(null);
    setStatus("empty");
  }, []);

  const clearError = useCallback(() => setError(null), []);
  const reportError = useCallback((message: string) => setError(message), []);

  const value = useMemo<ChapterStateValue>(
    () => ({
      status,
      model,
      membership,
      activity,
      error,
      memoryOnly,
      setSelectedSociety: setSocietyChoice,
      replaceMembership,
      replaceActivity,
      remove,
      clearError,
      reportError,
    }),
    [
      activity,
      clearError,
      error,
      membership,
      memoryOnly,
      model,
      remove,
      replaceActivity,
      replaceMembership,
      reportError,
      status,
    ],
  );

  return <ChapterStateContext.Provider value={value}>{children}</ChapterStateContext.Provider>;
}

export function useChapterState(): ChapterStateValue {
  const value = useContext(ChapterStateContext);
  if (!value) throw new Error("useChapterState must be used inside ChapterStateProvider.");
  return value;
}
