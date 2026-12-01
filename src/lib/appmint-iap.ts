export const GOOGLE_PLAY_PREMIUM_PRODUCT = "premium_monthly";
export const GOOGLE_PLAY_SUBSCRIPTIONS_URL = "https://play.google.com/store/account/subscriptions?sku=premium_monthly&package=com.alislammd.imanfitnesss";

export interface AppMintIAPBridge {
  available: boolean;
  buy: (productId: string) => void;
  isOwned: (productId: string) => boolean;
  onChange: (listener: (state: unknown) => void) => () => void;
}

// Call only from effects or event handlers; never persist native ownership.
export function getAppMintIAP(): AppMintIAPBridge | undefined {
  if (typeof window === "undefined") return undefined;
  return window.AppMintIAP && window.AppMintIAP.available ? window.AppMintIAP : undefined;
}

export function ownsGooglePlayPremium(bridge: AppMintIAPBridge | undefined): boolean {
  try {
    return bridge?.available === true && bridge.isOwned(GOOGLE_PLAY_PREMIUM_PRODUCT) === true;
  } catch {
    return false;
  }
}

export function purchasePremiumOrStripe(stripeCheckout: () => Promise<void>): Promise<void> {
  const bridge = getAppMintIAP();
  if (!bridge) return stripeCheckout();
  // buy returns void, not confirmation. Only isOwned can grant local access.
  bridge.buy(GOOGLE_PLAY_PREMIUM_PRODUCT);
  return Promise.resolve();
}