import { listReleases } from './releases.mjs';

const topics = new Set([
  'Πρόβλημα δημιουργίας ISO',
  'Εγκατάσταση ή ενημέρωση',
  'Πρόταση δυνατότητας',
  'Γενική ερώτηση',
]);
const maxBytes = 16384;
const unavailable = 'Η αποστολή δεν είναι διαθέσιμη αυτή τη στιγμή. Δοκίμασε αργότερα.';

function result(status, error, headers = {}) {
  return Response.json(error ? { error } : { ok: true }, {
    status,
    headers: { 'Cache-Control': 'no-store', ...headers },
  });
}

async function readForm(body) {
  const reader = body.getReader();
  const decoder = new TextDecoder();
  let bytes = 0;
  let text = '';
  for (;;) {
    const { value, done } = await reader.read();
    if (done) return new URLSearchParams(text + decoder.decode());
    bytes += value.byteLength;
    if (bytes > maxBytes) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/releases') return listReleases(request);
    if (url.pathname !== '/api/support') return new Response('Not found', { status: 404 });
    if (request.method !== 'POST') return result(405, 'Μη επιτρεπτή μέθοδος.', { Allow: 'POST' });
    if (request.headers.get('Origin') !== url.origin) return result(403, 'Άνοιξε τη φόρμα από το Linux Studio.');
    const type = request.headers.get('Content-Type')?.split(';')[0].trim();
    if (type !== 'application/x-www-form-urlencoded' || !request.body) return result(415, 'Μη έγκυρη φόρμα.');
    if (Number(request.headers.get('Content-Length')) > maxBytes) return result(413, 'Το μήνυμα είναι πολύ μεγάλο.');

    const fields = await readForm(request.body);
    if (!fields) return result(413, 'Το μήνυμα είναι πολύ μεγάλο.');
    const topic = fields.get('topic');
    const message = fields.get('message')?.trim();
    const system = fields.get('system')?.trim() ?? '';
    const reply = fields.get('reply')?.trim() ?? '';
    if (!topics.has(topic) || !message || message.length > 1200 || system.length > 120) {
      return result(400, 'Έλεγξε το θέμα και το μήνυμά σου.');
    }
    if (reply.length > 254 || (reply && !/^[^\s@,;<>]+@[^\s@,;<>]+\.[^\s@,;<>]+$/.test(reply))) {
      return result(400, 'Έλεγξε το email απάντησης.');
    }

    const ip = request.headers.get('CF-Connecting-IP') ?? 'unknown';
    const { success } = await env.SUPPORT_LIMIT.limit({ key: ip });
    if (!success) return result(429, 'Έγιναν πολλές προσπάθειες. Περίμενε ένα λεπτό.', { 'Retry-After': '60' });
    if (!env.SUPPORT_TO || !env.SUPPORT_FROM) return result(503, unavailable);

    try {
      await env.SUPPORT_EMAIL.send({
        to: env.SUPPORT_TO,
        from: env.SUPPORT_FROM,
        ...(reply ? { replyTo: reply } : {}),
        subject: 'Linux Studio — ' + topic,
        text: 'Λειτουργικό / διανομή: ' + (system || '—') + '\nEmail απάντησης: ' + (reply || '—') + '\n\n' + message,
      });
      return result(200);
    } catch (error) {
      console.error('Support email failed', error?.code ?? 'unknown');
      return result(503, unavailable);
    }
  },
};
