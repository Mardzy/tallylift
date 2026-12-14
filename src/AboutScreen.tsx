// About and credits. Silo 7.
import Credit from "./components/Credit";
import Page, { useCards } from "./Page";

export default function About() {
  const c = useCards();
  return (
    <Page title="About">
      <a href="#/profile" style={{ display: "inline-flex", alignItems: "center", minHeight: 48, color: "inherit", fontWeight: 600 }}>Back to Profile</a>
      <section className={c.card} aria-label="Credits">
        <strong>TallyLift</strong>
        <p style={{ margin: "6px 0 0" }}>A training log that keeps your data in plain files. Credits for the exercise data sources will be listed here once the exercise library is imported.</p>
      </section>
      <Credit />
    </Page>
  );
}
