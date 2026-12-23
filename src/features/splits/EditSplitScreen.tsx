import { EditSplitBody } from './EditSplitBody';
import { EditSplitProvider } from './EditSplitContext';
import type { EditSplitOptions } from './useEditSplitState';

/** Edit split, at #/splits/~edit: its name, description, rotation and the order of its sessions. Back and Cancel go up to Splits. */
export function EditSplitScreen(options: EditSplitOptions) {
  return (
    <EditSplitProvider {...options}>
      <EditSplitBody />
    </EditSplitProvider>
  );
}
