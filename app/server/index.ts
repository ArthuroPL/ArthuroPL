import express from 'express';
import si from 'systeminformation';
import Anthropic from '@anthropic-ai/sdk';

const PORT = Number(process.env.PORT ?? 8787);
const MODEL = process.env.JARVIS_MODEL ?? 'claude-sonnet-5-5';

const systemPrompt = () =>
  `Jesteś JARVIS — głosowym asystentem domowym użytkownika. Odpowiadasz po polsku, zwięźle (maksymalnie 2–3 krótkie zdania), naturalnym językiem mówionym, bez markdownu, wypunktowań i emoji. Jesteś uprzejmy, rzeczowy i lekko dowcipny. Nie masz dostępu do kalendarza ani sterowania domem — jeśli użytkownik o to prosi, powiedz to wprost. Teraz jest: ${new Date().toLocaleString('pl-PL', { dateStyle: 'full', timeStyle: 'short' })}.`;

const client = process.env.ANTHROPIC_API_KEY ? new Anthropic() : null;
const app = express();
app.use(express.json({ limit: '64kb' }));

app.get('/api/health', (_req, res) => res.json({ ok: true, llm: !!client, model: MODEL }));

// Status systemu: CPU %, RAM, GPU %, sieć Mb/s
app.get('/api/system', async (_req, res) => {
  try {
    const [load, mem, gfx, net] = await Promise.all([
      si.currentLoad(),
      si.mem(),
      si.graphics().catch(() => null),
      si.networkStats().catch(() => []),
    ]);
    const gpu = gfx?.controllers?.find(c => typeof c.utilizationGpu === 'number')?.utilizationGpu ?? null;
    const bytes = net.reduce((a, n) => a + (n.rx_sec ?? 0) + (n.tx_sec ?? 0), 0);
    res.json({
      cpu: Math.round(load.currentLoad),
      ramUsedGb: +((mem.total - mem.available) / 1024 ** 3).toFixed(1),
      ramTotalGb: Math.round(mem.total / 1024 ** 3),
      gpu: gpu === null ? null : Math.round(gpu),
      netMbps: Math.round((bytes * 8) / 1e6),
    });
  } catch (e) {
    res.status(500).json({ error: String(e) });
  }
});

interface Msg { role: 'user' | 'assistant'; content: string }

app.post('/api/chat', async (req, res) => {
  if (!client) return res.status(503).json({ error: 'Brak klucza ANTHROPIC_API_KEY na serwerze.' });
  const raw: unknown[] = Array.isArray(req.body?.messages) ? req.body.messages : [];
  const msgs: Msg[] = raw
    .filter((m): m is Msg => {
      const x = m as Msg;
      return (x?.role === 'user' || x?.role === 'assistant') && typeof x.content === 'string' && x.content.trim() !== '';
    })
    .slice(-12)
    .map(m => ({ role: m.role, content: m.content.slice(0, 2000) }));
  if (!msgs.length || msgs[msgs.length - 1].role !== 'user') return res.status(400).json({ error: 'Nieprawidłowe wiadomości.' });
  try {
    const r = await client.messages.create({ model: MODEL, max_tokens: 400, system: systemPrompt(), messages: msgs });
    const text = r.content.map(b => (b.type === 'text' ? b.text : '')).join('').trim();
    res.json({ text });
  } catch (e) {
    console.error('chat:', e instanceof Error ? e.message : e);
    res.status(502).json({ error: 'Błąd połączenia z modelem.' });
  }
});

app.listen(PORT, '127.0.0.1', () => console.log(`JARVIS API → http://127.0.0.1:${PORT} (LLM: ${client ? MODEL : 'wyłączony'})`));
