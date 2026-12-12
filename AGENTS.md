<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep premium plan presentation in `src/lib/plans.ts`; preserve persisted tier IDs so renaming a plan never revokes existing grants.
- Resolve premium access from the authenticated tier RPC and ignore stale session responses; client metadata is not an entitlement source.
- AppMint `premium_monthly` ownership gates on-device Ihsan tools through a separate launch/resume observer; server entitlements remain RPC-only because browser bridge claims cannot verify paid server access.
- Route Android subscription taps through the available AppMint bridge and web taps through unchanged Stripe checkout; never grant access from buy results or persist native ownership.
- Recitation uploads use an authenticated, entitlement-checked streaming server route; word-match feedback is practice support, never a tajweed assessment.
- Keep tour lifecycle in AppTour and reuse the main tab state; never request notification or microphone permission from the tour.
- Weekly progress reads the existing device tracker logs through shared calendar-day calculations; bookmarks use content identities rather than array positions.
- Staff access comes only from `public.user_roles` via `has_role`; the employee email is granted staff by an auth trigger after email confirmation, never by client checks.
- User-submitted masjids live in `public.masjids` (pending→approved/declined by staff); only approved rows are public, device-local masjids remain a fallback.
- Firebase push uses a separate notification-only worker scope; authenticated device registration and server-only delivery preserve the offline worker and keep tokens private.
- Prayer push schedules use device-local calendar dates and saved preferences; durable queue claims prevent concurrent duplicate sends, and the single timed dispatcher bounds stale alerts and retries.
- Masjid employees are assigned by staff in a separate membership table; they manage only their masjid's events and five validated Iqamah times, never submission approval or user contacts.
- Employee sign-in uses the existing password form; verified staff roles or masjid assignments determine access, not the selected sign-in mode.
- Prefer the Firebase worker registration for local/foreground alerts so Android can display notifications without an offline worker.
