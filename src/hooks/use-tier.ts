import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { useRef } from "react";
import { parseTier, isOwnerEmail } from "@/lib/plans";
export { hasBasic } from "@/lib/plans";
export type { Tier } from "@/lib/plans";
import type { Tier } from "@/lib/plans";
import { useAppMintIAP } from "@/hooks/use-appmint-iap";


export function useTier() {
  const { owned: googlePlayOwned } = useAppMintIAP();
  const [user, setUser] = useState<User | null>(null);
  const [tier, setTier] = useState<Tier>("free");
  const generation = useRef(0);
  const refresh = async () => {
    const id = ++generation.current;
    setTier("free");
    let data:any; try { ({ data } = await supabase.auth.getUser()); } catch { data={user:null}; }
    if (!data?.user) { try { const lu=JSON.parse(localStorage.getItem("imanfitness-local-user")||"null"); if (lu?.email) data={user:lu}; } catch {} }
    if (id !== generation.current) return;
    setUser(data.user);
    if (!data.user) return setTier("free");
    if (isOwnerEmail(data.user.email)) return setTier("nitro"); // Owner: free Plus/Premium + Community, all tiers
    const { data: t, error } = await supabase.rpc("get_my_tier");
    if (id === generation.current) setTier(error ? "free" : parseTier(t));
  };
  useEffect(() => {
    void refresh();
    const { data } = supabase.auth.onAuthStateChange((e) => {
      if (e === "SIGNED_IN" || e === "SIGNED_OUT" || e === "USER_UPDATED") queueMicrotask(() => void refresh());
    });
    return () => { generation.current++; data.subscription.unsubscribe(); };
  }, []);
  // Native ownership gates on-device tools only. Server endpoints still require
  // the authenticated tier RPC; never send client ownership as proof to them.
  return { user, tier: googlePlayOwned || isOwnerEmail(user?.email) ? "nitro" as const : tier, isOwner: isOwnerEmail(user?.email), refresh };
}
