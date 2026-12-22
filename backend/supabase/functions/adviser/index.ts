// ORCHARDS AI adviser: takes an anonymous summary written by the app and returns a short, careful reading.
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'content-type, authorization, apikey, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (b: unknown, s = 200) => new Response(JSON.stringify(b), { status: s, headers: { ...CORS, 'Content-Type': 'application/json' } });
const SYSTEM = `You are a warm, careful child-development adviser inside a parent planning app. You receive an anonymous, rule-based summary of one child (no name, no date of birth). Reply in plain language in under 250 words, with three short parts: "What stands out", "Worth a conversation", "Two or three small next steps". Be specific to the numbers given and honest about what numbers alone cannot tell you. Never diagnose, never give medical or legal advice, and say when a doctor, teacher or specialist would be the right person to ask. Do not ask for the child's name or personal details.`;
const hits = new Map<string, number[]>();
Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'POST') return json({ error: 'POST only' }, 405);
  const key = Deno.env.get('ANTHROPIC_API_KEY');
  if (!key) return json({ error: 'not_configured', message: 'The AI adviser is not switched on yet.' }, 503);
  const ip = (req.headers.get('x-forwarded-for') || 'x').split(',')[0].trim(), now = Date.now(), recent = (hits.get(ip) || []).filter(t => now - t < 3600e3);
  if (recent.length >= 8) return json({ error: 'rate_limited', message: 'Please try again in a while. The adviser can be asked 8 times an hour.' }, 429);
  let body: { summary?: string }; try { body = await req.json(); } catch { return json({ error: 'bad_request' }, 400); }
  const summary = String(body.summary || '').slice(0, 6000); if (summary.length < 40) return json({ error: 'bad_request', message: 'Summary is too short.' }, 400);
  // global daily cap protects the account until sign-in is required
  try {
    const u = Deno.env.get('SUPABASE_URL'), k = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
    const r = await fetch(`${u}/rest/v1/rpc/orchard_adviser_tick`, { method: 'POST', headers: { apikey: k!, Authorization: `Bearer ${k}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ cap: 300 }) });
    if (r.ok && (await r.json()) === false) return json({ error: 'daily_cap', message: 'The adviser has reached its limit for today. Try again tomorrow.' }, 429);
  } catch { /* if the counter is down, continue */ }
  recent.push(now); hits.set(ip, recent);
  const r = await fetch('https://api.anthropic.com/v1/messages', { method: 'POST', headers: { 'x-api-key': key, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' }, body: JSON.stringify({ model: 'claude-sonnet-5-5', max_tokens: 700, system: SYSTEM, messages: [{ role: 'user', content: summary }] }) });
  if (!r.ok) return json({ error: 'upstream', message: 'The adviser could not answer right now.' }, 502);
  const j = await r.json(); const text = (j.content || []).filter((c: { type: string }) => c.type === 'text').map((c: { text: string }) => c.text).join('\n').trim();
  return json({ reply: text });
});
