// A guide to the splits people commonly follow and who each one tends to suit. It informs, it never recommends:
// selecting one puts it in the split builder, where it can be changed.
import { useState } from 'react';
import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, Button, tokens } from '@fluentui/react-components';
import { TEMPLATES, type ExampleId } from '../lib/templates';
import ConfirmDialog from './ConfirmDialog';
import { exampleDraft, loadDraft, saveDraft } from './shared/onboarding';
import Page, { useCards } from './Page';

const row = { margin: '6px 0 0' } as const;

export default function PopularSplits() {
  const c = useCards();
  const [replace, setReplace] = useState<ExampleId | null>(null);
  const copy = (id: ExampleId) => {
    saveDraft(exampleDraft(id));
    location.hash = '#/build';
  };
  return (
    <Page
      title="Popular workout splits"
      lead="How people commonly divide up their training. The best one is the one you'll keep doing."
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
        <div
          style={{
            position: 'sticky',
            top: 0,
            zIndex: 5,
            backgroundColor: tokens.colorNeutralBackground3,
            padding: '4px 0 8px',
          }}
        >
          <Button as="a" href="#/build" size="large" style={{ width: '100%', minHeight: 48 }}>
            Back to Build my split
          </Button>
        </div>
        <Accordion multiple collapsible>
          {TEMPLATES.map(t => (
            <AccordionItem key={t.id} value={t.id} className={c.card} style={{ marginBottom: 12 }}>
              <AccordionHeader
                size="extra-large"
                expandIconPosition="end"
                expandIcon={{ style: { flex: '0 0 auto' } }}
                style={{ minHeight: 56 }}
              >
                <span style={{ flex: '1 1 0%', minWidth: 0 }}>
                  <strong style={{ display: 'block', fontSize: 18 }}>{t.name}</strong>
                  <span style={{ display: 'block', fontWeight: 400, fontSize: 14, lineHeight: '20px' }}>
                    {t.guide.short}
                  </span>
                </span>
              </AccordionHeader>
              <AccordionPanel>
                <p style={{ margin: '4px 0 0' }}>
                  <strong>Muscles trained:</strong> {t.guide.muscles}
                </p>
                <p style={row}>
                  <strong>May suit:</strong> {t.guide.suits}
                </p>
                <p style={row}>
                  <strong>Keep in mind:</strong> {t.guide.consider}
                </p>
                <Accordion collapsible>
                  <AccordionItem value="advanced">
                    <AccordionHeader
                      size="large"
                      expandIconPosition="end"
                      expandIcon={{ style: { flex: '0 0 auto', color: tokens.colorBrandForeground1 } }}
                      style={{ minHeight: 48 }}
                    >
                      <span style={{ flex: '1 1 0%', color: tokens.colorBrandForeground1, fontWeight: 700 }}>
                        Advanced
                      </span>
                    </AccordionHeader>
                    <AccordionPanel>
                      <p style={{ margin: '4px 0 0' }}>{t.guide.advanced}</p>
                    </AccordionPanel>
                  </AccordionItem>
                </Accordion>
                <Button
                  size="large"
                  style={{ width: '100%', minHeight: 48, marginTop: 12 }}
                  appearance="primary"
                  aria-label={`Select ${t.name}`}
                  onClick={() => (loadDraft()?.plan ? setReplace(t.id) : copy(t.id))}
                >
                  Select {t.name}
                </Button>
              </AccordionPanel>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
      {replace && (
        <ConfirmDialog
          title="Replace your unfinished split?"
          text="You have a split you haven't finished setting up. Selecting this one replaces it."
          confirm="Replace"
          danger
          onCancel={() => setReplace(null)}
          onConfirm={() => copy(replace)}
        />
      )}
    </Page>
  );
}
