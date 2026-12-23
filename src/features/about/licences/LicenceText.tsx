import { Caption1 } from '@fluentui/react-components';
import { readableText } from './readableText';
import { useLicencesStyles } from './useLicencesStyles.styles';

/** A licence text as a list row, with its line breaks kept. */
export function LicenceText({ text }: { text: string }) {
  const classes = useLicencesStyles({});
  return (
    <li className={classes.text}>
      <Caption1 className={classes.textBody}>{readableText(text)}</Caption1>
    </li>
  );
}
