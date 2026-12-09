import { createFileRoute } from '@tanstack/react-router';
import { authenticateCronRequest } from '@/integrations/supabase/cron-auth';
export const Route = createFileRoute('/api/public/push-dispatch')({ server: { handlers: { POST: async ({ request }) => {
  const failure = await authenticateCronRequest(request);
  if (failure) return failure;
  const lovable = process.env['LOVABLE_API_KEY'], connection = process.env['FIREBASE_MESSAGING_API_KEY'];
  if (!lovable || !connection) return new Response('Firebase connection unavailable', { status: 503 });
  const { drainPush } = await import('@/lib/push.server');
  return Response.json(await drainPush({ lovable, connection }));
} } } });
