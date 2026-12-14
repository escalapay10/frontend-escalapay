import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useLiveValidation } from './useLiveValidation';

describe('useLiveValidation', () => {
  it('ningún campo es visible hasta tocarlo con algo escrito o intentar enviar', () => {
    const { result } = renderHook(() => useLiveValidation<'a' | 'b'>());
    expect(result.current.isVisible('a')).toBe(false);

    act(() => result.current.touch('a', '   '));
    expect(result.current.isVisible('a')).toBe(false);

    act(() => result.current.touch('a', 'x'));
    expect(result.current.isVisible('a')).toBe(true);
    expect(result.current.isVisible('b')).toBe(false);

    act(() => result.current.markSubmitAttempted());
    expect(result.current.isVisible('b')).toBe(true);
    expect(result.current.submitAttempted).toBe(true);
  });
});
