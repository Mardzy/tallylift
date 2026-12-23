import * as React from 'react';
import { Caption1 } from '@fluentui/react-components';
import { Button } from '../../ui';
import { useResultsStyles } from './useResultsStyles.styles';

/**
 * "Showing 3 of 24 months" and a button that draws more. The count is a live region, so a screen reader hears what
 * a press added; when the last press removes the button, focus moves to the count instead of dropping to the page.
 */
export function EarlierControl({
  status,
  label,
  hasMore,
  onPress,
}: {
  status: string;
  label: string;
  hasMore: boolean;
  onPress: () => void;
}) {
  const classes = useResultsStyles({});
  const statusRef = React.useRef<HTMLDivElement>(null);
  const pressed = React.useRef(false);
  React.useEffect(() => {
    if (!hasMore && pressed.current) {
      pressed.current = false;
      statusRef.current?.focus();
    }
  }, [hasMore]);
  const press = React.useCallback(() => {
    pressed.current = true;
    onPress();
  }, [onPress]);
  return (
    <div className={classes.more}>
      <div ref={statusRef} role="status" tabIndex={-1} className={classes.status}>
        <Caption1>{status}</Caption1>
      </div>
      {hasMore ? (
        <Button appearance="subtle" onClick={press}>
          {label}
        </Button>
      ) : null}
    </div>
  );
}
