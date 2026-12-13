import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";

export type MasjidBadgeInfo = { name: string; role: "Owner" | "Employee" };

/** Badge shown right next to the user once they create/own or work at a masjid. */
export function MasjidBadge({ userId, compact = false }: { userId?: string | null; compact?: boolean }) {
  const [badges, setBadges] = useState<MasjidBadgeInfo[]>([]);
  useEffect(() => {
    if (!userId) { setBadges([]); return; }
    let cancelled = false;
    void (async () => {
      const found: MasjidBadgeInfo[] = [];
      const { data: owned } = await supabase.from("masjids").select("name").eq("submitted_by", userId);
      for (const m of owned ?? []) found.push({ name: m.name, role: "Owner" });
      const { data: jobs } = await supabase
        .from("masjid_employees")
        .select("masjids(name)")
        .eq("user_id", userId);
      for (const j of (jobs ?? []) as unknown as { masjids: { name: string } | null }[]) {
        if (j.masjids?.name && !found.some((b) => b.name === j.masjids!.name)) {
          found.push({ name: j.masjids.name, role: "Employee" });
        }
      }
      if (!cancelled) setBadges(found);
    })();
    return () => { cancelled = true; };
  }, [userId]);
  if (!badges.length) return null;
  // People can own / work at more than one masjid: show several badges,
  // then "+N more" so headers stay tidy.
  const shown = badges.slice(0, compact ? 2 : 4);
  const extra = badges.length - shown.length;
  return (
    <span className="inline-flex flex-wrap items-center justify-center gap-1.5">
      {shown.map((b) => (
        <span key={`${b.name}-${b.role}`}
          className="inline-flex items-center gap-1 rounded-full bg-primary px-2.5 py-1 text-[11px] font-bold text-primary-foreground shadow-sm">
          🕌 {b.name} · {b.role}
        </span>
      ))}
      {extra > 0 && (
        <span className="inline-flex items-center rounded-full border border-primary/50 px-2.5 py-1 text-[11px] font-bold text-primary">
          +{extra} more masjid{extra === 1 ? "" : "s"}
        </span>
      )}
    </span>
  );
}
