# Chapter analytics

Society chapters and student branch chapters are a separate view at `/sbc`. The student-branch vitality file is not required, and a chapter file is not required for vitality. Either chapter input can be missing.

A volunteer chooses one society in OU Analytics and the same society in vTools. The next volunteer can choose a different society. The columns and name shapes stay the same. The society name is the `Society` column. The society code is the code that appears on the most organizational-unit names in that file. Nothing in these rules is specific to one society.

## Inputs

Both files stay in this browser. Replacing one input parses it first and keeps the previous copy if parsing fails. Removing chapter data does not remove the vitality file.

### Membership

From OU Analytics, open Geo OU Analysis, Chapter Summary. Choose the society. Download the crosstab **Member Count by Chapter by Grade** as CSV.

The export may be UTF-8 or UTF-16, and comma-separated or tab-separated. Headers may have extra spaces. Member counts may contain thousands separators. One row is one grade for one organizational unit. A grade that is absent for a unit is 0. The grand-total columns are not the membership requirement.

If the file contains more than one society, the page asks which society to show. A new upload replaces the previous file. The site does not keep a catalog of societies.

### Activity

From vTools Events Activity, choose the year, choose the society as the organizational unit, and choose All for child organizational units. Copy the breakdown table, including the header, and paste it here. Record the year next to the paste. The paste has no year of its own.

The header is `Name`, `Prof`, `Tech`, `Non-Tech`, `Admin`, `Hum`, `Pre-U`, `Total`. A row may be one tab-separated line, or a name line followed by those seven numbers on their own lines.

## Chapter type

A name is a section chapter when it reads as a geographic chapter, including the shortened forms volunteers actually see:

- `Section Chapter`
- `Section Jt. Chapter`, `Section Jt Chapter`, `Section JT Chapter`, `Section Joint Chapter`
- `Jt. Section Chapter`
- `Section Jt Chpt`, `Section Jt. Chap`, `Section Joint Chap`, `Jt Ch`
- `Section, Chapter`
- a joint chapter named for several countries or sections, such as `Jt Chapter`

Every other unit on the membership roster is a student branch chapter.

Joint is a label. The name contains `Jt` or `Joint`, or the text after the first comma contains `/`. Joint does not change the member minimum, the meeting minimum, or the rebate.

A section may have more than one section chapter. Show each one. A section id or section name of `*` is a chapter that spans sections. Keep its region, and use the organizational-unit name as the section label.

Match activity to membership on the full name. Ignore case, extra spaces, periods, and the difference between `&` and `and`. Do not match on the text before the comma. Two chapters can share that text and belong to different societies.

## Requirements

Thresholds live in `src/chapters/thresholds.ts`.

A section chapter, including a joint section chapter, needs at least 12 qualifying members and at least 2 technical meetings. The published allowance is US$200 for each section chapter that meets both. That figure is an allowance, not a payment.

Qualifying grades for a section chapter:

- Graduate Student Member
- Member
- Senior Member
- Fellow
- Life Member
- Life Senior
- Life Fellow

Associate Member, Affiliate, and Student Member do not count toward the 12. Student members stay visible so the grand total is not mistaken for the requirement.

A student branch chapter, including a joint student branch chapter, needs at least 5 members of Student Member or Graduate Student Member grade, and at least 2 technical meetings. Student branch chapters do not receive the $200 allowance.

A technical meeting is the **Tech** column. Professional, non-technical, administrative, humanitarian, and pre-university events are shown and are not part of the minimum.

When the activity paste has not been added, meetings are unknown. Unknown meetings are not a shortfall, and the chapter is not rebate-eligible. An explicit 0 in the paste is zero technical meetings. A membership row with no matching activity row is "Not in the activity table", which is also not rebate-eligible.

## Rows that are not scored

- The society row, and placeholders such as Editors, Society Representatives, Standing Committees, Technical Committees, and Corresponding Members: show the event counts. Exclude them from chapter scores.
- An activity row that contains this society's code but has no membership row: the crosstab omitted it. List it as unplaced, with qualifying members at 0 and no region.
- Any other activity row: a related unit included because child organizational units were set to All. List it. Do not score it.

## Formed date

The formed date is a count of chapters by year, for the whole society and by region. A blank date is Unknown. A date of 1 January 2015 is included in 2015. That day is often the date stored for a chapter that already existed, so a large 2015 count is a stock figure. The page says so when any chapter has that exact date.

## Sample

`samples/sample-chapters-membership.csv` and `samples/sample-chapters-activity.txt` are fictional. The same bytes are in `public/`. The activity year for that pair is 2026. Real society downloads stay in local `exports/` (gitignored).
