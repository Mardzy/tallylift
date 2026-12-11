import type { ReactNode } from "react";
import { makeStyles, tokens } from "@fluentui/react-components";
import Header from "../components/Header";
import Analysis from "../components/Analysis";
import ReviewLifts from "../components/ReviewLifts";
import Proposals from "../components/Proposals";
import Credit from "../components/Credit";
import { displayFont } from "../theme";
import { usePageStyles } from "./pageStyles";
import type { ReviewData } from "../../lib/types";

// A /coach:review result: what the coach saw, every lift in the period, and the
// proposed programme changes with what was decided (spec: coach-ui/README.md).
const useStyles = makeStyles({
  h2: { font: `700 26px/1.1 ${displayFont}`, margin: "32px 0 12px" },
  report: { marginTop: "28px", fontSize: "14px", color: tokens.colorNeutralForeground3 },
  summary: { cursor: "pointer", fontWeight: 600 },
  pre: {
    overflowX: "auto",
    backgroundColor: tokens.colorNeutralBackground1,
    border: `1px solid ${tokens.colorNeutralStroke2}`,
    borderRadius: "12px",
    padding: "16px",
    font: `13px/1.45 ${tokens.fontFamilyMonospace}`,
    color: tokens.colorNeutralForeground1,
  },
});

export default function ReviewPage({ review, children }: { review: ReviewData; children?: ReactNode }) {
  const p = usePageStyles();
  const s = useStyles();
  const sessions = review.weeks.reduce((n, w) => n + w.sessions, 0);
  const chips = [`${sessions} sessions`, `${review.lifts.length} exercises`];
  if (review.mock) chips.unshift("Dry run: nothing applied");
  return (
    <>
      <Header title={review.title} date={review.period} chips={chips} />
      <main className={p.main}>
        <div className={p.wrap}>
          <Analysis analysis={review.analysis} weeks={review.weeks} />
          <h2 className={s.h2}>Lifts</h2>
          <ReviewLifts lifts={review.lifts} />
          <p className={p.foot}>Set 1, the first and the latest time in the period. The trend compares their estimated 1RM; under 2% either way is flat.</p>
          <h2 className={s.h2}>Proposed changes</h2>
          <Proposals proposals={review.proposals} />
          {review.report && (
            <details className={s.report}>
              <summary className={s.summary}>Full stats report</summary>
              <pre className={s.pre}>{review.report}</pre>
            </details>
          )}
          <Credit />
          {children}
        </div>
      </main>
    </>
  );
}
