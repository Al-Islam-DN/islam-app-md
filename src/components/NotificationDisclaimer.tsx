export function NotificationDisclaimer() {
  return (
    <div className="mt-3 rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs leading-relaxed" role="note">
      <p className="font-semibold">⚠️ Keep ImanFitness open for Athan & notifications</p>
      <p className="mt-1">Athan and notifications may not arrive if the app is closed or swiped away. Keep ImanFitness open in your Recent apps — do not swipe it away — and allow notifications.</p>
      <ul className="mt-2 list-disc space-y-1 pl-4">
        <li><strong>All Android:</strong> Settings → Apps → ImanFitness → Battery → <strong>Unrestricted</strong>.</li>
        <li><strong>Samsung:</strong> Settings → Battery → Background usage limits → remove ImanFitness from <strong>Sleeping apps</strong> and add it to <strong>Never sleeping apps</strong>.</li>
        <li><strong>OnePlus:</strong> Settings → Apps → ImanFitness → allow <strong>Auto-launch</strong> and background activity / unrestricted battery.</li>
      </ul>
    </div>
  );
}
