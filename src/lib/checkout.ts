/**
 * Checkout links
 *
 * These redirect to the payment provider (see api/src/routes/buy.ts), so the
 * provider can change without publishing a new version of the extension.
 */

export const CHECKOUT_URL_MONTHLY = 'https://api.a11ylens.com/buy/monthly';
export const CHECKOUT_URL_ANNUAL = 'https://api.a11ylens.com/buy/annual';
