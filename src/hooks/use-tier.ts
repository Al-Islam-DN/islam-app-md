import { useEffect, useState } from "react";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";

export type Tier = "free" | "basic" | "nitro";
export const hasBasic = (t: Tier) => t === "basic" || t === "nitro";

export function useTier() {
  const [user, setUser] = useState<User | null>(null);
  const [tier, setTier] = useState<Tier>("free");
  const refresh = async () => {
    const { data } = await supabase.auth.getUser();
    setUser(data.user);
    if (!data.user) return setTier("free");
    const { data: t } = await supabase.rpc("get_my_tier");
    setTier((t as Tier) ?? "free");
  };
  useEffect(() => {
    void refresh();
    const { data } = supabase.auth.onAuthStateChange((e) => {
      if (e === "SIGNED_IN" || e === "SIGNED_OUT" || e === "USER_UPDATED") void refresh();
    });
    return () => data.subscription.unsubscribe();
  }, []);
  return { user, tier, refresh };
}
