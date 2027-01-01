'use client';

/**
 * @fileoverview useStripeBilling Hook - Single entry point for all Stripe billing operations
 * @description React hook for accessing billing state and methods. Provides property-based access
 * to checkout, subscription management, and billing state. Matches useAuth pattern for consistency.
 *
 * **Automatic Overlay System:**
 * For redirect operations (checkout, portal), the hook automatically shows a fullscreen blocking
 * overlay with operation-specific i18n messaging. Zero consumer configuration required.
 *
 * **Architecture (matches useAuth pattern):**
 * - useStripeBilling (React entry point) ← THIS FILE
 * - Single entry point for all billing operations (checkout + subscription management)
 * - `loading` and `error` are shared by every call of the hook (`billingStore`)
 * - Callable provider for Stripe integration (configureProviders({ callable: adapter }))
 *
 * **Usage:**
 * ```typescript
 * // Get auth state first (required)
 * const user = useAuth('user');
 * const status = useAuth('status');
 * const authState = { user, status };
 *
 * // Methods - framework handles overlay automatically for redirects
 * const checkout = useStripeBilling('checkout', authState);
 * await checkout({ billingConfigKey: 'pro_monthly' });
 * // → Shows "Redirecting to Stripe" / "Initializing secure payment..."
 *
 * const openCustomerPortal = useStripeBilling('openCustomerPortal', authState);
 * await openCustomerPortal();
 * // → Shows "Redirecting to Stripe" / "Opening billing portal..."
 *
 * // Optional: Loading state for custom button disabling
 * const loading = useStripeBilling('loading', authState);
 * ```
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */

import { useCallback } from 'react';

import type {
  AuthUser,
  BillingAPI,
  CheckoutOptions,
  CreateCheckoutSessionRequestInput,
  StripeCheckoutResponse,
  FeatureStatus,
} from '@donotdev/core';
import {
  DEGRADED_BILLING_API,
  FEATURE_STATUS,
  isClient,
  handleError,
  getProvider,
  FRAMEWORK_FEATURES,
  redirectToExternalUrl,
  useFeatureConsent,
  useOverlay,
  useTranslation,
} from '@donotdev/core';

import { runBillingOperation, useBillingStore } from './billingStore';

/** Calls a server function of the app's `callable` provider (`configureProviders`). */
function call<TReq, TRes>(functionName: string, data: TReq): Promise<TRes> {
  return getProvider('callable').call<TReq, TRes>(functionName, data);
}

function clearError(): void {
  useBillingStore.setState({ error: null });
}

/**
 * Auth state passed from parent component.
 * Required for billing to work - removes race condition from dynamic import.
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */
export interface BillingAuthState {
  user: AuthUser | null;
  status: FeatureStatus;
}

/**
 * React hook for Stripe billing with property-based access
 *
 * Single entry point for all Stripe billing operations (checkout and subscription management).
 * `loading` and `error` are shared: every call of the hook reads the same operation.
 *
 * **IMPORTANT:** Auth state must be passed from parent component to avoid race conditions.
 * The hook returns `isAvailable: false` until auth status is `ready`.
 *
 * **Property-based access (matches useAuth pattern):**
 * ```typescript
 * // ✅ First, get auth state from useAuth
 * const user = useAuth('user');
 * const status = useAuth('status'); // 'initializing' | 'ready' | 'degraded' | 'error'
 * const authState = { user, status };
 *
 * // ✅ State (reactive, re-renders on change)
 * const billingStatus = useStripeBilling('status', authState);
 * const error = useStripeBilling('error', authState);
 * const isAvailable = useStripeBilling('isAvailable', authState);
 *
 * // ✅ Checkout (stable, never re-renders)
 * const checkout = useStripeBilling('checkout', authState);
 * await checkout({ billingConfigKey: 'pro_monthly' });
 *
 * // ✅ Subscription management (stable, never re-renders)
 * const cancelSubscription = useStripeBilling('cancelSubscription', authState);
 * const changePlan = useStripeBilling('changePlan', authState);
 * const refreshStatus = useStripeBilling('refreshStatus', authState);
 * const openCustomerPortal = useStripeBilling('openCustomerPortal', authState);
 * ```
 *
 * **How it works:**
 * - Auth state must be passed as second param (reactive to auth changes)
 * - State properties (loading, error) → one store shared by every call (reactive)
 * - Methods (checkout, cancelSubscription, changePlan, etc.) → useCallback (stable)
 *
 * @template K - The property key from BillingAPI
 * @param key - Property name to access (loading, error, checkout, cancelSubscription, changePlan, refreshStatus, openCustomerPortal, clearError, isAvailable)
 * @param authState - Auth state from useAuth hook (user, status)
 * @returns The value of the specified property
 *
 * @example
 * ```typescript
 * // Get auth state first (required)
 * const user = useAuth('user');
 * const status = useAuth('status');
 * const authState = { user, status };
 *
 * // Check if billing is available before showing UI
 * const isAvailable = useStripeBilling('isAvailable', authState);
 * if (!isAvailable) return null; // Wait for auth
 *
 * // Get billing status (re-renders when status changes)
 * const billingStatus = useStripeBilling('status', authState);
 * if (billingStatus === 'initializing') return <Spinner />;
 *
 * // Get checkout method (stable, never re-renders)
 * const checkout = useStripeBilling('checkout', authState);
 * await checkout({ billingConfigKey: 'pro_monthly' });
 * ```
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */
export function useStripeBilling<K extends keyof BillingAPI>(
  key: K,
  authState?: BillingAuthState
): BillingAPI[K] {
  const user = authState?.user ?? null;
  const authReady = authState?.status === FEATURE_STATUS.READY;

  const canProceed = useFeatureConsent(FRAMEWORK_FEATURES.BILLING);
  const { t } = useTranslation('billing');

  const loading = useBillingStore((state) => state.loading);
  const error = useBillingStore((state) => state.error);
  const showRedirectOverlay = useOverlay('showRedirectOverlay');
  const hideRedirectOverlay = useOverlay('hideRedirectOverlay');

  const signedInUser = useCallback((): AuthUser => {
    if (user) return user;
    const refused = handleError(new Error('User must be authenticated'), {
      userMessage: t('errors.unauthenticated'),
      severity: 'warning',
    });
    useBillingStore.setState({ error: refused.message });
    throw refused;
  }, [user, t]);

  const checkout = useCallback(
    async (options: CheckoutOptions): Promise<StripeCheckoutResponse> => {
      const buyer = signedInUser();
      const billingConfigKey =
        options.billingConfigKey ?? options.metadata?.billingConfigKey;

      showRedirectOverlay('stripe-checkout');
      try {
        return await runBillingOperation(
          'checkout',
          t('errors.checkout_failed'),
          async () => {
            if (!billingConfigKey) {
              throw new Error('checkout: billingConfigKey is required');
            }
            const github = buyer.providerData?.find(
              (provider) => provider.providerId === 'github.com'
            );
            const {
              sessionId,
              sessionUrl,
              success,
              error: refusal,
            } = await call<
              CreateCheckoutSessionRequestInput,
              StripeCheckoutResponse
            >('createCheckoutSession', {
              billingConfigKey,
              ...(options.lineItems && { lineItems: options.lineItems }),
              priceId: options.priceId,
              currency: options.currency,
              mode: options.mode,
              ...(buyer.email && { customerEmail: buyer.email }),
              metadata: {
                ...(github?.displayName && {
                  githubDisplayName: github.displayName,
                }),
                ...(github?.uid && { githubUid: github.uid }),
                ...options.metadata,
                billingConfigKey,
              },
              successUrl:
                options.successUrl ||
                `${window.location.origin}/billing/success`,
              cancelUrl: options.cancelUrl || window.location.href,
              allowPromotionCodes: options.allowPromotionCodes ?? true,
            });

            if (success === false) {
              throw new Error(refusal || t('errors.server_error'));
            }
            if (!sessionUrl) throw new Error(t('errors.no_checkout_url'));
            return { sessionId, sessionUrl, success: true, error: undefined };
          },
          { billingConfigKey, priceId: options.priceId, mode: options.mode }
        );
      } catch (failure) {
        hideRedirectOverlay();
        throw failure;
      }
    },
    [signedInUser, t, showRedirectOverlay, hideRedirectOverlay]
  );

  const cancelSubscription = useCallback(async () => {
    const { id: userId } = signedInUser();
    return runBillingOperation(
      'cancelSubscription',
      t('errors.cancel_failed'),
      () =>
        call<Record<string, never>, { success: boolean; endsAt: string }>(
          'cancelSubscription',
          {}
        ),
      { userId }
    );
  }, [signedInUser, t]);

  const changePlan = useCallback(
    async (newPriceId: string, billingConfigKey: string) => {
      const { id: userId } = signedInUser();
      return runBillingOperation(
        'changePlan',
        t('errors.change_plan_failed'),
        () =>
          call<
            { newPriceId: string; billingConfigKey: string },
            { success: boolean }
          >('changePlan', { newPriceId, billingConfigKey }),
        { userId, newPriceId, billingConfigKey }
      );
    },
    [signedInUser, t]
  );

  const refreshStatus = useCallback(async () => {
    const { id: userId } = signedInUser();
    await runBillingOperation(
      'refreshStatus',
      t('errors.refresh_failed'),
      () => call<Record<string, never>, void>('refreshSubscriptionStatus', {}),
      { userId }
    );
  }, [signedInUser, t]);

  const openCustomerPortal = useCallback(
    async (returnUrl?: string) => {
      const { id: userId } = signedInUser();

      showRedirectOverlay('stripe-portal');
      try {
        await runBillingOperation(
          'openCustomerPortal',
          t('errors.portal_failed'),
          async () => {
            const { url } = await call<{ returnUrl?: string }, { url: string }>(
              'createCustomerPortal',
              {
                returnUrl: returnUrl || window.location.href,
              }
            );
            await redirectToExternalUrl(url);
          },
          { userId }
        );
      } catch (failure) {
        hideRedirectOverlay();
        throw failure;
      }
    },
    [signedInUser, t, showRedirectOverlay, hideRedirectOverlay]
  );

  if (!isClient() || !canProceed) {
    return DEGRADED_BILLING_API[key];
  }

  const api: BillingAPI = {
    status: authReady ? FEATURE_STATUS.READY : FEATURE_STATUS.INITIALIZING,
    isAvailable: authReady,
    loading,
    error,
    checkout,
    cancelSubscription,
    changePlan,
    refreshStatus,
    openCustomerPortal,
    clearError,
  };
  return api[key];
}
