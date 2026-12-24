import { Field } from '@fluentui/react-components';
import * as React from 'react';
import { SearchSelect } from '../forms';
import { strings } from './strings';
import { useSessionEditorContext } from './sessionEditorContext';
import { useSessionEditorStyles } from './useSessionEditorStyles.styles';

/** Adds an exercise: choosing one from the list puts it at the end of the session. */
export function AddSlot() {
  const options = useSessionEditorContext(s => s.exerciseOptions);
  const addSlot = useSessionEditorContext(s => s.addSlot);
  const addFocus = useSessionEditorContext(s => s.addFocus);
  const selectRef = React.useRef<HTMLInputElement>(null);
  // After a confirmed Remove the pressed button is gone: put focus here, after the dialog has given it back.
  React.useEffect(() => {
    if (!addFocus) return;
    const frame = requestAnimationFrame(() => selectRef.current?.focus());
    return () => cancelAnimationFrame(frame);
  }, [addFocus]);
  const classes = useSessionEditorStyles();
  const items = React.useMemo(() => options.map(name => ({ value: name, label: name })), [options]);
  const choose = React.useCallback((name: string) => name && addSlot(name), [addSlot]);
  return (
    <Field label={strings.addLabel}>
      <SearchSelect
        ref={selectRef}
        options={items}
        value=""
        onSelect={choose}
        placeholder={strings.addPlaceholder}
        className={classes.input}
      />
    </Field>
  );
}
