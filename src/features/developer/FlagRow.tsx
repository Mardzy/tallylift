import { Caption1, Switch, type SwitchOnChangeData } from '@fluentui/react-components';
import * as React from 'react';
import { strings } from './strings';
import type { FlagRowData } from './flagRows';
import { useFlagsScreenStyles } from './useFlagsScreenStyles.styles';
import type { FlagName } from '../../shared/flags';

export interface FlagRowProps {
  row: FlagRowData;
  onToggle: (name: FlagName, on: boolean) => void;
}

/** One flag: a switch named after it, what it shows, and the issue that owns it. */
export function FlagRow({ row, onToggle }: FlagRowProps) {
  const classes = useFlagsScreenStyles();
  const metaId = React.useId();
  const onChange = React.useCallback(
    (_e: React.ChangeEvent<HTMLInputElement>, data: SwitchOnChangeData) => onToggle(row.name, data.checked),
    [onToggle, row.name],
  );
  return (
    <li className={classes.row}>
      <Switch label={row.name} checked={row.on} onChange={onChange} aria-describedby={metaId} />
      <Caption1 id={metaId} className={classes.meta}>
        {strings.flagMeta({ description: row.description, issue: row.issue, defaultOn: row.defaultOn })}
      </Caption1>
    </li>
  );
}
