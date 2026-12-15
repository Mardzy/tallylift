// Results: the coach's reviews and every logged day, newest first; and one review's page. Silo 4.
import { Button, FluentProvider, makeStyles, tokens } from "@fluentui/react-components";
import { useEffect } from "react";
import { formatDate } from "../lib/dates";
import type { WritableStore } from "../lib/store/fs-store";
import { useReview, useSessionIndex } from "./data/hooks";
import { Empty, Loaded } from "./Loaded";
import Page, { useCards, useGlobalStyles } from "./Page";
import ReviewPage from "./pages/ReviewPage";
import { usePageStyles } from "./pages/pageStyles";
import { sessionTheme } from "./theme";
import useDarkMode from "./useDarkMode";

const row = { all: "unset", boxSizing: "border-box", width: "100%", minHeight: 56, padding: "10px 14px", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12 } as const;
const h2 = { margin: "18px 2px 8px", fontSize: 13, fontWeight: 700, letterSpacing: ".06em", textTransform: "uppercase", opacity: 0.75 } as const;
const list = { display: "flex", flexDirection: "column", gap: 8, listStyle: "none", margin: 0, padding: 0 } as const;

/** "2026-W50" → "Week 50, 2026"; "2026-W50-mock" → "Week 50, 2026 (dry run)". Other ids show as they are. */
export function reviewLabel(id: string): string {
  const m = id.match(/^(\d{4})-W(\d{1,2})(-mock)?$/);
  return m ? `Week ${Number(m[2])}, ${m[1]}${m[3] ? " (dry run)" : ""}` : id;
}

function Reviews() {
  const c = useCards();
  const ids = [...(useSessionIndex().data?.reviews ?? [])].reverse();
  if (!ids.length) return null;
  return (
    <section aria-label="Reviews">
      <h2 style={h2}>Reviews</h2>
      <ul style={list}>
        {ids.map((id) => (
          <li key={id} className={c.card} style={{ padding: 0 }}>
            <a href={`#/history/review/${encodeURIComponent(id)}`} style={{ ...row, color: "inherit" }} aria-label={`Open review ${id}`}>
              <span><strong>{reviewLabel(id)}</strong> · Coach review</span>
              <span aria-hidden="true" style={{ fontSize: 20, opacity: 0.6 }}>›</span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default function History({ store, revision }: { store: WritableStore; revision: number }) {
  const c = useCards();
  return (
    <Page title="Results" lead="Your coach's reviews and every day in your log, newest first.">
      <Reviews />
      <Loaded store={store} revision={revision}>
        {({ logs }) => {
          const days = Object.keys(logs).sort().reverse();
          if (!days.length) return <Empty>Nothing logged yet. <a href="#/profile/quick-add" style={{ color: "inherit", fontWeight: 600 }}>Log your first set</a>.</Empty>;
          return (
            <section aria-label="Days">
              <h2 style={h2}>Days</h2>
              <ul style={list}>
                {days.map((d) => {
                  const l = logs[d];
                  if (!l) return null;
                  const open = () => {
                    location.hash = `#/history/${d}`;
                  };
                  return (
                    <li key={d} className={c.card} style={{ padding: 0 }}>
                      <button type="button" onClick={open} style={row} aria-label={`Open ${d}`}>
                        <span><strong>{formatDate(d)}</strong> · {l.session}</span>
                        <span style={{ fontSize: 13, opacity: 0.75 }}>{l.status ?? "done"} · {l.actual.length}/{l.plan.length || l.actual.length}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>
          );
        }}
      </Loaded>
    </Page>
  );
}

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
