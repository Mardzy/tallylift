import type { ReactNode } from "react";
import Header from "../components/Header";
import SessionSheet from "../components/SessionSheet";
import PhoneSession from "../components/PhoneSession";
import Rules from "../components/Rules";
import Credit from "../components/Credit";
import { usePageStyles } from "./pageStyles";
import type { SessionData } from "../../lib/types";

// One workout: what to lift today, set by set (spec: coach-ui/README.md).
export default function SessionPage({ session, children }: { session: SessionData; children?: ReactNode }) {
  const s = usePageStyles();
  return (
    <>
      <Header title={session.title} date={session.longDate} />
      <main className={s.main}>
        <div className={s.wrap}>
          <SessionSheet rows={session.rows} setCount={session.setCount} />
          <PhoneSession rows={session.rows} />
          <Rules setCount={session.setCount} />
          <p className={s.foot}>Weights in kg. Cables use the stack value; "Iso" means one arm at a time; an L/R pill means report each arm.</p>
          <Credit />
          {children}
        </div>
      </main>
    </>
  );
}
