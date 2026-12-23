import * as React from 'react';

export interface CrashBoundaryProps {
  /** What to show for the error that was thrown while rendering `children`. */
  fallback: (error: Error) => React.ReactNode;
  /** When this changes the boundary tries `children` again, so opening another screen leaves the crash screen. */
  resetKey?: string;
  children: React.ReactNode;
}

interface CrashBoundaryState {
  error: Error | null;
  resetKey: string | undefined;
}

/**
 * Catches an error thrown while rendering the screens below it and shows `fallback` instead of a blank page.
 * It has to be a class: React offers no hook for this. It holds no app logic.
 */
export class CrashBoundary extends React.Component<CrashBoundaryProps, CrashBoundaryState> {
  override state: CrashBoundaryState = { error: null, resetKey: this.props.resetKey };

  static getDerivedStateFromError(error: unknown): Partial<CrashBoundaryState> {
    return { error: error instanceof Error ? error : new Error(String(error)) };
  }

  static getDerivedStateFromProps(
    props: CrashBoundaryProps,
    state: CrashBoundaryState,
  ): Partial<CrashBoundaryState> | null {
    return props.resetKey === state.resetKey ? null : { error: null, resetKey: props.resetKey };
  }

  override render() {
    return this.state.error ? this.props.fallback(this.state.error) : this.props.children;
  }
}
