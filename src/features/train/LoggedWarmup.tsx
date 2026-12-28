import { mergeClasses } from '@fluentui/react-components';
import * as React from 'react';
import { Button } from '../../ui';
import { strings } from './strings';
import { useSetTableStyles } from './useSetTableStyles.styles';

/** A logged warm-up set, greyed: tap to edit or delete it. */
export function LoggedWarmup({
  index,
  text,
  onEdit,
}: {
  index: number;
  text: string;
  onEdit: (index: number) => void;
}) {
  const c = useSetTableStyles({});
  const edit = React.useCallback(() => onEdit(index), [onEdit, index]);
  return (
    <Button
      appearance="transparent"
      aria-label={strings.warmupEdit({ n: index + 1, text })}
      className={mergeClasses(c.logged, c.muted)}
      onClick={edit}
    >
      <span className={c.value}>{text}</span>{' '}
      <span aria-hidden className={c.edit}>
        {strings.editHint}
      </span>
    </Button>
  );
}
