import { createFileRoute, Link } from "@tanstack/react-router";

export const Route = createFileRoute("/privacy")({
  head: () => ({
    meta: [
      { title: "Privacy Policy – ImanFitness" },
      { name: "description", content: "Privacy Policy for ImanFitness — Athan & Quran by Al-Islam MD." },
    ],
  }),
  component: PrivacyPage,
});

function PrivacyPage() {
  return (
    <main className="mx-auto max-w-2xl px-6 py-10 text-sm leading-7">
      <h1 className="font-display text-4xl text-primary">Privacy Policy</h1>
      <p className="mt-2 text-muted-foreground">ImanFitness — Athan &amp; Quran, by Al-Islam MD. Last updated December 18, 2026.</p>

      <h2 className="mt-8 text-lg font-semibold">What we collect</h2>
      <ul className="list-disc pl-5">
        <li><strong>Account email</strong> (and optional phone if you provide it) when you create an account, used to sign you in and manage your account and plan.</li>
        <li><strong>Location</strong>, only with your permission, used to calculate prayer times, Qibla direction, and nearby masjids. You can also pick a city manually instead.</li>
        <li><strong>Notification device token</strong> (Firebase Cloud Messaging) if you enable notifications, used to send Athan, iqamah, and masjid announcements to your device.</li>
        <li><strong>Masjid listings</strong> you submit (name, address, times, announcements, donation links), shown publicly after approval so the community can use them.</li>
        <li>App preferences and tracker data, stored on your device and/or your account to make the app work.</li>
      </ul>

      <h2 className="mt-8 text-lg font-semibold">How we use it</h2>
      <p>Only to run ImanFitness: prayer times and Athan alerts, Quran features, masjid listings and displays, accounts, and support. <strong>We do not sell your personal data.</strong> We do not show third-party ads.</p>

      <h2 className="mt-8 text-lg font-semibold">Processors</h2>
      <p>We use <strong>Supabase</strong> for accounts and app data, and <strong>Google Firebase</strong> for push notifications. These providers process data only to provide those services. Payment links, when used, are sent by email and handled by the payment provider (for example Square or Stripe); never send card details by email.</p>

      <h2 className="mt-8 text-lg font-semibold">Children</h2>
      <p>ImanFitness is intended for users <strong>13 and older</strong>. We do not knowingly collect personal data from children under 13.</p>

      <h2 className="mt-8 text-lg font-semibold">Your choices &amp; deletion</h2>
      <p>You can turn off location and notifications in your device/browser settings at any time. To request deletion of your account and personal data, email <a className="underline" href="mailto:dawude627@gmail.com">dawude627@gmail.com</a> from your account email and we will delete it.</p>

      <h2 className="mt-8 text-lg font-semibold">Contact</h2>
      <p>Questions about this policy: <a className="underline" href="mailto:dawude627@gmail.com">dawude627@gmail.com</a></p>

      <p className="mt-10"><Link to="/" className="underline">← Back to ImanFitness</Link></p>
    </main>
  );
}
