import { Body1, Link } from '@fluentui/react-components';
import { ListGroup, SectionHeader } from '../../ui';
import { useExerciseDetailContext } from './exerciseDetailContext';
import { strings } from './strings';
import { useExerciseDetailStyles } from './useExerciseDetailStyles.styles';

/** Form links, which open in a new tab. */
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
              <Link href={link.url} target="_blank" rel="noreferrer noopener">
                {link.title}
              </Link>
            </li>
          ))}
        </ListGroup>
      )}
    </section>
  );
}
