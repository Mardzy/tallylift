import { QuickAddBody } from './QuickAddBody';
import { QuickAddProvider } from './QuickAddContext';
import type { QuickAddOptions } from './useQuickAddState';

/** Quick add, at #/profile/quick-add: one set on any day. */
export function QuickAddScreen(props: QuickAddOptions) {
  return (
    <QuickAddProvider {...props}>
      <QuickAddBody />
    </QuickAddProvider>
  );
}
