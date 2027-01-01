# @donotdev/billing

## 0.5.3

### Patch Changes

- **`useStripeBilling('loading')` and `useStripeBilling('error')` follow every billing operation.** Each call of the hook kept its own state, so a button could not read the `loading` of the checkout it started, and `SubscriptionManager` never showed why a cancellation or a plan change failed. Every failed checkout is reported, not only the first. Migration: none; an error stays until the next operation or `clearError()`.

- **`StripeCheckoutButton`:** the fullscreen overlay closes when the redirect is refused, and `onError` is called when billing is unavailable (nothing happened). Migration: none.

- **`ProductCard`:** `allowPromotionCodes={false}` is respected for subscriptions. « /month » is translated (`billing:components.productCard.perMonth`), and `SubscriptionManager` writes plan prices in the plan's currency and the user's language (every currency but EUR showed « $ »). Migration: none.

## 0.5.0

### Patch Changes

- `useBillingAuth` reads `@donotdev/auth` by name (`useAuth`), not as a namespace: the namespace kept the whole auth package in every first load.

## 0.2.0 – 0.4.2

Shipped across 0.2.0 to 0.4.2; not split by release at the time.

### Patch Changes

- `SubscriptionManager`: the current-plan, cancel-confirmation and error panels use `--radius-surface` and the plan buttons `--radius-interactive`; they used the undefined `--radius-lg` and drew square.

## 0.1.45

### Patch Changes

- New StripeOrder checkout: `StripeCheckoutButton` takes `lineItems` (`[{ productId, quantity }]`, priced on the server) and `useStripeBilling('checkout')` takes `billingConfigKey` + `lineItems`. Additive: omitted, the server checks out the single product of `configKey`.
- 0.1.x checkout is unchanged: `StripeCheckoutButton` still sends `priceId`, `unitAmount` + `productName`, `currency` and `mode`, and still puts `billingConfigKey` in `metadata` (also sent top-level). `PurchaseButton` / `SubscriptionButton` keep `config: StripePayment` / `StripeSubscription` and send `config.priceId`; `ProductCard` forwards `name`, `price`, `currency`, `priceId` and `allowPromotionCodes` as before.
- `StripeCheckoutButton` no longer requires `priceId` or dynamic pricing when a `configKey` (or `metadata.billingConfigKey`) is given: the server uses the back-config priceId. Without any of them, `onError` still fires before any request.
- `ProductCard` `allowPromotionCodes={false}` now reaches the checkout (0.1.x dropped it for payments).
- `checkout` sends `customerEmail` only when the user has an email (0.1.x sent an empty string, which failed server validation).

## 0.1.43

### Patch Changes

- a4c57d7: bugfixes and performance upgrades
- Updated dependencies [98d641c]
- Updated dependencies [a4c57d7]
- Updated dependencies [2b8210a]
  - @donotdev/core@0.1.43
  - @donotdev/components@0.1.44
  - @donotdev/auth@0.1.43
