import { MANUAL_URL } from "../../config/links";
import {
  MIN_TECHNICAL_MEETINGS,
  SECTION_CHAPTER_MIN_MEMBERS,
  SECTION_CHAPTER_REBATE_USD,
  STUDENT_BRANCH_CHAPTER_MIN_MEMBERS,
} from "../../chapters/thresholds";

export function ChapterScoring() {
  return (
    <section className="panel chapter-scoring">
      <h2>What the page scores</h2>
      <div className="chapter-score-grid">
        <div>
          <h3>Section chapters</h3>
          <p>
            A section chapter, including a joint section chapter, needs {SECTION_CHAPTER_MIN_MEMBERS} qualifying members
            and {MIN_TECHNICAL_MEETINGS} technical meetings. Qualifying grades are Graduate Student Member, Member, Senior
            Member, Fellow, Life Member, Life Senior, and Life Fellow. The allowance is ${SECTION_CHAPTER_REBATE_USD}{" "}
            when both requirements are met. That amount is the published allowance, not a payment.
          </p>
        </div>
        <div className="chapter-score-stack">
          <div>
            <h3>Student branch chapters</h3>
            <p>
              A student branch chapter needs {STUDENT_BRANCH_CHAPTER_MIN_MEMBERS} Student Members or Graduate Student
              Members and {MIN_TECHNICAL_MEETINGS} technical meetings. Student branch chapters do not receive the
              allowance.
            </p>
          </div>
          <div>
            <h3>Technical meetings</h3>
            <p>
              A technical meeting is the Tech column. The other event columns are shown and are not part of the minimum.
              The rules are the geographic-unit requirements in the{" "}
              <a href={MANUAL_URL} target="_blank" rel="noreferrer">
                MGA Operations Manual
              </a>
              , with life grades counted as the life form of Member, Senior Member, and Fellow.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
