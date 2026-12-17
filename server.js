require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { readDb, writeDb } = require('./database/db');

const app = express();
const PORT = process.env.PORT || 3000;
const ADMIN_NAME = process.env.ADMIN_NAME || 'جنة هيثم جمعة';
const ADMIN_PHONE = (process.env.ADMIN_PHONE || '01154093079').replace(/\D/g, '');

app.use(cors());
app.use(express.json({ limit: '12mb' }));
app.use(express.static(__dirname));

function digitsOnly(v) {
  return String(v || '')
    .replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/\D/g, '');
}

app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'index2.html'));
});

app.get('/api/health', (req, res) => {
  res.json({ ok: true, status: 'running', port: PORT });
});

app.get('/api/state', (req, res) => {
  const db = readDb();
  res.json(db);
});

app.post('/api/state', (req, res) => {
  const body = req.body || {};
  const saved = writeDb({
    workers: body.workers || {},
    companies: body.companies || {},
    jobs: body.jobs || [],
    applications: body.applications || [],
    notifications: body.notifications || [],
    messages: body.messages || [],
    chats: body.chats || [],
    adRequests: body.adRequests || []
  });
  res.json({ ok: true, state: saved });
});

app.post('/api/auth/login', (req, res) => {
  const { role, name, phone } = req.body || {};
  const cleanPhone = digitsOnly(phone);
  if (!name || !cleanPhone) {
    return res.status(400).json({ ok: false, error: 'الاسم ورقم الهاتف مطلوبان' });
  }
  if (role === 'ادمن') {
    const valid = cleanPhone === ADMIN_PHONE || cleanPhone === ADMIN_PHONE.slice(1) || cleanPhone === '20' + ADMIN_PHONE.slice(1);
    if (!valid) {
      return res.status(403).json({ ok: false, error: 'رقم صاحب الموقع غير مصرح به' });
    }
    return res.json({ ok: true, user: { role: 'ادمن', name: ADMIN_NAME, phone: ADMIN_PHONE } });
  }
  if (!/^\d{11}$/.test(cleanPhone)) {
    return res.status(400).json({ ok: false, error: 'رقم الهاتف يجب أن يتكون من 11 رقماً' });
  }
  return res.json({ ok: true, user: { role, name: String(name).trim(), phone: cleanPhone } });
});

// Secure Backend AI Proxy (uses .env keys if configured)
app.post('/api/ai/match', async (req, res) => {
  const { queryText, jobs } = req.body || {};
  const geminiKey = process.env.GEMINI_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;

  if (!queryText) return res.status(400).json({ ok: false, error: 'النص مطلوب' });

  try {
    if (geminiKey) {
      const prompt = `أنت محرك ذكاء اصطناعي متخصص في مطابقة الوظائف الحرفية والفنية في مصر.
حلل كلام العامل: "${queryText}"
الوظائف المتاحة: ${JSON.stringify((jobs || []).slice(0, 20))}
أعد النتيجة بصيغة JSON فقط:
{"extracted":{"profession":"...","experience":"...","location":"..."},"matchedJobIds":["..."],"relevanceReason":"ملخص واضح بالعربية"}`;
      const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(geminiKey)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
          generationConfig: { responseMimeType: 'application/json' }
        })
      });
      const data = await r.json();
      const parsed = JSON.parse(data?.candidates?.[0]?.content?.parts?.[0]?.text || '{}');
      return res.json({ ok: true, provider: 'gemini', data: parsed });
    }

    if (openaiKey) {
      const r = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${openaiKey}` },
        body: JSON.stringify({
          model: 'gpt-4o-mini',
          messages: [
            { role: 'system', content: 'أنت محرك ذكاء اصطناعي لمطابقة الوظائف الحرفية في مصر. أعد JSON فقط باللغة العربية.' },
            { role: 'user', content: `كلام العامل: "${queryText}". الوظائف: ${JSON.stringify((jobs || []).slice(0, 15))}` }
          ],
          response_format: { type: 'json_object' }
        })
      });
      const data = await r.json();
      const parsed = JSON.parse(data?.choices?.[0]?.message?.content || '{}');
      return res.json({ ok: true, provider: 'openai', data: parsed });
    }

    return res.json({ ok: false, useLocalFallback: true });
  } catch (err) {
    console.error('AI Proxy error:', err);
    return res.json({ ok: false, useLocalFallback: true });
  }
});

app.listen(PORT, () => {
  console.log(`Smart Job Platform server running on http://localhost:${PORT}`);
});
