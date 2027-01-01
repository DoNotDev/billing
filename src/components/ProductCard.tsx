/**
 * @fileoverview ProductCard Component
 * @description Reusable product card component for displaying products with purchase/subscription buttons
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */

import { Crown, Check } from 'lucide-react';
import type { CSSProperties } from 'react';

import { Card, Badge, BADGE_VARIANT, Stack } from '@donotdev/components';
import {
  useTranslation,
  maybeTranslate,
  translateArray,
  type CheckoutMode,
} from '@donotdev/core';

import { PurchaseButton } from './PurchaseButton';
import { SubscriptionButton } from './SubscriptionButton';

const CARD_STYLE: CSSProperties = { position: 'relative' };

const POPULAR_CARD_STYLE: CSSProperties = {
  position: 'relative',
  boxShadow: 'var(--shadow-xl)',
  transform: 'scale(1.05)',
};

const TITLE_STYLE: CSSProperties = { textAlign: 'center' };

const CROWN_ROW_STYLE: CSSProperties = { marginBottom: 'var(--gap-md)' };

const CROWN_STYLE: CSSProperties = { color: 'var(--warning)' };

const NAME_STYLE: CSSProperties = { fontSize: 'var(--font-size-2xl)' };

const PRICE_STYLE: CSSProperties = {
  fontSize: 'var(--font-size-3xl)',
  fontWeight: 700,
  color: 'var(--primary)',
};

const PRICE_NOTE_STYLE: CSSProperties = {
  fontSize: 'var(--font-size-lg)',
  fontWeight: 400,
  color: 'var(--muted-foreground)',
};

const FEATURES_STYLE: CSSProperties = { marginBottom: 'var(--gap-lg)' };

const CHECK_STYLE: CSSProperties = {
  color: 'var(--success)',
  marginInlineEnd: 'var(--gap-md)',
  marginTop: '0.125rem',
  flexShrink: 0,
};

const FEATURE_STYLE: CSSProperties = { fontSize: 'var(--font-size-sm)' };

const POPULAR_BADGE_STYLE: CSSProperties = {
  position: 'absolute',
  top: '-0.75rem',
  left: '50%',
  transform: 'translateX(-50%)',
};

const POPULAR_CROWN_STYLE: CSSProperties = {
  width: '0.75rem',
  height: '0.75rem',
  marginInlineEnd: '0.25rem',
};

/** Props for the ProductCard component. */
export interface ProductCardProps {
  namespace?: string;
  configKey: string;
  id: string;
  name: string;
  price: string;
  currency: string;
  description: string;
  features: string[];
  popular?: boolean;
  limitedTime?: boolean;
  /** Selects the button: PurchaseButton (payment) or SubscriptionButton (subscription). */
  mode: CheckoutMode;
  /** Stripe price ID (fixed pricing). Omitted: the server uses the back config priceId of `configKey`. */
  priceId?: string;
  allowPromotionCodes?: boolean;
  metadata?: Record<string, string>;
  successUrl?: string;
  cancelUrl?: string;
  className?: string;
}

/**
 * ProductCard - Displays a product with features and purchase/subscription button
 *
 * This is a high-level component designed for building pricing tables and product showcases.
 * It internally composes `PurchaseButton` and `SubscriptionButton` to handle the checkout process.
 * Use `ProductCard` for standard pricing layouts instead of manually using the low-level buttons.
 *
 * Uses framework components with smart defaults for styling and translation.
 *
 * @version 0.1.0
 * @since 0.0.1
 * @author AMBROISE PARK Consulting
 */
export function ProductCard({
  namespace = 'billing',
  configKey,
  name,
  price,
  currency,
  description,
  features,
  popular = false,
  limitedTime = false,
  mode,
  priceId,
  allowPromotionCodes = true,
  metadata,
  successUrl = '/billing/success',
  cancelUrl = '/purchase',
  className = '',
}: ProductCardProps) {
  const { t } = useTranslation([namespace, 'billing']);
  const intervalText =
    mode === 'subscription' ? t('billing:components.productCard.perMonth') : '';

  const translatedName = maybeTranslate(t, name);
  const translatedDescription = maybeTranslate(t, description);

  const translatedFeatures = Array.isArray(features)
    ? features.map((f) => maybeTranslate(t, f))
    : features
      ? translateArray(t, features, 10)
      : [];

  return (
    <Card
      className={className}
      style={popular ? POPULAR_CARD_STYLE : CARD_STYLE}
      title={
        <div style={TITLE_STYLE}>
          <Stack align="center" style={CROWN_ROW_STYLE}>
            <Crown className="dndev-size-touch" style={CROWN_STYLE} />
          </Stack>
          <Stack
            direction="row"
            align="center"
            justify="center"
            gap="tight"
            style={NAME_STYLE}
          >
            {translatedName}
            {limitedTime && (
              <Badge as="span" variant={BADGE_VARIANT.DESTRUCTIVE}>
                {t('billing:components.productCard.limitedTime')}
              </Badge>
            )}
          </Stack>
          <div style={PRICE_STYLE}>
            {price}
            {price !== 'Free' && (
              <span style={PRICE_NOTE_STYLE}>
                {intervalText} {t('billing:components.productCard.exclVat')}
              </span>
            )}
          </div>
        </div>
      }
      subtitle={translatedDescription}
    >
      <Stack as="ul" gap="tight" style={FEATURES_STYLE}>
        {translatedFeatures.map((feature, index) => (
          <Stack as="li" key={index} direction="row" align="start">
            <Check className="dndev-size-md" style={CHECK_STYLE} />
            <span style={FEATURE_STYLE}>{feature}</span>
          </Stack>
        ))}
      </Stack>

      {mode === 'payment' ? (
        <PurchaseButton
          configKey={configKey}
          config={{
            type: 'StripePayment',
            name,
            price,
            currency,
            priceId,
            tier: 'premium',
            duration: 'lifetime',
            metadata,
            allowPromotionCodes,
          }}
          allowPromotionCodes={allowPromotionCodes}
          successUrl={successUrl}
          cancelUrl={cancelUrl}
          variant={popular ? 'primary' : 'outline'}
          className="dndev-w-full"
          icon={Crown}
        >
          {t('billing:components.productCard.purchaseNow')}
        </PurchaseButton>
      ) : (
        <SubscriptionButton
          configKey={configKey}
          config={{
            type: 'StripeSubscription',
            name,
            price,
            currency,
            priceId: priceId!,
            tier: 'pro',
            duration: '1year',
            metadata,
            allowPromotionCodes,
          }}
          allowPromotionCodes={allowPromotionCodes}
          successUrl={successUrl}
          cancelUrl={cancelUrl}
          variant={popular ? 'primary' : 'outline'}
          className="dndev-w-full"
          icon={Crown}
        >
          {t('billing:components.productCard.subscribeNow')}
        </SubscriptionButton>
      )}
      {popular && (
        <div style={POPULAR_BADGE_STYLE}>
          <Badge variant={BADGE_VARIANT.DEFAULT}>
            <Crown style={POPULAR_CROWN_STYLE} />
            {t('billing:components.productCard.mostPopular')}
          </Badge>
        </div>
      )}
    </Card>
  );
}
