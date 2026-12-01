import { useEffect, useState } from "react";
import { getAppMintIAP, ownsGooglePlayPremium, type AppMintIAPBridge } from "@/lib/appmint-iap";

export function useAppMintIAP() {
  const [available, setAvailable] = useState(false);
  const [owned, setOwned] = useState(false);

  useEffect(() => {
    let attached: AppMintIAPBridge | undefined;
    let unsubscribe: (() => void) | undefined;
    const read = () => {
      const bridge = getAppMintIAP();
      setAvailable(Boolean(bridge));
      setOwned(ownsGooglePlayPremium(bridge));
    };
    const connect = () => {
      const bridge = getAppMintIAP();
      if (bridge !== attached) {
        unsubscribe?.();
        unsubscribe = undefined;
        attached = bridge;
        if (bridge) {
          try { unsubscribe = bridge.onChange(read); } catch { /* Fail closed and retry on native events. */ }
        }
      }
      read();
    };
    const resume = () => { if (!document.hidden) connect(); };
    connect();
    // Older Android WebViews can inject the bridge after React mounts.
    const poll = window.setInterval(connect, 1000);
    window.addEventListener("appmint:purchase", connect);
    window.addEventListener("appmint:owned-changed", connect);
    window.addEventListener("pageshow", connect);
    window.addEventListener("focus", connect);
    document.addEventListener("visibilitychange", resume);
    return () => {
      window.clearInterval(poll);
      unsubscribe?.();
      window.removeEventListener("appmint:purchase", connect);
      window.removeEventListener("appmint:owned-changed", connect);
      window.removeEventListener("pageshow", connect);
      window.removeEventListener("focus", connect);
      document.removeEventListener("visibilitychange", resume);
    };
  }, []);

  return { available, owned };
}