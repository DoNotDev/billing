/**
 * @fileoverview Billing package
 * @description Stripe billing and subscription package for DoNotDev framework. Provides Stripe integration, subscription management, and billing components.
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */

export { useStripeBilling, type BillingAuthState } from './useStripeBilling';
export { useBillingAuth } from './useBillingAuth';

export {
  ProductCard,
  SecurityNotice,
  StripeCheckoutButton,
  SubscriptionManager,
} from './components';

export type {
  ProductCardProps,
  SecurityNoticeProps,
  StripeCheckoutButtonProps,
  SubscriptionManagerProps,
} from './components';
