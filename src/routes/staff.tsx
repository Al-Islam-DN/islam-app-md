import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { useServerFn } from "@tanstack/react-start";
import { updateMasjidWithPush } from "@/lib/push.functions";
import { MasjidEmployeeEditor, type StaffEvent } from "@/components/MasjidEmployeeEditor";

export const Route = createFileRoute("/staff")({
  head: () => ({ meta: [{ title: "Employee – ImanFitness" }, { name: "robots", content: "noindex" }, { name: "description", content: "Authorized ImanFitness employee masjid management." }, { property: "og:title", content: "ImanFitness Employee Area" }, { property: "og:description", content: "Secure masjid events, Iqamah times and submission review." }, { property: "og:type", content: "website" }, { name: "twitter:card", content: "summary" }] }),
  component: StaffPage,
});

type M = { id: string; name: string; area: string; event: string | null; status: string; created_at: string; iqamah: Record<string,string>; donation_methods?: { label: string; url: string }[] | null; masjid_events: StaffEvent[] };
type P = { id: string; email: string | null; display_name: string | null; phone: string | null; created_at: string };
type R = { id: string; masjid_id: string; user_id: string; status: string; created_at: string; masjids: { name: string; area: string } | null };

function StaffPage() {
  const updateMasjid = useServerFn(updateMasjidWithPush);
  const [globalStaff, setGlobalStaff] = useState(false);
  const [message, setMessage] = useState("");
  const [state, setState] = useState<"loading" | "out" | "denied" | "ok">("loading");
  const [tab, setTab] = useState<"masjids" | "users" | "web">("masjids");
  const [masjids, setMasjids] = useState<M[]>([]);
  const [users, setUsers] = useState<P[]>([]);
  const [requests, setRequests] = useState<R[]>([]);
  const [requestsMsg, setRequestsMsg] = useState("");
  const [reviewing, setReviewing] = useState<string | null>(null);
  const [myRequests, setMyRequests] = useState<R[]>([]);

  const load = async (isStaff = globalStaff) => {
    let query = supabase.from("masjids").select("id,name,area,event,status,created_at,iqamah,donation_methods,masjid_events(id,title,when_text,image_url)").order("created_at", { ascending: false });
    if (!isStaff) {
      const { data: assignments, error } = await supabase.from("masjid_employees").select("masjid_id");
      if (error) throw error;
      query = query.in("id", (assignments ?? []).map(a => a.masjid_id));
    }
    const m = await query;
    if (m.error) throw m.error;
    setMasjids((m.data ?? []).map(row => ({ ...row, iqamah: row.iqamah as Record<string,string> })));
    if (isStaff) {
      const u = await supabase.from("profiles").select("id,email,display_name,phone,created_at").order("created_at", { ascending: false });
      if (u.error) throw u.error;
      setUsers(u.data ?? []);
      const r = await supabase.from("masjid_employee_requests")
        .select("id,masjid_id,user_id,status,created_at,masjids(name,area)")
        .eq("status", "pending").order("created_at", { ascending: true });
      if (r.error) {
        setRequests([]);
        setRequestsMsg(r.error.code === "42P01" || r.error.code === "PGRST205"
          ? "Employee access requests are temporarily unavailable. Please try again later."
          : "Employee access requests could not load. Please refresh and try again.");
      } else {
        setRequests(r.data ?? []);
        setRequestsMsg("");
      }
    } else { setUsers([]); setRequests([]); setRequestsMsg(""); }
  };
  useEffect(() => {
    void (async () => {
      const { data } = await supabase.auth.getUser();
      if (!data.user) return setState("out");
      const { data: ok } = await supabase.rpc("has_role", { _user_id: data.user.id, _role: "staff" });
      if (!ok) {
        const { data: memberships } = await supabase.from("masjid_employees").select("id").eq("user_id", data.user.id).limit(1);
        if (!memberships?.length) {
          const { data: mine } = await supabase.from("masjid_employee_requests")
            .select("id,masjid_id,user_id,status,created_at,masjids(name,area)")
            .eq("user_id", data.user.id).order("created_at", { ascending: false });
          setMyRequests(mine ?? []);
          return setState("denied");
        }
      }
      setGlobalStaff(!!ok); await load(!!ok); setState("ok");
    })().catch(() => { setMessage("Employee details could not load. Please refresh and try again."); setState("denied"); });
  }, []);
  const setStatus = async (id: string, status: "approved" | "declined" | "pending") => {
    try { await updateMasjid({ data: { id, status } }); await load(); }
    catch { setMessage("Could not update this submission. Please try again."); }
  };
  const reviewRequest = async (r: R, approve: boolean) => {
    setReviewing(r.id);
    const { error } = await supabase.rpc("review_masjid_employee_request", { _id: r.id, _approve: approve });
    setReviewing(null);
    if (error) {
      setRequestsMsg(error.code === "42883" || error.code === "PGRST202" || error.code === "42P01" || error.code === "PGRST205"
        ? "Employee access requests are temporarily unavailable. Please try again later."
        : "Could not review this request — it may already have been reviewed. Refresh and try again.");
      return;
    }
    setRequests((prev) => prev.filter((x) => x.id !== r.id));
    setMessage(approve
      ? `Approved — that user is now an employee of ${r.masjids?.name ?? "the masjid"} and can manage it from this employee area.`
      : `Declined the employee request for ${r.masjids?.name ?? "the masjid"}.`);
    await load();
  };

  if (state === "loading") return <p className="p-6 text-center text-sm text-muted-foreground">Loading…</p>;
  if (state !== "ok") return (
    <div className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-3 p-6 text-center">
      <h1 className="font-display text-3xl text-primary">Employee area</h1>
      <p className="text-sm text-muted-foreground">{state === "out" ? "Sign in with your employee account." : "This account doesn't have employee access yet."}</p>
      {state === "denied" && myRequests.length > 0 && (
        <div className="flex flex-col gap-2 text-left">
          {myRequests.map((r) => (
            <div key={r.id} className="rounded-xl border bg-card p-3">
              <p className="text-sm font-semibold">{r.masjids?.name ?? "Masjid"}</p>
              <span className={`mt-1 inline-block rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${r.status === "approved" ? "bg-primary text-primary-foreground" : r.status === "declined" ? "border border-destructive/50 text-destructive" : "border border-primary/50 text-primary"}`}>
                {r.status === "pending" ? "⏳ Pending staff approval" : r.status}
              </span>
              <p className="mt-1 text-xs text-muted-foreground">Requested {new Date(r.created_at).toLocaleDateString()}{r.status === "declined" ? " — you can request again from the Masjid tab." : r.status === "pending" ? " — staff must verify you work there." : ""}</p>
            </div>
          ))}
        </div>
      )}
      {state === "denied" && myRequests.length === 0 && (
        <p className="text-xs text-muted-foreground">Work at a masjid? Open the Masjid tab in the app, find your masjid, and tap “Request employee access”. Staff verify and approve you here.</p>
      )}
      <Link to="/auth" className="rounded-xl bg-primary py-2.5 font-semibold text-primary-foreground">Employee sign in</Link>
      <Link to="/" className="text-xs text-muted-foreground">← Back to app</Link>
    </div>
  );
  const pending = masjids.filter((m) => m.status === "pending").length;
  return (
    <div className="mx-auto flex max-w-2xl flex-col gap-4 p-4">
      <header className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-2">
        <h1 className="truncate font-display text-2xl text-primary">ImanFitness Employee</h1>
        <div className="flex shrink-0 gap-2">
          <Button variant="outline" size="sm" onClick={() => void load().then(() => setMessage("Refreshed.")).catch(() => setMessage("Refresh failed. Try again."))}>Refresh</Button>
          <Button variant="outline" size="sm" onClick={() => void supabase.auth.signOut().then(() => setState("out"))}>Sign out</Button>
        </div>
      </header>
      <p className="text-xs text-muted-foreground">{globalStaff ? "👑 ImanFitness staff — you review masjids and employee requests." : "🕌 Masjid employee — you manage your assigned masjid's Iqamah times and events."}</p>
      {message && <p role="status" className="rounded-xl border border-primary/40 bg-card p-3 text-sm text-primary">{message}</p>}
      {globalStaff && (
        <section className="flex flex-col gap-3 rounded-2xl border bg-card p-4">
          <h2 className="font-display text-xl text-primary">Employee access requests{requests.length ? ` (${requests.length} pending)` : ""}</h2>
          {requestsMsg && <p role="status" className="text-sm text-muted-foreground">{requestsMsg}</p>}
          {!requestsMsg && requests.length === 0 && <p className="text-sm text-muted-foreground">No pending employee requests. When someone taps “Request employee access” on an approved masjid, verify they really work there, then approve them here.</p>}
          {requests.map((r) => {
            const who = users.find((u) => u.id === r.user_id);
            return (
              <article key={r.id} className="rounded-xl border bg-secondary/40 p-3">
                <p className="font-semibold">{who?.display_name || who?.email || "User"} <span className="font-normal text-muted-foreground">→ {r.masjids?.name ?? "Masjid"}{r.masjids?.area ? ` · ${r.masjids.area}` : ""}</span></p>
                <p className="truncate text-xs text-muted-foreground">
                  {who?.email ?? "no email on profile"}{who?.phone ? ` · ${who.phone}` : ""} · requested {new Date(r.created_at).toLocaleDateString()}
                </p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Button size="sm" disabled={reviewing === r.id} onClick={() => void reviewRequest(r, true)}>
                    {reviewing === r.id ? "Working…" : "Approve"}
                  </Button>
                  <Button size="sm" variant="outline" disabled={reviewing === r.id} onClick={() => void reviewRequest(r, false)}>Decline</Button>
                  {who?.email && <Button asChild size="sm" variant="outline"><a href={`mailto:${who.email}`}>Email to verify</a></Button>}
                  {who?.phone && <Button asChild size="sm" variant="outline"><a href={`tel:${who.phone}`}>Call to verify</a></Button>}
                </div>
              </article>
            );
          })}
        </section>
      )}
      {globalStaff && <div className="grid grid-cols-3 gap-2">
        {(["masjids", "users", "web"] as const).map((t) => (
          <Button key={t} variant={tab === t ? "default" : "outline"} onClick={() => setTab(t)}>
            {t === "masjids" ? `Masjids${pending ? ` (${pending})` : ""}` : t === "users" ? "Users" : "Website"}
          </Button>
        ))}
      </div>}
      {tab === "masjids" && (masjids.length === 0 ? <div className="rounded-2xl border bg-card p-6 text-center"><p className="font-display text-xl">No masjids yet</p><p className="mt-2 text-sm text-muted-foreground">{globalStaff ? "When someone adds a masjid in the app, it appears here for review." : "You are not assigned to a masjid yet. Request employee access from the Masjid tab."}</p></div> :
        masjids.map((m) => (
          <article key={m.id} className="rounded-2xl border bg-card p-4">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-2">
              <div className="min-w-0"><h2 className="truncate font-semibold">{m.name}</h2><p className="text-xs text-muted-foreground">{m.area} · {new Date(m.created_at).toLocaleDateString()}</p></div>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${m.status === "approved" ? "bg-primary text-primary-foreground" : m.status === "declined" ? "border border-destructive/50 text-destructive" : "border border-primary/50 text-primary"}`}>{m.status === "pending" ? "⏳ Pending review" : m.status}</span>
            </div>
            {m.event && <p className="mt-2 text-sm">📣 {m.event}</p>}
            {globalStaff && <div className="mt-3 flex flex-wrap gap-2">
              {m.status !== "approved" && <Button size="sm" onClick={() => void setStatus(m.id, "approved")}>Accept</Button>}
              {m.status !== "declined" && <Button size="sm" variant="outline" onClick={() => void setStatus(m.id, "declined")}>Decline</Button>}
            </div>}
            <MasjidEmployeeEditor masjidId={m.id} iqamah={m.iqamah} events={m.masjid_events} staff={globalStaff} reload={() => load()} donationMethods={m.donation_methods ?? []} />
          </article>
        )))}
      {tab === "users" && (users.length === 0 ? <p className="text-sm text-muted-foreground">No users yet.</p> :
        users.map((u) => (
          <article key={u.id} className="rounded-2xl border bg-card p-4">
            <p className="truncate font-semibold">{u.display_name || u.email || "User"}</p>
            <p className="truncate text-xs text-muted-foreground">{u.email} {u.phone ? `· ${u.phone}` : "· no phone"}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {u.email && <Button asChild size="sm" variant="outline"><a href={`mailto:${u.email}`}>Email</a></Button>}
              {u.phone && <Button asChild size="sm" variant="outline"><a href={`tel:${u.phone}`}>Call</a></Button>}
              {u.phone && <Button asChild size="sm" variant="outline"><a href={`sms:${u.phone}`}>Text</a></Button>}
              {u.phone && <Button asChild size="sm" variant="outline"><a href={`https://wa.me/${u.phone.replace(/\D/g, "")}`} target="_blank" rel="noreferrer">WhatsApp</a></Button>}
            </div>
          </article>
        )))}
      {tab === "web" && (
        <section className="grid grid-cols-2 gap-3">
          {[["Users", users.length], ["With phone", users.filter((u) => u.phone).length], ["Pending masjids", pending], ["Approved masjids", masjids.filter((m) => m.status === "approved").length]].map(([k, v]) => (
            <div key={k} className="rounded-2xl border bg-card p-4"><p className="text-xs text-muted-foreground">{k}</p><p className="text-2xl font-bold">{v}</p></div>
          ))}
          <Button asChild variant="outline" className="col-span-2"><a href="https://islam-app-md.lovable.app" target="_blank" rel="noreferrer">Open live website</a></Button>
        </section>
      )}
    </div>
  );
}
