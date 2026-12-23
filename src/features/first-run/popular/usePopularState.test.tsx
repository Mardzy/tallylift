import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { TEMPLATES } from '../../../../lib/templates';
import { clearDraft, exampleDraft, freshDraft, loadDraft, saveDraft } from '../../../shared/onboarding';
import { usePopularState } from './usePopularState';

beforeEach(() => {
  clearDraft();
  location.hash = '#/splits/~popular';
});
afterEach(() => clearDraft());

describe('usePopularState', () => {
  it('lists the four examples', () => {
    const { result } = renderHook(() => usePopularState());
    expect(result.current.templates).toEqual(TEMPLATES);
    expect(result.current.templates).toHaveLength(4);
  });

  it('picking one saves it as the draft at the edit step and opens the builder', () => {
    const { result } = renderHook(() => usePopularState());
    act(() => result.current.select('ppl'));
    expect(loadDraft()).toEqual(exampleDraft('ppl'));
    expect(loadDraft()?.step).toBe('edit');
    expect(location.hash).toBe('#/build');
    expect(result.current.replacing).toBe(false);
  });

  it('asks first when a split is being built, and keeps it on Cancel', () => {
    saveDraft(exampleDraft('full-body'));
    const { result } = renderHook(() => usePopularState());
    act(() => result.current.select('ppl'));
    expect(result.current.replacing).toBe(true);
    expect(loadDraft()?.from).toBe('full-body');
    expect(location.hash).toBe('#/splits/~popular');
    act(() => result.current.cancel());
    expect(result.current.replacing).toBe(false);
    expect(loadDraft()?.from).toBe('full-body');
  });

  it('replaces the split being built on confirm', () => {
    saveDraft(exampleDraft('full-body'));
    const { result } = renderHook(() => usePopularState());
    act(() => result.current.select('upper-lower-4'));
    act(() => result.current.confirm());
    expect(loadDraft()?.from).toBe('upper-lower-4');
    expect(location.hash).toBe('#/build');
    expect(result.current.replacing).toBe(false);
  });

  it('does not ask when the draft has no plan yet', () => {
    saveDraft({ ...freshDraft(), from: 'own' });
    const { result } = renderHook(() => usePopularState());
    act(() => result.current.select('body-part-5'));
    expect(result.current.replacing).toBe(false);
    expect(loadDraft()?.from).toBe('body-part-5');
  });
});
