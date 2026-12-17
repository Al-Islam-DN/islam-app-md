import { useEffect, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { supabase } from '@/integrations/supabase/client';
import { addMasjidEvent, assignMasjidEmployee } from '@/lib/masjid-employees.functions';
import { PRAYERS } from '@/lib/athan';
import { Button } from './ui/button';
import { Trash2 } from 'lucide-react';

export type StaffEvent = { id: string; title: string; when_text: string; image_url?: string | null };

export function MasjidEmployeeEditor({ masjidId, iqamah, events, staff, reload, donationMethods = [] }: {
  masjidId: string;
  iqamah: Record<string, string>;
  events: StaffEvent[];
  staff: boolean;
  reload: () => Promise<void>;
  donationMethods?: { label: string; url: string }[];
}) {
  const addEvent = useServerFn(addMasjidEvent);
  const assign = useServerFn(assignMasjidEmployee);
  const [times, setTimes] = useState(iqamah);
  const [title, setTitle] = useState('');
  const [when, setWhen] = useState('');
  const [imageUrl, setImageUrl] = useState('');
  const [methodsText, setMethodsText] = useState(() => donationMethods.map((d) => `${d.label} | ${d.url}`).join('\n'));
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [ok, setOk] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => { setTimes(iqamah); }, [iqamah]);

  const run = async (action: () => Promise<void>, done = 'Saved ✅') => {
    setBusy(true); setMessage(''); setOk(false);
    try {
      await action();
      await reload();
      setMessage(done); setOk(true);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Could not save. Please try again.');
    } finally { setBusy(false); }
  };

  const saveTimes = () => {
    const missing = PRAYERS.filter((p) => !times[p]);
    if (missing.length) {
      setOk(false);
      setMessage(`Enter Iqamah times for: ${missing.join(', ')}.`);
      return;
    }
    void run(async () => {
      const { error } = await supabase.rpc('update_masjid_timings', { _id: masjidId, _timings: times });
      if (error) throw new Error('Could not save Iqamah times. Check your employee access and try again.');
    }, 'Iqamah times saved ✅');
  };

  return (
    <details className="mt-3 border-t pt-3">
      <summary className="cursor-pointer text-sm font-semibold text-primary">
        🕌 Events &amp; Iqamah times
      </summary>

      <p className="mt-3 text-xs font-semibold text-muted-foreground">Iqamah times (all five)</p>
      <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {PRAYERS.map((p) => (
          <label key={p} className="text-xs">
            {p}
            <input type="time" aria-label={`${p} Iqamah`} value={times[p] ?? ''}
              onChange={(e) => setTimes({ ...times, [p]: e.target.value })}
              className="mt-1 w-full rounded-lg border bg-secondary p-2" />
          </label>
        ))}
      </div>
      <Button size="sm" className="mt-2" disabled={busy} onClick={saveTimes}>
        {busy ? 'Saving…' : 'Save Iqamah times'}
      </Button>

      <p className="mt-4 text-xs font-semibold text-muted-foreground">Events &amp; announcements</p>
      {events.length === 0 && (
        <p className="mt-2 text-sm text-muted-foreground">No events yet. Add the first one below — it shows on the masjid card and announcements.</p>
      )}
      <ul className="mt-1 divide-y">
        {events.map((e) => (
          <li key={e.id} className="flex items-center justify-between gap-2 py-2 text-sm">
            <span>{e.image_url && <img src={e.image_url} alt={e.title} loading="lazy" className="mb-1 max-h-32 w-full rounded-lg border object-cover" />}{e.title}<span className="block text-xs text-muted-foreground">{e.when_text}</span></span>
            <Button size="icon" variant="outline" disabled={busy} aria-label={`Delete event ${e.title}`}
              onClick={() => void run(async () => {
                const { data, error } = await supabase.from('masjid_events').delete().eq('id', e.id).select('id');
                if (error || !data?.length) throw new Error('Could not delete event. Check your employee access.');
              }, 'Event deleted.')}>
              <Trash2 size={16} />
            </Button>
          </li>
        ))}
      </ul>
      <form className="mt-3 flex flex-col gap-2" onSubmit={(e) => {
        e.preventDefault();
        void run(async () => {
          await addEvent({ data: { masjidId, title: title.trim(), when: when.trim(), ...(imageUrl.trim() ? { imageUrl: imageUrl.trim() } : {}) } });
          setTitle(''); setWhen(''); setImageUrl('');
        }, 'Event added ✅');
      }}>
        <input required maxLength={120} aria-label="Event title" placeholder="Event title — e.g. Friday halaqa"
          value={title} onChange={(e) => setTitle(e.target.value)}
          className="rounded-lg border bg-secondary p-2 text-sm" />
        <input required maxLength={80} aria-label="Event date and time" placeholder="Date and time — e.g. Fridays after Isha"
          value={when} onChange={(e) => setWhen(e.target.value)}
          className="rounded-lg border bg-secondary p-2 text-sm" />
        <input aria-label="Announcement image URL" placeholder="Announcement image URL (optional) — https://…/flyer.jpg"
          value={imageUrl} onChange={(e) => setImageUrl(e.target.value)}
          className="rounded-lg border bg-secondary p-2 text-sm" />
        <Button size="sm" disabled={busy || !title.trim() || !when.trim() || (!!imageUrl.trim() && !/^https:\/\//i.test(imageUrl.trim()))} type="submit">Add announcement</Button>
      </form>

      <p className="mt-4 text-xs font-semibold text-muted-foreground">Donation methods</p>
      <p className="mt-1 text-[11px] text-muted-foreground">One per line: Label | https://link — e.g. Zakat, Sadaqah, Building Fund. Each shows with its own QR code on the Donation display.</p>
      <textarea aria-label="Donation methods" rows={4} value={methodsText} onChange={(e) => setMethodsText(e.target.value)}
        placeholder={'Zakat | https://…\nSadaqah | https://…'}
        className="mt-2 w-full rounded-lg border bg-secondary p-2 text-sm" />
      <Button size="sm" className="mt-2" disabled={busy} onClick={() => void run(async () => {
        const methods = methodsText.split('\n').map((line) => { const [label, ...rest] = line.split('|'); return { label: (label ?? '').trim().slice(0, 40), url: rest.join('|').trim() }; }).filter((x) => x.label || x.url);
        if (methods.length > 8) throw new Error('Maximum 8 donation methods.');
        if (methods.some((x) => !x.label || !/^https:\/\//i.test(x.url))) throw new Error('Each donation method: Label | https://link');
        const { error } = await supabase.rpc('update_masjid_donation_methods', { _id: masjidId, _methods: methods });
        if (error) throw new Error('Could not save donation methods. Check your employee access and try again.');
      }, 'Donation methods saved ✅')}>Save donation methods</Button>

      {staff && (
        <div className="mt-4 flex flex-col gap-2 border-t pt-3">
          <p className="text-xs font-semibold text-muted-foreground">Masjid employees (staff only)</p>
          <input type="email" aria-label="Masjid employee email" placeholder="Registered employee email"
            value={email} onChange={(e) => setEmail(e.target.value)}
            className="rounded-lg border bg-secondary p-2 text-sm" />
          <div className="flex flex-wrap gap-2">
            <Button size="sm" disabled={busy || !email} onClick={() => void run(async () => {
              await assign({ data: { masjidId, email: email.trim(), remove: false } });
              setEmail('');
            }, 'Employee assigned ✅')}>Assign employee</Button>
            <Button size="sm" variant="outline" disabled={busy || !email} onClick={() => void run(async () => {
              await assign({ data: { masjidId, email: email.trim(), remove: true } });
              setEmail('');
            }, 'Employee revoked.')}>Revoke employee</Button>
          </div>
          <p className="text-[11px] text-muted-foreground">The person must already have an ImanFitness account with this email.</p>
        </div>
      )}

      {message && (
        <p role="status" className={`mt-3 rounded-lg border p-2 text-xs ${ok ? 'border-primary/40 text-primary' : 'border-destructive/40 text-destructive'}`}>
          {message}
        </p>
      )}
    </details>
  );
}
