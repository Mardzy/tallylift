import { TitleBar } from '../../ui';
import { useAddActivityContext } from './AddActivityContext';
import { AddActivityForm } from './AddActivityForm';
import { strings } from './strings';

/** The title bar and, under it, the form. */
export function AddActivityBody() {
  const mirrored = useAddActivityContext(s => s.mirrored);
  const back = useAddActivityContext(s => s.back);
  return (
    <main>
      <TitleBar title={strings.addActivity.title} mirrored={mirrored} backHref={back} backLabel={strings.back} />
      <AddActivityForm />
    </main>
  );
}
