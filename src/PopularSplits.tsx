// A guide to the splits people commonly follow and who each one tends to suit. It informs, it never recommends:
// copying one puts an editable copy in the split builder.
import { useState } from "react";
import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, Button, tokens } from "@fluentui/react-components";
import { TEMPLATES, type ExampleId } from "../lib/templates";
import ConfirmDialog from "./ConfirmDialog";
import { exampleDraft, loadDraft, saveDraft } from "./draft";
import Page, { useCards } from "./Page";

const row = { margin: "6px 0 0" } as const;

export default function PopularSplits() {
  const c = useCards();
  const [replace, setReplace] = useState<ExampleId | null>(null);
  const copy = (id: ExampleId) => {
    saveDraft(exampleDraft(id));
    location.hash = "#/build";
  };
  return (
    <Page title="Popular workout splits" lead="How people commonly divide up their training. The best one is the one you'll keep doing.">
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <Accordion multiple collapsible>
          {TEMPLATES.map((t) => (
            <AccordionItem key={t.id} value={t.id} className={c.card} style={{ marginBottom: 12 }}>
              <AccordionHeader size="extra-large" expandIconPosition="end" expandIcon={{ style: { flex: "0 0 auto" } }} style={{ minHeight: 56 }}>
                <span style={{ flex: "1 1 0%", minWidth: 0 }}>
                  <strong style={{ display: "block", fontSize: 18 }}>{t.name}</strong>
                  <span style={{ display: "block", fontWeight: 400, fontSize: 14, lineHeight: "20px" }}>{t.guide.short}</span>
                </span>
              </AccordionHeader>
              <AccordionPanel>
                <p style={{ margin: "4px 0 0" }}>{t.guide.start}</p>
                <p style={row}>{t.guide.next}</p>
                <Accordion collapsible>
                  <AccordionItem value="advanced">
                    <AccordionHeader size="large" expandIconPosition="end" expandIcon={{ style: { flex: "0 0 auto", color: tokens.colorBrandForeground1 } }} style={{ minHeight: 48 }}>
                      <span style={{ flex: "1 1 0%", color: tokens.colorBrandForeground1, fontWeight: 700 }}>Advanced</span>
                    </AccordionHeader>
                    <AccordionPanel>
                      <p style={row}>
                        <strong>Sessions:</strong> {t.sessions.map((s) => s.name).join(", ")}
                      </p>
                      <p style={row}>
                        <strong>Each muscle is trained:</strong> {t.guide.frequency}
                      </p>
                      <p style={row}>
                        <strong>May suit:</strong> {t.guide.suits}
                      </p>
                      <p style={row}>
                        <strong>Keep in mind:</strong> {t.guide.consider}
                      </p>
                    </AccordionPanel>
                  </AccordionItem>
                </Accordion>
                <Button
                  size="large"
                  style={{ width: "100%", minHeight: 48, marginTop: 12 }}
                  aria-label={`Copy ${t.name} and edit it`}
                  onClick={() => (loadDraft()?.plan ? setReplace(t.id) : copy(t.id))}
                >
                  Copy and edit
                </Button>
              </AccordionPanel>
            </AccordionItem>
          ))}
        </Accordion>
        <Button as="a" href="#/build" size="large" style={{ minHeight: 48 }}>
          Back to Build my split
        </Button>
      </div>
      {replace && (
        <ConfirmDialog
          title="Replace your unfinished split?"
          text="You have a split you haven't finished setting up. Copying this one replaces it."
          confirm="Replace"
          danger
          onCancel={() => setReplace(null)}
          onConfirm={() => copy(replace)}
        />
      )}
    </Page>
  );
}
