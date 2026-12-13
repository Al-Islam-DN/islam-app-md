import { useEffect, useMemo, useState } from "react";
import { ExternalLink, PlayCircle, Search } from "lucide-react";

// Videos from people — embedded only (YouTube), credited to their channels.
// No download / rehost / copy. Uploads playlist = UU + channel suffix.
type Video = { id: string; title: string };
type Channel = {
  id: string; name: string; handle: string; channelId: string;
  site: string; siteLabel: string; blurb: string; latest: Video[];
};

// Blocked by Dawud (inappropriate) — never show, even via RSS refresh.
const BLOCKED_VIDEO_IDS = new Set(["Hvg5IzRQOi0"]);

const CHANNELS: Channel[] = [
  {
    id: "tarteel", name: "Tarteel AI", handle: "@tarteelai",
    channelId: "UCnFVLgJVA-dxmPkuKuJsiCA",
    site: "https://tarteel.ai", siteLabel: "tarteel.ai",
    blurb: "AI Quran memorization — recite, get feedback, build your hifz.",
    latest: [
      { id: "mW6C5xtEZC8", title: "Shaytan Wants to CHANGE Two Things About You | Sh Abu Taymiyyah" },
      { id: "IoywdVHlDJE", title: "Hifz moment of truth 😬" },
      { id: "u9XbnHcmcFc", title: "Multitasking at its finest 👀🍬" },
      { id: "nUiGcv5zUsY", title: "How a hafiz revises between prayers 🕌📖" },
      { id: "-DIwNs_ID-U", title: "Reciting together, one Ayah at a time 🤍" },
      { id: "-4ESrCRvB84", title: "The halaqah that will make your day 📖🤍" },
      { id: "t47lR2EFw1E", title: "Which hifdh student are you? 😁" },
    ],
  },
  {
    id: "masjidal", name: "Masjidal", handle: "@masjidal4918",
    channelId: "UCBf13KoRLY6ME0lk2PhmCZg",
    site: "https://masjidal.com", siteLabel: "masjidal.com",
    blurb: "Athan clocks, masjid displays and prayer timing technology.",
    latest: [
      { id: "aOUDrwJw0Kk", title: "Masjidal Athan Clock — Transforming the Islamic Home Experience Through Technology" },
      { id: "DRwzVf91GfA", title: "Athan Frame by Masjidal - The Next-Gen Athan Clock" },
      { id: "RgC5bijrgpI", title: "Prayer timings with digital signage for Mosques" },
      { id: "hpuIo-SQWpc", title: "Masjidal Live Stream" },
      { id: "siasr4N0wmk", title: "Manzil by Mishary Alafasy" },
      { id: "shmTmR9csso", title: "Quran - Surah Al Kahf" },
      { id: "FIcSHc3R1wM", title: "Athan Frame by Masjidal" },
    ],
  },
];

const uploadsPlaylist = (channelId: string) => "UU" + channelId.slice(2);

export function VideosTab() {
  const [channel, setChannel] = useState<Channel>(CHANNELS[0]);
  const [video, setVideo] = useState<Video | null>(CHANNELS[0].latest[0]); // null = all uploads playlist
  const [query, setQuery] = useState("");
  const [live, setLive] = useState<Record<string, Video[]>>({});

  // Try YouTube RSS for freshest list; CORS may block — snapshot list is fallback.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      for (const ch of CHANNELS) {
        try {
          const res = await fetch(`https://www.youtube.com/feeds/videos.xml?channel_id=${ch.channelId}`);
          if (!res.ok) continue;
          const text = await res.text();
          const doc = new DOMParser().parseFromString(text, "text/xml");
          const vids: Video[] = Array.from(doc.getElementsByTagName("entry")).map((e) => ({
            id: e.getElementsByTagName("yt:videoId")[0]?.textContent ?? "",
            title: e.getElementsByTagName("title")[0]?.textContent ?? "",
          })).filter((v) => v.id && v.title && !BLOCKED_VIDEO_IDS.has(v.id));
          if (!cancelled && vids.length) setLive((s) => ({ ...s, [ch.id]: vids }));
        } catch { /* playlist embed + snapshot still work */ }
      }
    })();
    return () => { cancelled = true; };
  }, []);

  const list = (live[channel.id] ?? channel.latest).filter((v) => !BLOCKED_VIDEO_IDS.has(v.id));
  const filtered = useMemo(
    () => list.filter((v) => v.title.toLowerCase().includes(query.trim().toLowerCase())),
    [list, query],
  );

  const src = video
    ? `https://www.youtube-nocookie.com/embed/${video.id}?rel=0`
    : `https://www.youtube-nocookie.com/embed/videoseries?list=${uploadsPlaylist(channel.channelId)}&rel=0`;

  return (
    <div className="flex flex-col gap-5">
      <section className="rounded-2xl border bg-card p-5">
        <h2 className="flex items-center gap-2 font-display text-2xl text-primary">
          <PlayCircle size={24} /> Videos
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Videos from people we learn from — Tarteel and Masjidal. Embedded from YouTube, credit to their channels.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {CHANNELS.map((ch) => (
            <button
              key={ch.id}
              onClick={() => { setChannel(ch); setVideo(ch.latest[0] ?? null); setQuery(""); }}
              aria-pressed={channel.id === ch.id}
              className={`rounded-2xl border p-4 text-left ${channel.id === ch.id ? "border-primary bg-accent" : "bg-background hover:border-primary"}`}
            >
              <p className="font-display text-xl">{ch.name}</p>
              <p className="text-xs font-semibold text-primary">{ch.handle} on YouTube</p>
              <p className="mt-1 text-sm text-muted-foreground">{ch.blurb}</p>
            </button>
          ))}
        </div>
        <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs">
          <a className="font-semibold text-primary underline" href={`https://www.youtube.com/channel/${channel.channelId}`} target="_blank" rel="noopener noreferrer">
            {channel.name} channel <ExternalLink size={11} className="inline" />
          </a>
          <a className="font-semibold text-primary underline" href={channel.site} target="_blank" rel="noopener noreferrer">
            {channel.siteLabel} <ExternalLink size={11} className="inline" />
          </a>
        </p>
      </section>

      <section className="overflow-hidden rounded-2xl border bg-card">
        <div className="aspect-video w-full bg-black">
          <iframe
            key={src}
            src={src}
            title={video ? video.title : `${channel.name} — all videos`}
            className="h-full w-full"
            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </div>
        <p className="p-4 text-sm font-semibold">
          {video ? video.title : `${channel.name} — all videos (uploads playlist)`}
          <span className="block text-xs font-normal text-muted-foreground">by {channel.name} {channel.handle}</span>
        </p>
      </section>

      <section className="rounded-2xl border bg-card p-5">
        <h3 className="font-display text-xl">Latest from {channel.name}</h3>
        <label className="mt-3 flex items-center gap-2 rounded-xl border bg-background px-3 py-2">
          <Search size={16} className="shrink-0 text-muted-foreground" />
          <input
            value={query} onChange={(e) => setQuery(e.target.value)}
            placeholder={`Search ${channel.name} videos…`}
            className="w-full bg-transparent text-sm outline-none"
          />
        </label>
        <button
          onClick={() => setVideo(null)}
          className={`mt-3 w-full rounded-xl border p-3 text-left text-sm font-semibold ${!video ? "border-primary bg-accent text-primary" : "hover:bg-accent"}`}
        >
          ▶ All {channel.name} videos
        </button>
        <ul className="mt-2 divide-y">
          {filtered.map((v) => (
            <li key={v.id}>
              <button
                onClick={() => setVideo(v)}
                className={`flex w-full items-center gap-3 rounded-xl px-2 py-3 text-left text-sm ${video?.id === v.id ? "bg-accent font-semibold text-primary" : "hover:bg-accent"}`}
              >
                <img src={`https://i.ytimg.com/vi/${v.id}/hqdefault.jpg`} alt="" loading="lazy"
                  className="h-14 w-24 shrink-0 rounded-lg object-cover" />
                <span className="min-w-0">{v.title}</span>
              </button>
            </li>
          ))}
          {filtered.length === 0 && (
            <li className="py-4 text-center text-sm text-muted-foreground">No videos match “{query}”.</li>
          )}
        </ul>
        <p className="mt-3 text-xs text-muted-foreground">
          Videos belong to {channel.name}. Watch more at{" "}
          <a className="font-semibold text-primary underline" href={channel.site} target="_blank" rel="noopener noreferrer">{channel.siteLabel}</a>.
        </p>
      </section>
    </div>
  );
}
