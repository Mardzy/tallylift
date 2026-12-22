import { EmptyState, ListGroup, SectionHeader, Button } from '../../ui';
import { EntryRows, type EntryRowsProps } from './EntryRows';
import { useProfileStyles } from './useProfileStyles.styles';
import { useProfileContext } from './ProfileContext';

export interface EntrySectionProps extends EntryRowsProps {
  region: string;
  header: string;
  add: string;
  addHref: string;
  emptyTitle: string;
  emptyText?: string;
}

/** Bodyweight or measurements: a heading with Add, the entries, or what to do when there are none. */
export function EntrySection(props: EntrySectionProps) {
  const mirrored = useProfileContext(s => s.mirrored);
  const classes = useProfileStyles({ mirrored });
  const heading = (
    <div className={classes.heading}>
      <SectionHeader>{props.header}</SectionHeader>
      {props.rows.length > 0 && (
        <Button as="a" href={props.addHref} appearance="subtle">
          {props.add}
        </Button>
      )}
    </div>
  );
  return (
    <section aria-label={props.region}>
      {props.rows.length === 0 ? (
        <>
          {heading}
          <EmptyState
            title={props.emptyTitle}
            {...(props.emptyText && { text: props.emptyText })}
            action={
              <Button as="a" href={props.addHref} appearance="primary">
                {props.add}
              </Button>
            }
          />
        </>
      ) : (
        <ListGroup header={heading}>
          <EntryRows {...props} />
        </ListGroup>
      )}
    </section>
  );
}
