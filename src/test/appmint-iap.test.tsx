import { act, cleanup, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { useAppMintIAP } from "@/hooks/use-appmint-iap";
import { GOOGLE_PLAY_PREMIUM_PRODUCT, GOOGLE_PLAY_SUBSCRIPTIONS_URL, getAppMintIAP, ownsGooglePlayPremium, purchasePremiumOrStripe, type AppMintIAPBridge } from "@/lib/appmint-iap";

function mockBridge(initialOwned = false) {
  let owned = initialOwned;
  const listeners = new Set<(state: unknown) => void>();
  const bridge: AppMintIAPBridge = {
    available: true,
    buy: vi.fn(),
    isOwned: vi.fn((id: string) => id === "premium_monthly" && owned),
    onChange: vi.fn((listener) => {
      listeners.add(listener);
      listener({});
      return () => { listeners.delete(listener); };
    }),
  };
  return {
    bridge,
    notify: (next: boolean, payload: unknown = {}) => {
      owned = next;
      listeners.forEach((listener) => listener(payload));
    },
    listeners,
  };
}

afterEach(() => {
  cleanup();
  delete window.AppMintIAP;
  vi.useRealTimers();
});

describe("AppMint monthly premium", () => {
  it("manages premium_monthly for the supplied Android package", () => {
    const url = new URL(GOOGLE_PLAY_SUBSCRIPTIONS_URL);
    expect(url.searchParams.get("sku")).toBe("premium_monthly");
    expect(url.searchParams.get("package")).toBe("com.alislammd.imanfitnesss");
  });
  it("uses Stripe unchanged when the bridge is undefined", async () => {
    const stripe = vi.fn(async () => {});
    expect(getAppMintIAP()).toBeUndefined();
    await purchasePremiumOrStripe(stripe);
    expect(stripe).toHaveBeenCalledOnce();
    expect(ownsGooglePlayPremium(undefined)).toBe(false);
  });

  it("uses Stripe when AppMint is not available", async () => {
    const { bridge } = mockBridge();
    bridge.available = false;
    window.AppMintIAP = bridge;
    const stripe = vi.fn(async () => {});
    await purchasePremiumOrStripe(stripe);
    expect(stripe).toHaveBeenCalledOnce();
    expect(bridge.buy).not.toHaveBeenCalled();
  });

  it("buys premium_monthly in Android without calling Stripe or granting ownership", async () => {
    const { bridge } = mockBridge();
    window.AppMintIAP = bridge;
    const stripe = vi.fn(async () => {});
    await purchasePremiumOrStripe(stripe);
    expect(bridge.buy).toHaveBeenCalledWith("premium_monthly");
    expect(stripe).not.toHaveBeenCalled();
    expect(ownsGooglePlayPremium(bridge)).toBe(false);
  });

  it("restores confirmed ownership on each page mount without localStorage", () => {
    const { bridge } = mockBridge(true);
    window.AppMintIAP = bridge;
    const first = renderHook(useAppMintIAP);
    expect(first.result.current.owned).toBe(true);
    first.unmount();
    const second = renderHook(useAppMintIAP);
    expect(second.result.current.owned).toBe(true);
    expect(bridge.isOwned).toHaveBeenCalledWith("premium_monthly");
  });

  it("stays locked for pending payments and callback payloads until isOwned confirms", () => {
    const mock = mockBridge();
    window.AppMintIAP = mock.bridge;
    const { result } = renderHook(useAppMintIAP);
    act(() => { mock.bridge.buy(GOOGLE_PLAY_PREMIUM_PRODUCT); mock.notify(false, { owned: true }); });
    expect(result.current.owned).toBe(false);
    act(() => mock.notify(true));
    expect(result.current.owned).toBe(true);
  });

  it("revokes expired or refunded native ownership", () => {
    const mock = mockBridge(true);
    window.AppMintIAP = mock.bridge;
    const { result } = renderHook(useAppMintIAP);
    expect(result.current.owned).toBe(true);
    act(() => mock.notify(false));
    expect(result.current.owned).toBe(false);
  });

  it("detects late bridge injection and checks again on resume", () => {
    vi.useFakeTimers();
    const { result } = renderHook(useAppMintIAP);
    expect(result.current.available).toBe(false);
    const mock = mockBridge(true);
    window.AppMintIAP = mock.bridge;
    act(() => vi.advanceTimersByTime(1000));
    expect(result.current.owned).toBe(true);
    act(() => { delete window.AppMintIAP; window.dispatchEvent(new Event("pageshow")); });
    expect(result.current.owned).toBe(false);
  });

  it("fails closed when ownership checks throw and cleans up callbacks", () => {
    const mock = mockBridge(true);
    mock.bridge.isOwned = () => { throw new Error("Native billing not ready"); };
    window.AppMintIAP = mock.bridge;
    const { result, unmount } = renderHook(useAppMintIAP);
    expect(result.current.owned).toBe(false);
    unmount();
    expect(mock.listeners.size).toBe(0);
  });
});