import { DirtyGuardDialog } from '../../shared/forms';
import { TitleBar } from '../../ui';
import { useAddActivityContext } from './AddActivityContext';
import { AddActivityForm } from './AddActivityForm';
import { strings } from './strings';

/** The title bar and, under it, the form. */
export function AddActivityBody() {
  const mirrored = useAddActivityContext(s => s.mirrored);
  const back = useAddActivityContext(s => s.back);
  const guard = useAddActivityContext(s => s.guard);
  return (
    <main>
      <TitleBar title={strings.addActivity.title} mirrored={mirrored} backHref={back} backLabel={strings.back} />
      <AddActivityForm />
      <DirtyGuardDialog guard={guard} mirrored={mirrored} />
    </main>
  );
}
