/**
 * @fileoverview Billing store
 * @description The operation in progress and the last error, read by every
 * `useStripeBilling` call: the button that starts a checkout and the text that shows its
 * error use two calls of the hook. Not exported to consumers.
 *
 * @version 0.1.0
 * @since 0.5.3
 * @author AMBROISE PARK Consulting
 */

import { createDoNotDevStore, handleError } from '@donotdev/core';

/** State of {@link useBillingStore}. */
export interface BillingState {
  /** An operation is running */
  loading: boolean;
  /** Message of the last operation that failed, until the next one starts */
  error: string | null;
}

/** The state shared by every `useStripeBilling` call. */
export const useBillingStore = createDoNotDevStore<BillingState>({
  name: 'billing',
  createStore: () => ({ loading: false, error: null }),
});

/**
 * Runs a billing operation: `loading` while it runs, its error reported and kept.
 *
 * @param operation - Name of the operation, for the error report
 * @param userMessage - Translated message shown when it fails
 * @param action - The operation
 * @param context - More details for the error report
 * @returns What the operation returns
 * @throws The handled error
 */
export async function runBillingOperation<T>(
  operation: string,
  userMessage: string,
  action: () => Promise<T>,
  context?: Record<string, unknown>
): Promise<T> {
  useBillingStore.setState({ loading: true, error: null });
  try {
    return await action();
  } catch (cause) {
    const error = handleError(cause, {
      userMessage,
      context: { operation, ...context },
      severity: 'error',
    });
    useBillingStore.setState({ error: error.message });
    throw error;
  } finally {
    useBillingStore.setState({ loading: false });
  }
}
