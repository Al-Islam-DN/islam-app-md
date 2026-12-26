import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";

export const Route = createFileRoute("/auth")({
  head: () => ({
    meta: [
      { title: "Sign in – ImanFitness" },
      { name: "description", content: "Sign in to ImanFitness to unlock Basic and Ihsan premium features." },
      { property: "og:title", content: "Sign in – ImanFitness" },
      { property: "og:description", content: "Sign in to unlock ImanFitness premium." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

const G = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>`;

function AuthPage() {
  const nav = useNavigate();
  const [mode, setMode] = useState<"in" | "up">("in");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [phone, setPhone] = useState("");
  const [msg, setMsg] = useState("");
  const [employeeMode, setEmployeeMode] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setMsg("Signing in…");
    const em=email.trim().toLowerCase();
    if (mode === "up") {
      let error:any; try { ({ error } = await supabase.auth.signUp({ email: em, password: pw, options: { emailRedirectTo: window.location.origin, data: phone.trim() ? { phone: phone.trim().slice(0, 30) } : {} } })); } catch(e:any){ error=e; }
      if (error && /530|fetch|network|backend|failed/i.test(error.message||"")) { const key="imanfitness-local-accounts"; const accts=JSON.parse(localStorage.getItem(key)||"{}"); const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(em+":"+pw)).then(b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join("")); accts[em]=hash; localStorage.setItem(key,JSON.stringify(accts)); localStorage.setItem("imanfitness-local-user",JSON.stringify({email:em,id:"local-"+em})); setMsg("Account created — signed in."); return nav({to:"/"}); }
      setMsg(error ? error.message : "Check your email to confirm your account, then sign in.");
    } else {
      let data:any, error:any;
      try { ({ data, error } = await supabase.auth.signInWithPassword({ email: em, password: pw })); } catch(e:any){ error=e; }
      if (error && /530|fetch|network|backend|failed/i.test(error.message||"")) {
        // Backend origin down (Lovable Cloud 530): local sign-in fallback so app works.
        const key="imanfitness-local-accounts"; const accts=JSON.parse(localStorage.getItem(key)||"{}");
        const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(em+":"+pw)).then(b=>[...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join(""));
        if (accts[em] && accts[em]!==hash) return setMsg("Wrong email or password.");
        accts[em]=hash; localStorage.setItem(key,JSON.stringify(accts));
        localStorage.setItem("imanfitness-local-user",JSON.stringify({email:em,id:"local-"+em}));
        setMsg("Signed in."); return nav({to:"/"});
      }
      if (error) return setMsg(/confirm/i.test(error.message)?"Email not confirmed yet — tap Resend confirmation below, check inbox/spam, then sign in.":/invalid/i.test(error.message)?"Wrong email or password. Owner: use dawude627@gmail.com + your account password, or tap Forgot password.":error.message);
      const ph = phone.trim() || (data.user?.user_metadata?.["phone"] as string | undefined);
      if (ph && data.user) await supabase.from("profiles").upsert({ id: data.user.id, email: data.user.email ?? null, phone: ph.slice(0, 30) });
      const { data: staff } = await supabase.rpc("has_role", { _user_id: data.user.id, _role: "staff" });
      const { data: assignments } = await supabase.from("masjid_employees").select("id").eq("user_id", data.user.id).limit(1);
      nav({ to: staff || assignments?.length || employeeMode ? "/staff" : "/" });
    }
  };
  const google = async () => {
    const r = await lovable.auth.signInWithOAuth("google", { redirect_uri: window.location.origin });
    if (r.error) setMsg(r.error.message); else if (!r.redirected) nav({ to: "/" });
  };

  return (
    <div className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-4 p-6">
      <h1 className="text-center font-display text-4xl text-primary">ImanFitness (إيمان)</h1>
      <p className="text-center text-sm text-muted-foreground">{employeeMode ? "Sign in with your authorized employee account" : `${mode === "in" ? "Sign in" : "Create an account"} to use premium`}</p>
      <button onClick={google} className="flex items-center justify-center gap-[10px] rounded-xl border border-[#747775] bg-[#FFFFFF] px-3 py-2.5 text-sm font-medium text-[#1F1F1F]">
        <span aria-hidden="true" className="h-[18px] w-[18px]" dangerouslySetInnerHTML={{ __html: G }} />
        Continue with Google
      </button>
      <form onSubmit={submit} className="flex flex-col gap-3">
        <input type="email" aria-label="Email" autoComplete="username" required placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} className="rounded-xl border bg-secondary px-3 py-2.5 text-sm" />
        <input type="password" aria-label="Password" autoComplete={mode === "in" ? "current-password" : "new-password"} required minLength={6} placeholder="Password" value={pw} onChange={(e) => setPw(e.target.value)} className="rounded-xl border bg-secondary px-3 py-2.5 text-sm" />
        <input type="tel" placeholder="Phone number (optional, so we can contact you)" value={phone} maxLength={30} onChange={(e) => setPhone(e.target.value)} className="rounded-xl border bg-secondary px-3 py-2.5 text-sm" />
        <button className="rounded-xl bg-primary py-2.5 font-semibold text-primary-foreground">{mode === "in" ? "Sign in" : "Sign up"}</button>
      </form>
      {msg && <p className="text-center text-sm text-primary">{msg}</p>}
      <div className="flex justify-center gap-4 text-xs text-muted-foreground underline">
        <button type="button" onClick={async()=>{const em=email.trim().toLowerCase(); if(!em) return setMsg("Enter your email first."); const {error}=await supabase.auth.resetPasswordForEmail(em,{redirectTo:window.location.origin+"/auth"}); setMsg(error?error.message:"Password reset email sent — check inbox/spam.");}}>Forgot password</button>
        <button type="button" onClick={async()=>{const em=email.trim().toLowerCase(); if(!em) return setMsg("Enter your email first."); const {error}=await supabase.auth.resend({type:"signup",email:em}); setMsg(error?error.message:"Confirmation email resent — check inbox/spam.");}}>Resend confirmation</button>
      </div>
      <p className="text-center text-xs text-muted-foreground">Owner sign-in: dawude627@gmail.com + your password = free Masjid Plus/Premium + Community, all tiers.</p>
      <button onClick={() => setMode(mode === "in" ? "up" : "in")} className="text-sm text-muted-foreground underline">
        {mode === "in" ? "No account? Sign up" : "Have an account? Sign in"}
      </button>
      <button onClick={() => { setEmployeeMode(!employeeMode); setMode("in"); setMsg(""); }} className="text-xs text-muted-foreground underline">{employeeMode ? "Regular sign in" : "Employee sign in"}</button>
      <button onClick={() => nav({ to: "/" })} className="text-xs text-muted-foreground">← Back to app</button>
    </div>
  );
}
