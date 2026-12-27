import { Button, TitleBar } from '../../ui';
import { AddGlyph } from './AddGlyph';
import { strings } from './strings';

/** The Splits title bar with Add session: over the list on a phone, across both panes on a laptop (#929). */
export function SplitsTitleBar({ back, mirrored }: { back: string | null; mirrored: boolean }) {
  const backProps = back === null ? {} : { backHref: back, backLabel: strings.back };
  const add = (
    <Button as="a" href="#/splits/new" appearance="subtle" aria-label={strings.addSession} icon={<AddGlyph />} />
  );
  return <TitleBar title={strings.title} mirrored={mirrored} actions={[add]} {...backProps} />;
}
