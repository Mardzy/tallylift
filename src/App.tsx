import { useEffect, useMemo } from "react";
import { FluentProvider, Spinner, makeStaticStyles, makeStyles, tokens } from "@fluentui/react-components";
import { sessionTheme } from "./theme";
import useDarkMode from "./useDarkMode";
import SessionPage from "./pages/SessionPage";
import ReviewPage from "./pages/ReviewPage";
import { useReview, useSession, useSessionIndex } from "./data/hooks";

const useGlobalStyles = makeStaticStyles({
  "*": { boxSizing: "border-box", minWidth: 0 },
  "html, body": { margin: 0 },
  body: { overflowX: "clip" },
});

const useStyles = makeStyles({
  page: {
    minHeight: "100vh",
    backgroundColor: tokens.colorNeutralBackground3,
    color: tokens.colorNeutralForeground1,
    font: "16px/1.5 Barlow, system-ui, sans-serif",
  },
  empty: { padding: "48px max(5vw,16px)" },
});

/**
 * Dev server: ?date=YYYY-MM-DD picks a day, ?review=<id> a review.
 * A built page holds one session or one review.
 */
const params = new URLSearchParams(location.search);
const requestedDate = params.get("date");
const requestedReview = params.get("review");

export default function App() {
  useGlobalStyles();
  const s = useStyles();
  const dark = useDarkMode();

  const index = useSessionIndex();
  const reviews = index.data?.reviews ?? [];
  // A built review page has reviews but no session days.
  const reviewId = requestedDate ? null : (requestedReview ?? (index.data && !index.data.initialDate ? (reviews.at(-1) ?? null) : null));
  const date = reviewId ? null : (requestedDate ?? index.data?.initialDate ?? null);
  const session = useSession(date);
  const review = useReview(reviewId);
  const shown = reviewId ? review : session;
  const title = reviewId ? review.data?.title : session.data?.title;

  const theme = useMemo(() => sessionTheme(title, dark), [title, dark]);
  const background = theme.colorNeutralBackground3;

  useEffect(() => {
    document.documentElement.style.background = background;
    if (title) document.title = reviewId ? title : `${title} session`;
  }, [title, reviewId, background]);

  const problem =
    index.error?.message ??
    shown.error?.message ??
    (index.isSuccess && !date && !reviewId ? "No planned sessions yet." : null);

  return (
    <FluentProvider theme={theme} className={s.page}>
      {reviewId && review.data ? (
        <ReviewPage review={review.data}></ReviewPage>
      ) : !reviewId && session.data ? (
        <SessionPage session={session.data}></SessionPage>
      ) : (
        <main className={s.empty}>
          {problem ? <p>{problem}</p> : shown.isPending && <Spinner size="small" label="Loading" />}
          
        </main>
      )}
    </FluentProvider>
  );
}
