import { CHAPTER_SUMMARY_URL, VTOOLS_ACTIVITY_URL } from "../../config/links";

export function MembershipExportCopy() {
  return (
    <p>
      Open{" "}
      <a href={CHAPTER_SUMMARY_URL} target="_blank" rel="noreferrer">
        OU Analytics, Chapter Summary
      </a>
      . Choose the society you want to review. Download the crosstab <strong>Member Count by Chapter by Grade</strong> as
      a CSV. The society in that file is the society this page will score.
    </p>
  );
}

export function ActivityExportCopy() {
  return (
    <p>
      Open{" "}
      <a href={VTOOLS_ACTIVITY_URL} target="_blank" rel="noreferrer">
        vTools Events Activity
      </a>
      . Choose the same year you want to score, choose that society as the organizational unit, and choose All for child
      organizational units. Copy the breakdown table, including the header row.
    </p>
  );
}

export function LoadEitherCopy() {
  return (
    <p>
      Drop the CSV, paste the activity table, or do both. The browser keeps each one until you click{" "}
      <strong>Remove chapter data</strong>. Membership and activity can be replaced on their own.
    </p>
  );
}

export function ChapterPrivacyCopy() {
  return (
    <p>
      There is no sign-in. The CSV and the pasted table are not uploaded. Chapter data is stored separately from student
      branch vitality data. Use <strong>Remove chapter data</strong> when you finish, especially on a shared computer.
    </p>
  );
}
