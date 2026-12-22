// One review's page (#/history/review/<id>); the list of days moved to features/results. The review slice of #87 moves this and deletes the file. Silo 4.
import { Button, FluentProvider, makeStyles, tokens } from "@fluentui/react-components";
import { useEffect } from "react";
import { useReview } from "./data/hooks";
import { Empty } from "./Loaded";
import { useGlobalStyles } from "./Page";
import ReviewPage from "./pages/ReviewPage";
import { usePageStyles } from "./pages/pageStyles";
import { sessionTheme } from "./theme";
import useDarkMode from "./useDarkMode";

const useStyles = makeStyles({
  page: { minHeight: "100vh", backgroundColor: tokens.colorNeutralBackground3, color: tokens.colorNeutralForeground1, font: "16px/1.5 Barlow, system-ui, sans-serif" },
});

const back = <Button as="a" href="#/history" size="large" style={{ minHeight: 48, marginTop: 20 }}>Back to Results</Button>;

/** A missing review says so; a review that is there but does not build says why. */
function reviewError(id: string, error: unknown): string {
  const msg = error instanceof Error ? error.message : String(error);
  return msg.startsWith("no review") ? `There is no review "${id}".` : `Review "${id}" could not be opened: ${msg}`;
}

/** One review (#/history/review/<id>): the same page the coach renders, in the app. */
export function ReviewScreen({ id }: { id: string }) {
  useGlobalStyles();
  const review = useReview(id);
  const s = useStyles();
  const p = usePageStyles();
  const theme = sessionTheme("review", useDarkMode());
  useEffect(() => {
    document.documentElement.style.background = theme.colorNeutralBackground3;
  }, [theme]);
  return (
    <FluentProvider theme={theme} className={s.page}>
      {review.data ? (
        <ReviewPage review={review.data}>{back}</ReviewPage>
      ) : (
        <main className={p.main} style={{ paddingTop: 16 }}>
          <div className={p.wrap}>
            {review.error ? <p role="alert">{reviewError(id, review.error)}</p> : <Empty>Loading…</Empty>}
            {review.error && back}
          </div>
        </main>
      )}
    </FluentProvider>
  );
}
