import { render } from '@testing-library/react';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { useChatSurfaceStyles } from '../features/chat/useChatSurfaceStyles.styles';
import { useFloatingButtonStyles } from '../features/chat/useFloatingButtonStyles.styles';
import { usePeekStyles } from '../ui/Peek/usePeekStyles.styles';
import { useSheetStyles } from '../ui/Sheet/useSheetStyles.styles';
import { useNavStyles } from './shell/useNavStyles.styles';
import { useStatusBarScrimStyles } from './shell/useStatusBarScrimStyles.styles';
import { useShellStyles } from './shell/useShellStyles.styles';
import { useToasterStyles } from './useToasterStyles.styles';

/**
 * The raw rules Griffel inserts while the probe renders. jsdom's CSS parser drops a declaration it cannot read (`env()`),
 * so the rules are caught as text on their way in, before it sees them.
 */
const inserted: string[] = [];
const realInsertRule = CSSStyleSheet.prototype.insertRule;
beforeAll(() => {
  CSSStyleSheet.prototype.insertRule = function (rule: string, index?: number) {
    inserted.push(rule);
    return realInsertRule.call(this, rule, index);
  };
});
afterAll(() => {
  CSSStyleSheet.prototype.insertRule = realInsertRule;
});

/** The declarations of the rules that the given class names select. */
const rulesFor = (classNames: string) =>
  classNames
    .split(' ')
    .map(c =>
      inserted
        .filter(r => r.startsWith(`.${c}{`) || r.startsWith(`.${c} {`))
        .map(r => r.replace(/\s+/g, ''))
        .join(';'),
    )
    .join(';');

function Probe({ onClasses }: { onClasses: (c: Record<string, string>) => void }) {
  const toaster = useToasterStyles();
  const nav = useNavStyles({ mirrored: false });
  const navMirrored = useNavStyles({ mirrored: true });
  const shell = useShellStyles({ layout: 'rail', mirrored: false, coachButton: true });
  const button = useFloatingButtonStyles({ bar: false, mirrored: false, yielded: false });
  const scrim = useStatusBarScrimStyles().scrim;
  const chatEnd = useChatSurfaceStyles({ side: 'end' });
  const chatStart = useChatSurfaceStyles({ side: 'start' });
  const sheet = useSheetStyles({});
  const peek = usePeekStyles({ mirrored: false });
  onClasses({
    chatSheet: chatEnd.sheet,
    chatPanelEnd: chatEnd.panel,
    chatPanelStart: chatStart.panel,
    chatInline: chatEnd.inline,
    drawer: sheet.drawer,
    peek: peek.surface,
    scrim,
    toaster: toaster.root,
    rail: nav.rail,
    railMirrored: navMirrored.rail,
    content: shell.content,
    button,
  });
  return null;
}

function classes() {
  const found: { current: Record<string, string> } = { current: {} };
  render(<Probe onClasses={c => (found.current = c)} />);
  return found.current as Record<
    | 'scrim'
    | 'toaster'
    | 'rail'
    | 'railMirrored'
    | 'content'
    | 'button'
    | 'chatSheet'
    | 'chatPanelEnd'
    | 'chatPanelStart'
    | 'chatInline'
    | 'drawer'
    | 'peek',
    string
  >;
}

describe('safe-area insets (#589 #590 #591)', () => {
  it('starts the toast under the status bar', () => {
    expect(rulesFor(classes().toaster)).toContain('margin-top:env(safe-area-inset-top)');
  });

  it('keeps an opaque strip fixed behind the status bar, above the screens (#686)', () => {
    const scrim = rulesFor(classes().scrim);
    expect(scrim).toContain('position:fixed');
    expect(scrim).toContain('height:env(safe-area-inset-top)');
    expect(scrim).toContain('z-index:1000000');
  });

  it('keeps the rail fixed, below the status bar and inside the side inset, on either side', () => {
    const c = classes();
    const rail = rulesFor(c.rail);
    expect(rail).toContain('position:fixed');
    expect(rail).toContain('env(safe-area-inset-top)');
    expect(rail).toContain('inset-inline-start:env(safe-area-inset-left)');
    expect(rulesFor(c.railMirrored)).toContain('inset-inline-end:env(safe-area-inset-right)');
  });

  it('gives the AI button and the room the content leaves for it the same bottom inset', () => {
    const c = classes();
    expect(rulesFor(c.button)).toContain('env(safe-area-inset-bottom)');
    expect(rulesFor(c.content)).toContain('env(safe-area-inset-bottom)');
  });

  it('keeps the bottom sheets above the gesture bar (#871)', () => {
    const c = classes();
    expect(rulesFor(c.chatSheet)).toContain('padding-bottom:env(safe-area-inset-bottom)');
    expect(rulesFor(c.drawer)).toContain('padding-bottom:env(safe-area-inset-bottom)');
    // The peek is a bottom sheet only on a narrow window, so its rule is inside a media query.
    const media = inserted.filter(r => r.startsWith('@media') && c.peek.split(' ').some(n => r.includes(`.${n}{`)));
    expect(media.join('').replace(/\s+/g, '')).toContain('padding-bottom:env(safe-area-inset-bottom)');
  });

  it('keeps the side panel inside the system bars, on either side (#871)', () => {
    const c = classes();
    expect(rulesFor(c.chatInline)).toContain('top:env(safe-area-inset-top)');
    for (const panel of [c.chatPanelEnd, c.chatPanelStart]) {
      expect(rulesFor(panel)).toContain('padding-top:env(safe-area-inset-top)');
      expect(rulesFor(panel)).toContain('padding-bottom:env(safe-area-inset-bottom)');
    }
    expect(rulesFor(c.chatPanelEnd)).toContain('padding-right:env(safe-area-inset-right)');
    expect(rulesFor(c.chatPanelStart)).toContain('padding-left:env(safe-area-inset-left)');
  });
});
