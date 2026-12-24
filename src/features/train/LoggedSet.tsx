import * as React from 'react';
import { Button } from '../../ui';
import { strings } from './strings';
import { useSetTableStyles } from './useSetTableStyles.styles';

/** A logged set, tap to edit it. */
export function LoggedSet({ index, text, onEdit }: { index: number; text: string; onEdit: (index: number) => void }) {
  const c = useSetTableStyles({});
  const edit = React.useCallback(() => onEdit(index), [onEdit, index]);
  return (
    <Button
      appearance="transparent"
      aria-label={strings.editSet({ n: index + 1, text })}
      className={c.logged}
      onClick={edit}
    >
      <span aria-hidden>{strings.tick}</span> <span className={c.value}>{text}</span>{' '}
      <span aria-hidden className={c.edit}>
        {strings.editHint}
      </span>
    </Button>
  );
}
