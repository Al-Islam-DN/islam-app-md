import { useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { supabase } from '@/integrations/supabase/client';
import { addMasjidEvent, assignMasjidEmployee } from '@/lib/masjid-employees.functions';
import { PRAYERS } from '@/lib/athan';
import { Button } from './ui/button';
import { Trash2 } from 'lucide-react';
export type StaffEvent = { id: string; title: string; when_text: string };
export function MasjidEmployeeEditor({ masjidId, iqamah, events, staff, reload }: { masjidId: string; iqamah: Record<string,string>; events: StaffEvent[]; staff: boolean; reload: () => Promise<void> }) {
  const addEvent = useServerFn(addMasjidEvent), assign = useServerFn(assignMasjidEmployee);
  const [times, setTimes] = useState(iqamah), [title,setTitle] = useState(''), [when,setWhen] = useState(''), [email,setEmail] = useState(''), [message,setMessage] = useState(''), [busy,setBusy] = useState(false);
  const run = async (action: () => Promise<void>) => { setBusy(true); setMessage(''); try { await action(); await reload(); setMessage('Saved.'); } catch (error) { setMessage(error instanceof Error ? error.message : 'Could not save.'); } finally { setBusy(false); } };
  return <details className="mt-3 border-t pt-3">
    <summary className="cursor-pointer text-sm font-semibold text-primary">Events & Iqamah times</summary>
    <div className="mt-3 grid grid-cols-2 gap-2">{PRAYERS.map(p => <label key={p} className="text-xs">{p}<input type="time" aria-label={`${p} Iqamah`} value={times[p] ?? ''} onChange={e => setTimes({ ...times, [p]:e.target.value })} className="mt-1 w-full rounded-lg border bg-secondary p-2" /></label>)}</div>
    <Button size="sm" className="mt-2" disabled={busy} onClick={() => void run(async () => { const { error } = await supabase.rpc('update_masjid_timings',{ _id:masjidId, _timings:times }); if (error) throw new Error('Enter all five Iqamah times, or check your employee access.'); })}>Save Iqamah times</Button>
    <ul className="mt-3 divide-y">{events.map(e => <li key={e.id} className="flex items-center justify-between gap-2 py-2 text-sm"><span>{e.title}<span className="block text-xs text-muted-foreground">{e.when_text}</span></span><Button size="icon" variant="outline" disabled={busy} aria-label={`Delete event ${e.title}`} onClick={() => void run(async () => { const { data, error } = await supabase.from('masjid_events').delete().eq('id',e.id).select('id'); if (error || !data?.length) throw new Error('Could not delete event; check your employee access.'); })}><Trash2 size={16} /></Button></li>)}</ul>
    <form className="mt-3 flex flex-col gap-2" onSubmit={e => { e.preventDefault(); void run(async () => { await addEvent({ data:{ masjidId,title,when } }); setTitle(''); setWhen(''); }); }}>
      <input required maxLength={120} aria-label="Event title" placeholder="Event title" value={title} onChange={e => setTitle(e.target.value)} className="rounded-lg border bg-secondary p-2 text-sm" />
      <input required maxLength={80} aria-label="Event date and time" placeholder="Date and time" value={when} onChange={e => setWhen(e.target.value)} className="rounded-lg border bg-secondary p-2 text-sm" />
      <Button size="sm" disabled={busy} type="submit">Add event</Button>
    </form>
    {staff && <div className="mt-4 flex flex-col gap-2"><input type="email" aria-label="Masjid employee email" placeholder="Registered employee email" value={email} onChange={e => setEmail(e.target.value)} className="rounded-lg border bg-secondary p-2 text-sm" /><div className="flex flex-wrap gap-2"><Button size="sm" disabled={busy || !email} onClick={() => void run(async () => { await assign({ data:{ masjidId,email,remove:false } }); })}>Assign employee</Button><Button size="sm" variant="outline" disabled={busy || !email} onClick={() => void run(async () => { await assign({ data:{ masjidId,email,remove:true } }); })}>Revoke employee</Button></div></div>}
    {message && <p role="status" className="mt-2 text-xs text-muted-foreground">{message}</p>}
  </details>;
}
