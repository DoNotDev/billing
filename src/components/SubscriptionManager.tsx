'use client';

/**
 * @fileoverview Subscription Manager Component
 * @description Complete subscription management UI for user profile
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */

import { AlertCircle, CreditCard, AlertTriangle } from 'lucide-react';
import { useEffect, useState, lazy, Suspense } from 'react';
import type { ComponentType, CSSProperties, MouseEvent } from 'react';

import type { FeatureGuardProps } from '@donotdev/auth';
import {
  Card,
  Button,
  BUTTON_VARIANT,
  Badge,
  BADGE_VARIANT,
  Stack,
} from '@donotdev/components';
import {
  SUBSCRIPTION_STATUS,
  formatCurrency,
  formatDate,
  useTranslation,
} from '@donotdev/core';

import { useBillingAuth } from '../useBillingAuth';
import { useStripeBilling } from '../useStripeBilling';

/** Numeric date (the `toLocaleDateString()` layout), in the app's zone (`formatDate`). */
const NUMERIC_DATE = {
  year: 'numeric',
  month: 'numeric',
  day: 'numeric',
} as const;

const MUTED_STYLE: CSSProperties = { color: 'var(--muted-foreground)' };

const HEADING_STYLE: CSSProperties = {
  fontSize: 'var(--font-size-sm)',
  fontWeight: 500,
  marginBottom: 'var(--gap-md)',
};

const PANEL_STYLE: CSSProperties = {
  padding: 'var(--gap-md)',
  border: '1px solid var(--border)',
  borderRadius: 'var(--radius-surface)',
};

const TIER_STYLE: CSSProperties = { fontWeight: 600 };

const DETAIL_STYLE: CSSProperties = {
  fontSize: 'var(--font-size-sm)',
  color: 'var(--muted-foreground)',
};

const WARNING_STYLE: CSSProperties = { color: 'var(--warning)' };

const WARNING_ICON_STYLE: CSSProperties = { marginInlineEnd: 'var(--gap-md)' };

const SMALL_STYLE: CSSProperties = { fontSize: 'var(--font-size-sm)' };

const CONFIRM_STYLE: CSSProperties = {
  padding: 'var(--gap-md)',
  border: '1px solid var(--warning)',
  borderRadius: 'var(--radius-surface)',
  backgroundColor: 'var(--muted)',
};

const CONFIRM_TEXT_STYLE: CSSProperties = {
  fontSize: 'var(--font-size-sm)',
  marginBottom: 'var(--gap-md)',
};

const PLAN_STYLE: CSSProperties = {
  padding: 'var(--gap-md)',
  border: '1px solid var(--border)',
  borderRadius: 'var(--radius-interactive)',
  textAlign: 'start',
  backgroundColor: 'transparent',
  cursor: 'pointer',
};

const PLAN_NAME_STYLE: CSSProperties = { fontWeight: 500 };

const ERROR_STYLE: CSSProperties = {
  padding: 'var(--gap-md)',
  backgroundColor: 'var(--muted)',
  border: '1px solid var(--destructive)',
  borderRadius: 'var(--radius-surface)',
};

const ERROR_TEXT_STYLE: CSSProperties = {
  fontSize: 'var(--font-size-sm)',
  color: 'var(--destructive-foreground)',
};

const highlight = (event: MouseEvent<HTMLButtonElement>) => {
  event.currentTarget.style.backgroundColor = 'var(--accent)';
};

const unhighlight = (event: MouseEvent<HTMLButtonElement>) => {
  event.currentTarget.style.backgroundColor = 'transparent';
};

type GuardComponent = ComponentType<FeatureGuardProps>;
const NullComponent: GuardComponent = () => null;

const FeatureGuard = lazy<GuardComponent>(async () => {
  try {
    const module = await import('@donotdev/auth');
    return { default: module.FeatureGuard };
  } catch {
    return { default: NullComponent };
  }
});

interface FallbackComponentProps {
  className?: string;
  isSignedIn: boolean;
  signInRequiredText: string;
  noSubscriptionText: string;
}

function SubscriptionFallback({
  className,
  isSignedIn,
  signInRequiredText,
  noSubscriptionText,
}: FallbackComponentProps) {
  return (
    <Card className={className}>
      <p style={MUTED_STYLE}>
        {!isSignedIn ? signInRequiredText : noSubscriptionText}
      </p>
    </Card>
  );
}

/** Props for the SubscriptionManager component. */
export interface SubscriptionManagerProps {
  /** Available plans for upgrade/downgrade */
  availablePlans?: Array<{
    id: string;
    name: string;
    price: number;
    currency: string;
    priceId: string;
    billingConfigKey: string;
  }>;
  /** Show plan change UI */
  allowPlanChange?: boolean;
  /** Custom className */
  className?: string;
  /** Callback when subscription is cancelled successfully */
  onCancelSuccess?: (endsAt: string) => void;
  /** Callback when plan is changed successfully */
  onPlanChangeSuccess?: () => void;
}

/**
 * Subscription manager component for user profile
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */
export function SubscriptionManager({
  availablePlans = [],
  allowPlanChange = false,
  className = '',
  onCancelSuccess,
  onPlanChangeSuccess,
}: SubscriptionManagerProps) {
  const { t, language } = useTranslation('billing');
  const authState = useBillingAuth();
  const user = authState.user;
  const cancelSubscription = useStripeBilling('cancelSubscription', authState);
  const changePlan = useStripeBilling('changePlan', authState);
  const openCustomerPortal = useStripeBilling('openCustomerPortal', authState);
  const status = useStripeBilling('status', authState);
  const loading = status === 'initializing';
  const error = useStripeBilling('error', authState);
  const clearError = useStripeBilling('clearError', authState);
  const [showCancelConfirm, setShowCancelConfirm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const subscription = user?.customClaims?.subscription;

  useEffect(() => {
    clearError();
  }, [clearError]);

  /** Runs an operation; its error is in `error` (`useStripeBilling`), shown below. */
  const submit = async (operation: () => Promise<void>) => {
    setIsSubmitting(true);
    await operation().catch(() => undefined);
    setIsSubmitting(false);
  };

  const handleCancel = () =>
    submit(async () => {
      const result = await cancelSubscription();
      setShowCancelConfirm(false);
      onCancelSuccess?.(formatDate(result.endsAt, language, NUMERIC_DATE));
    });

  const handleChangePlan = (priceId: string, configKey: string) =>
    submit(async () => {
      await changePlan(priceId, configKey);
      onPlanChangeSuccess?.();
    });

  const getStatusBadge = (statusValue: string) => {
    switch (statusValue) {
      case SUBSCRIPTION_STATUS.ACTIVE:
        return (
          <Badge>{t('components.subscriptionManager.status.active')}</Badge>
        );
      case SUBSCRIPTION_STATUS.CANCELED:
        return (
          <Badge variant={BADGE_VARIANT.DESTRUCTIVE}>
            {t('components.subscriptionManager.status.cancelled')}
          </Badge>
        );
      case SUBSCRIPTION_STATUS.PAST_DUE:
        return (
          <Badge variant={BADGE_VARIANT.DESTRUCTIVE}>
            {t('components.subscriptionManager.status.pastDue')}
          </Badge>
        );
      case SUBSCRIPTION_STATUS.TRIALING:
        return (
          <Badge variant={BADGE_VARIANT.SECONDARY}>
            {t('components.subscriptionManager.status.trialing')}
          </Badge>
        );
      default:
        return <Badge variant={BADGE_VARIANT.OUTLINE}>{statusValue}</Badge>;
    }
  };

  const signInRequiredText = t('components.subscriptionManager.signInRequired');
  const noSubscriptionText = t('components.subscriptionManager.noSubscription');
  const isSignedIn = !!user;

  const fallbackProps = {
    className,
    isSignedIn,
    signInRequiredText,
    noSubscriptionText,
  };

  return (
    <Suspense
      fallback={
        <Card
          className={className}
          title={t('components.subscriptionManager.title')}
        />
      }
    >
      <FeatureGuard
        subscription
        // eslint-disable-next-line react/no-unstable-nested-components -- why: FeatureGuard takes a component with its own props, and this one holds no state, so a remount loses nothing
        fallback={() => <SubscriptionFallback {...fallbackProps} />}
      >
        <Card
          className={className}
          title={t('components.subscriptionManager.title')}
        >
          <Stack>
            <div>
              <h3 style={HEADING_STYLE}>
                {t('components.subscriptionManager.currentPlan')}
              </h3>
              <Stack
                direction="row"
                align="center"
                justify="between"
                style={PANEL_STYLE}
              >
                <div>
                  <p style={TIER_STYLE}>{subscription?.tier}</p>
                  <div style={DETAIL_STYLE}>
                    {subscription?.status &&
                      getStatusBadge(subscription.status)}
                  </div>
                </div>
                {subscription?.cancelAtPeriodEnd && (
                  <Stack direction="row" align="center" style={WARNING_STYLE}>
                    <AlertTriangle
                      className="dndev-size-md"
                      style={WARNING_ICON_STYLE}
                    />
                    <span style={SMALL_STYLE}>
                      {t('components.subscriptionManager.ends')}{' '}
                      {subscription?.subscriptionEnd
                        ? formatDate(
                            subscription.subscriptionEnd,
                            language,
                            NUMERIC_DATE
                          )
                        : ''}
                    </span>
                  </Stack>
                )}
              </Stack>
            </div>

            <Stack gap="large">
              <Button
                variant={BUTTON_VARIANT.OUTLINE}
                className="dndev-w-full"
                onClick={() => submit(() => openCustomerPortal())}
                disabled={loading || isSubmitting}
                icon={CreditCard}
              >
                {t('components.subscriptionManager.managePaymentMethod')}
              </Button>

              {!subscription?.cancelAtPeriodEnd && (
                <Button
                  variant={BUTTON_VARIANT.DESTRUCTIVE}
                  className="dndev-w-full"
                  onClick={() => setShowCancelConfirm(true)}
                  disabled={loading || isSubmitting}
                  icon={AlertCircle}
                >
                  {t('components.subscriptionManager.cancelSubscription')}
                </Button>
              )}
            </Stack>

            {showCancelConfirm && (
              <div
                className="dndev-surface"
                data-variant="default"
                style={CONFIRM_STYLE}
              >
                <p style={CONFIRM_TEXT_STYLE}>
                  {t('components.subscriptionManager.cancelConfirm', {
                    date: subscription?.subscriptionEnd
                      ? formatDate(
                          subscription.subscriptionEnd,
                          language,
                          NUMERIC_DATE
                        )
                      : '',
                  })}
                </p>
                <Stack direction="row" gap="tight">
                  <Button
                    variant={BUTTON_VARIANT.DESTRUCTIVE}
                    onClick={handleCancel}
                    disabled={loading || isSubmitting}
                  >
                    {t('components.subscriptionManager.yesCancel')}
                  </Button>
                  <Button
                    variant={BUTTON_VARIANT.OUTLINE}
                    onClick={() => setShowCancelConfirm(false)}
                  >
                    {t('components.subscriptionManager.noKeep')}
                  </Button>
                </Stack>
              </div>
            )}

            {allowPlanChange && availablePlans.length > 0 && (
              <div>
                <h3 style={HEADING_STYLE}>
                  {t('components.subscriptionManager.changePlan')}
                </h3>
                <Stack gap="tight">
                  {availablePlans.map((plan) => (
                    <button
                      key={plan.id}
                      className="dndev-w-full"
                      style={PLAN_STYLE}
                      onMouseEnter={highlight}
                      onMouseLeave={unhighlight}
                      onClick={() =>
                        handleChangePlan(plan.priceId, plan.billingConfigKey)
                      }
                      disabled={
                        loading ||
                        isSubmitting ||
                        subscription?.tier === plan.id
                      }
                    >
                      <Stack direction="row" justify="between" align="center">
                        <div>
                          <p style={PLAN_NAME_STYLE}>{plan.name}</p>
                          <p style={DETAIL_STYLE}>
                            {formatCurrency(
                              plan.price,
                              plan.currency,
                              {},
                              language
                            )}
                            {t('components.productCard.perMonth')}
                          </p>
                        </div>
                        {subscription?.tier === plan.id && (
                          <Badge variant={BADGE_VARIANT.SECONDARY}>
                            {t('components.subscriptionManager.current')}
                          </Badge>
                        )}
                      </Stack>
                    </button>
                  ))}
                </Stack>
              </div>
            )}

            {error && (
              <div
                className="dndev-surface"
                data-variant="destructive"
                style={ERROR_STYLE}
              >
                <p style={ERROR_TEXT_STYLE}>{error}</p>
              </div>
            )}
          </Stack>
        </Card>
      </FeatureGuard>
    </Suspense>
  );
}
