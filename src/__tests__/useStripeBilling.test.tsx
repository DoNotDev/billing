/**
 * @fileoverview useStripeBilling: one loading and one error for every call
 *
 * @version 0.1.0
 * @since 0.5.3
 * @author AMBROISE PARK Consulting
 */

import { act, renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import type { AuthUser } from '@donotdev/core';

const { call } = vi.hoisted(() => ({ call: vi.fn() }));

vi.mock('@donotdev/core', async (original) => ({
  ...(await original<object>()),
  useFeatureConsent: () => true,
  useTranslation: () => ({ t: (key: string) => key }),
  getProvider: () => ({ call }),
}));

import { useBillingStore } from '../billingStore';
import { useStripeBilling } from '../useStripeBilling';

const authState = {
  user: { id: 'u1', email: 'a@b.test' } as AuthUser,
  status: 'ready' as const,
};

const renderBilling = () =>
  renderHook(() => ({
    changePlan: useStripeBilling('changePlan', authState),
    loading: useStripeBilling('loading', authState),
    error: useStripeBilling('error', authState),
    clearError: useStripeBilling('clearError', authState),
  }));

describe('useStripeBilling', () => {
  beforeEach(() => {
    call.mockReset();
    useBillingStore.setState({ loading: false, error: null });
  });

  it('shows the operation of one call in the loading of another', async () => {
    let finish: (value: { success: boolean }) => void = () => {};
    call.mockReturnValue(
      new Promise((resolve) => {
        finish = resolve;
      })
    );
    const { result } = renderBilling();
    let running: Promise<unknown> = Promise.resolve();
    act(() => {
      running = result.current.changePlan('price_1', 'pro');
    });
    expect(result.current.loading).toBe(true);
    await act(async () => {
      finish({ success: true });
      await running;
    });
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBeNull();
  });

  it('shows the error of one call in the error of another, until cleared', async () => {
    call.mockRejectedValue(new Error('down'));
    const { result } = renderBilling();
    await act(async () => {
      await expect(
        result.current.changePlan('price_1', 'pro')
      ).rejects.toThrow();
    });
    expect(result.current.error).toBeTruthy();
    expect(result.current.loading).toBe(false);
    act(() => result.current.clearError());
    expect(result.current.error).toBeNull();
  });
});
