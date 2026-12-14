// Results: every logged day, newest first. Silo 4.
import { formatDate } from "../lib/dates";
import type { WritableStore } from "../lib/store/fs-store";
import { Empty, Loaded } from "./Loaded";
import Page, { useCards } from "./Page";

export default function History({ store, revision }: { store: WritableStore; revision: number }) {
  const c = useCards();
  return (
    <Page title="Results" lead="Every day in your log, newest first.">
      <Loaded store={store} revision={revision}>
        {({ logs }) => {
          const days = Object.keys(logs).sort().reverse();
          if (!days.length) return <Empty>Nothing logged yet. <a href="#/profile/quick-add" style={{ color: "inherit", fontWeight: 600 }}>Log your first set</a>.</Empty>;
          return (
            <ul style={{ display: "flex", flexDirection: "column", gap: 8, listStyle: "none", margin: 0, padding: 0 }}>
              {days.map((d) => {
                const l = logs[d];
                if (!l) return null;
                const open = () => {
                  location.hash = `#/history/${d}`;
                };
                return (
                  <li key={d} className={c.card} style={{ padding: 0 }}>
                    <button type="button" onClick={open} style={{ all: "unset", boxSizing: "border-box", width: "100%", minHeight: 56, padding: "10px 14px", cursor: "pointer", display: "flex", justifyContent: "space-between", alignItems: "center" }} aria-label={`Open ${d}`}>
                      <span><strong>{formatDate(d)}</strong> · {l.session}</span>
                      <span style={{ fontSize: 13, opacity: 0.75 }}>{l.status ?? "done"} · {l.actual.length}/{l.plan.length || l.actual.length}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          );
        }}
      </Loaded>
    </Page>
  );
}

