const ID = 'tallylift-pick-file';

/**
 * Open the system's file chooser and hand over the chosen file; nothing happens when the person cancels. A hidden
 * input made on demand, as Fluent has no file field. It stays in the page until the next pick: a detached one may be
 * collected before the chooser answers.
 */
export function pickFile(accept: string, label: string, onFile: (file: File) => void): void {
  document.getElementById(ID)?.remove();
  const input = document.createElement('input');
  input.id = ID;
  input.type = 'file';
  input.accept = accept;
  input.hidden = true;
  input.setAttribute('aria-label', label);
  input.addEventListener('change', () => {
    const file = input.files?.[0];
    if (file) onFile(file);
  });
  document.body.append(input);
  input.click();
}
