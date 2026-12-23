import { Body1 } from '@fluentui/react-components';
import { ExternalLink } from '../../shared/external-link';
import { ListGroup, SectionHeader } from '../../ui';
import { useExerciseDetailContext } from './exerciseDetailContext';
import { strings } from './strings';
import { useExerciseDetailStyles } from './useExerciseDetailStyles.styles';

/** Form links, which open in the browser. */
export function ExerciseLinks() {
  const links = useExerciseDetailContext(s => s.exercise?.links ?? []);
  const classes = useExerciseDetailStyles();
  const text = strings.detail;
  return (
    <section aria-label={text.links} className={classes.section}>
      <SectionHeader>{text.links}</SectionHeader>
      {links.length === 0 ? (
        <Body1 className={classes.note}>{text.noLinks}</Body1>
      ) : (
        <ListGroup>
          {links.map(link => (
            <li key={link.url} className={classes.linkRow}>
              <ExternalLink href={link.url}>{link.title}</ExternalLink>
            </li>
          ))}
        </ListGroup>
      )}
    </section>
  );
}
