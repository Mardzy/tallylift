// One toast at a time, optionally with an action such as Undo. `showToast()` can be called from anywhere, in or out of
// React: the app's Fluent Toaster (src/app/AppToaster.tsx) registers itself here, and shows toasts at the top of the screen.
import type { useToastController } from '@fluentui/react-components';
import { ToastContent } from './app/ToastContent';

type Controller = Pick<ReturnType<typeof useToastController>, 'dispatchToast' | 'updateToast' | 'dismissAllToasts'>;
interface ToastAction {
  label: string;
  run: () => void | Promise<void>;
}

/** The id of the app's one Toaster. */
export const TOASTER_ID = 'tallylift-toasts';
const TIMEOUT_MS = 7000;
let toaster: Controller | null = null;
/** The toast on screen, until it starts to leave. */
let current: string | null = null;
let sequence = 0;

/** Called by the Toaster when it mounts, and with null when it unmounts. */
export function registerToaster(controller: Controller | null): void {
  toaster = controller;
  if (!controller) current = null;
}

/**
 * Show a toast. One already showing is changed in place, with a fresh timer, so two never stand on screen together.
 * Does nothing before the Toaster is mounted.
 */
export function showToast(text: string, action?: ToastAction): void {
  if (!toaster) return;
  const content = <ToastContent text={text} action={action} />;
  const shared = { intent: 'info', timeout: TIMEOUT_MS } as const;
  if (current) {
    toaster.updateToast({ toastId: current, content, ...shared });
    return;
  }
  const toastId = `tallylift-toast-${++sequence}`;
  current = toastId;
  toaster.dispatchToast(content, {
    toastId,
    position: 'top',
    ...shared,
    onStatusChange: (_e, { status }) => {
      if (status === 'dismissed' && current === toastId) current = null;
    },
  });
}

export function dismissToast(): void {
  toaster?.dismissAllToasts();
  current = null;
}
