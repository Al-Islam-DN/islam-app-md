import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import type { User } from "@supabase/supabase-js";
import { supabase } from "@/integrations/supabase/client";
import { MasjidBadge } from "@/components/MasjidBadge";
import { Bell, MapPin, Palette, LogOut, Pencil, Eye, ShieldCheck } from "lucide-react";

type Profile = {
  display_name: string; username: string; bio: string; avatar_url: string;
  email: string; created_at: string;
};

const LS_KEY = "imanfitness-profile";

export function ProfilePanel({ user, onGoSettings }: { user: User | null; onGoSettings?: () => void }) {
  const [profile, setProfile] = useState<Profile>({ display_name: "", username: "", bio: "", avatar_url: "", email: "", created_at: "" });
  const [editing, setEditing] = useState(false);
  const [preview, setPreview] = useState(false);
  const [isStaff, setIsStaff] = useState(false);
  const [msg, setMsg] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!user) return;
    let local: Partial<Profile> = {};
    try { local = JSON.parse(localStorage.getItem(LS_KEY) ?? "{}"); } catch { /* ignore */ }
    setProfile((p) => ({
      ...p,
      display_name: local.display_name || user.user_metadata?.full_name || "",
      username: local.username || "", bio: local.bio || "", avatar_url: local.avatar_url || "",
      email: user.email ?? "", created_at: user.created_at ?? "",
    }));
    void supabase.from("profiles")
      .select("display_name,username,bio,avatar_url,email,created_at")
      .eq("id", user.id).maybeSingle()
      .then(({ data }) => {
        if (data) setProfile((p) => ({
          display_name: data.display_name || p.display_name,
          username: data.username || p.username,
          bio: data.bio || p.bio,
          avatar_url: data.avatar_url || p.avatar_url,
          email: data.email || p.email,
          created_at: data.created_at || p.created_at,
        }));
      });
    void supabase.from("user_roles").select("role").eq("user_id", user.id)
      .then(({ data }) => setIsStaff((data ?? []).some((r) => r.role === "staff")));
  }, [user]);

  if (!user) {
    return (
      <section data-tour="profile-panel" className="rounded-2xl border bg-card p-5 text-center">
        <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-secondary text-4xl">👤</div>
        <h2 className="mt-3 font-display text-2xl">Your Profile</h2>
        <p className="mt-1 text-sm text-muted-foreground">Sign in free to set your name, @username, About status, avatar — and your 🕌 masjid badge next to your name.</p>
        <Link to="/auth" className="mt-4 block rounded-xl bg-primary py-3 font-semibold text-primary-foreground">Sign in — Free</Link>
      </section>
    );
  }

  const name = profile.display_name.trim() || user.email?.split("@")[0] || "Muslim";
  const initials = name.split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase();
  const memberSince = profile.created_at
    ? new Date(profile.created_at).toLocaleDateString(undefined, { month: "long", year: "numeric" }) : "";

  const save = async () => {
    const username = profile.username.trim().replace(/^@/, "").toLowerCase();
    if (username && !/^[a-z0-9_.]{3,24}$/.test(username)) {
      setMsg("Username: 3–24 letters, numbers, dots or underscores."); return;
    }
    setSaving(true); setMsg("");
    const clean = { ...profile, username, display_name: profile.display_name.trim().slice(0, 60), bio: profile.bio.trim().slice(0, 160) };
    setProfile(clean);
    localStorage.setItem(LS_KEY, JSON.stringify(clean));
    const { error } = await supabase.from("profiles").upsert({
      id: user.id, email: user.email, display_name: clean.display_name || null,
      username: username || null, bio: clean.bio || null, avatar_url: clean.avatar_url || null,
    });
    setSaving(false);
    if (error) {
      setMsg(error.code === "23505" ? "That @username is taken — saved on this device, pick another." : "Saved on this device. Account sync will retry later.");
    } else {
      setMsg("✅ Profile saved."); setEditing(false);
    }
  };

  const onAvatarFile = (file: File | undefined) => {
    if (!file) return;
    if (file.size > 200_000) { setMsg("Avatar picture must be under 200 KB, or paste an image URL."); return; }
    const reader = new FileReader();
    reader.onload = () => setProfile((p) => ({ ...p, avatar_url: String(reader.result) }));
    reader.readAsDataURL(file);
  };

  const field = (label: string, value: string, set: (v: string) => void, placeholder = "", max = 120) => (
    <label className="block text-xs text-muted-foreground">{label}
      <input value={value} maxLength={max} placeholder={placeholder}
        onChange={(e) => set(e.target.value)}
        className="mt-1 w-full rounded-xl border bg-secondary px-3 py-2.5 text-sm text-foreground" />
    </label>
  );

  return (
    <section data-tour="profile-panel" className="overflow-hidden rounded-3xl border bg-card">
      <div className="h-20 bg-gradient-to-r from-primary/70 via-primary/40 to-secondary sm:h-24" />
      <div className="px-5 pb-5">
        <div className="-mt-10 flex items-end justify-between gap-3">
          {profile.avatar_url
            ? <img src={profile.avatar_url} alt={name} className="h-20 w-20 rounded-full border-4 border-card object-cover" />
            : <div className="grid h-20 w-20 place-items-center rounded-full border-4 border-card bg-primary font-display text-3xl text-primary-foreground">{initials}</div>}
          <div className="flex gap-2 pb-1">
            <button onClick={() => setPreview((v) => !v)} className="flex items-center gap-1 rounded-full border px-3 py-1.5 text-xs font-semibold hover:bg-accent"><Eye size={14} /> {preview ? "Hide" : "Public view"}</button>
            <button onClick={() => setEditing((v) => !v)} className="flex items-center gap-1 rounded-full bg-primary px-3 py-1.5 text-xs font-bold text-primary-foreground"><Pencil size={14} /> Edit profile</button>
          </div>
        </div>

        <div className="mt-2 flex flex-wrap items-center gap-2">
          <h2 className="font-display text-3xl">{name}</h2>
          <MasjidBadge userId={user.id} />
          {isStaff && <span className="inline-flex items-center gap-1 rounded-full bg-secondary px-2.5 py-1 text-[11px] font-bold text-primary"><ShieldCheck size={12} /> Staff</span>}
          <span className="rounded-full border border-primary/50 px-2.5 py-1 text-[11px] font-bold text-primary">Free</span>
        </div>
        {profile.username && <p className="text-sm text-muted-foreground">@{profile.username}</p>}
        {profile.bio && <p className="mt-2 text-sm">{profile.bio}</p>}
        <p className="mt-2 text-xs text-muted-foreground">
          {profile.email}{memberSince && <> · Member since {memberSince}</>}
        </p>

        {preview && (
          <div className="mt-4 rounded-2xl border border-dashed p-4">
            <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">How others see you</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {profile.avatar_url
                ? <img src={profile.avatar_url} alt="" className="h-10 w-10 rounded-full object-cover" />
                : <span className="grid h-10 w-10 place-items-center rounded-full bg-primary font-display text-primary-foreground">{initials}</span>}
              <span className="font-semibold">{name}</span>
              <MasjidBadge userId={user.id} compact />
              {profile.username && <span className="text-sm text-muted-foreground">@{profile.username}</span>}
            </div>
            {profile.bio && <p className="mt-2 text-sm text-muted-foreground">{profile.bio}</p>}
          </div>
        )}

        {editing && (
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            {field("Display name", profile.display_name, (v) => setProfile((p) => ({ ...p, display_name: v })), "Your name", 60)}
            {field("Username (@handle)", profile.username, (v) => setProfile((p) => ({ ...p, username: v })), "dawud", 24)}
            <div className="sm:col-span-2">{field("About / status", profile.bio, (v) => setProfile((p) => ({ ...p, bio: v })), "Assalamu alaikum! …", 160)}</div>
            <div className="sm:col-span-2">{field("Avatar image URL", profile.avatar_url.startsWith("data:") ? "" : profile.avatar_url, (v) => setProfile((p) => ({ ...p, avatar_url: v })), "https://…/avatar.jpg", 500)}</div>
            <label className="text-xs text-muted-foreground sm:col-span-2">Or upload avatar (under 200 KB)
              <input type="file" accept="image/*" onChange={(e) => onAvatarFile(e.target.files?.[0])}
                className="mt-1 w-full rounded-xl border bg-secondary px-3 py-2.5 text-sm" />
            </label>
            <button onClick={() => void save()} disabled={saving}
              className="rounded-xl bg-primary py-3 font-semibold text-primary-foreground disabled:opacity-60 sm:col-span-2">
              {saving ? "Saving…" : "Save profile"}
            </button>
          </div>
        )}
        {msg && <p role="status" className="mt-3 text-sm text-primary">{msg}</p>}

        <div className="mt-5 grid grid-cols-3 gap-2">
          <button onClick={onGoSettings} className="flex flex-col items-center gap-1 rounded-xl border py-3 text-xs font-semibold hover:bg-accent"><Bell size={18} className="text-primary" /> Notifications</button>
          <button onClick={onGoSettings} className="flex flex-col items-center gap-1 rounded-xl border py-3 text-xs font-semibold hover:bg-accent"><MapPin size={18} className="text-primary" /> Location</button>
          <button onClick={onGoSettings} className="flex flex-col items-center gap-1 rounded-xl border py-3 text-xs font-semibold hover:bg-accent"><Palette size={18} className="text-primary" /> Theme</button>
        </div>
        <button onClick={() => void supabase.auth.signOut()}
          className="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-destructive/50 py-3 text-sm font-semibold text-destructive hover:bg-accent">
          <LogOut size={16} /> Sign out
        </button>
      </div>
    </section>
  );
}
