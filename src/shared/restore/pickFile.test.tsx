import { afterEach, describe, expect, it, vi } from 'vitest';
import { pickFile } from './pickFile';

afterEach(() => (document.body.innerHTML = ''));

const inputs = () => [...document.querySelectorAll<HTMLInputElement>('input[type=file]')];

describe('pickFile', () => {
  it('opens a hidden chooser and hands over the chosen file', () => {
    const click = vi.spyOn(HTMLInputElement.prototype, 'click').mockImplementation(() => undefined);
    const onFile = vi.fn();
    pickFile('.zip', 'Backup zip', onFile);
    const [input] = inputs();
    expect(click).toHaveBeenCalledOnce();
    expect([input!.hidden, input!.accept, input!.getAttribute('aria-label')]).toEqual([true, '.zip', 'Backup zip']);
    const file = new File(['x'], 'a.zip');
    Object.defineProperty(input, 'files', { value: [file] });
    input!.dispatchEvent(new Event('change'));
    expect(onFile).toHaveBeenCalledWith(file);
    click.mockRestore();
  });

  it('keeps one chooser in the page, however often it is asked for', () => {
    pickFile('.zip', 'Backup zip', vi.fn());
    pickFile('.zip', 'Backup zip', vi.fn());
    expect(inputs()).toHaveLength(1);
  });
});
