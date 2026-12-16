// Speaks a short fixed line that includes the visitor's business name, in the receptionist's voice.
// Needs ELEVENLABS_API_KEY set in the Vercel project. Without it the site falls back to the recorded lines.
const VOICE = process.env.ELEVENLABS_VOICE_ID || '6fLd3vCll0LutxnciLI8';
const MODELS = [process.env.ELEVENLABS_MODEL || 'eleven_v4', 'eleven_turbo_v2_5'];
const LINES = {
  1: (n) => `Thanks for calling ${n}! How can I help you today?`,
  3: (n) => `You're all set. Thanks for choosing ${n}.`
};
const hits = new Map();
let total = { at: 0, n: 0 };

module.exports = async (req, res) => {
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) return res.status(503).json({ error: 'voice not configured' });
  const line = LINES[req.query.line];
  const name = String(req.query.name || '').replace(/[^\p{L}\p{N} &'.\-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, 40);
  if (!line || name.length < 2) return res.status(400).json({ error: 'bad request' });

  // best-effort limits so a stranger cannot run up the bill: 8 per minute per visitor, 300 per hour overall
  const now = Date.now(), ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || 'x';
  const mine = (hits.get(ip) || []).filter((t) => now - t < 60000);
  if (now - total.at > 3600000) total = { at: now, n: 0 };
  if (mine.length >= 8 || total.n >= 300) return res.status(429).json({ error: 'slow down' });
  mine.push(now); hits.set(ip, mine); total.n++;
  if (hits.size > 5000) hits.clear();

  for (const model_id of MODELS) {
    try {
      const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${VOICE}?output_format=mp3_44100_128`, {
        method: 'POST',
        headers: { 'xi-api-key': key, 'content-type': 'application/json', accept: 'audio/mpeg' },
        body: JSON.stringify({ text: line(name), model_id })
      });
      if (!r.ok) continue;
      const buf = Buffer.from(await r.arrayBuffer());
      res.setHeader('Content-Type', 'audio/mpeg');
      res.setHeader('Cache-Control', 'public, max-age=3600, s-maxage=604800');
      return res.status(200).send(buf);
    } catch (e) {}
  }
  return res.status(502).json({ error: 'voice failed' });
};
