import { Body1, Button, mergeClasses } from '@fluentui/react-components';
import { ListGroup, ListRow } from '../../ui';
import { FlagRow } from './FlagRow';
import { strings } from './strings';
import { useFlagsScreenState } from './useFlagsScreenState';
import { flagsScreenClassNames, useFlagsScreenRootStyles, useFlagsScreenStyles } from './useFlagsScreenStyles.styles';

/** Settings > Feature flags, at #/profile/settings/developer. Not in any menu: open it by its link. */
export function FlagsScreen({ className }: { className?: string }) {
  const state = useFlagsScreenState();
  const rootClass = useFlagsScreenRootStyles();
  const classes = useFlagsScreenStyles();
  return (
    <section className={mergeClasses(flagsScreenClassNames.root, rootClass, className)} aria-label={strings.flagsLabel}>
      <Body1>{strings.flagsLead}</Body1>
      <ul className={mergeClasses(flagsScreenClassNames.list, classes.list)}>
        {state.rows.map(row => (
          <FlagRow key={row.name} row={row} onToggle={state.toggle} />
        ))}
      </ul>
      <Button disabled={!state.anyOverride} onClick={state.reset}>
        {strings.reset}
      </Button>
      <ListGroup>
        <ListRow
          title={strings.galleryLink}
          secondary={strings.galleryLinkSecondary}
          href="#/profile/settings/developer/gallery"
        />
      </ListGroup>
    </section>
  );
}
