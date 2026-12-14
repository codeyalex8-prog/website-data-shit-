const config = require('./config');

const PROMPT = `You are a moderation classifier for "Prism", a design / commissions Discord server.
Classify ONE message. Violations: swearing or profanity (including disguised), inappropriate or sexual content, harassment, hate speech or slurs, threats, scams / phishing, begging or unsolicited advertising.
Normal banter, mild slang and design/business talk are fine. Be accurate - do not flag harmless messages.
Reply with ONLY JSON: {"violation":boolean,"category":"swearing|inappropriate|harassment|hate|sexual|threat|scam|spam|none","severity":1|2|3,"reason":"max 12 words"}
severity: 1 = mild, 2 = clear violation, 3 = severe (slurs, threats, sexual content, scams).`;

const stats = { lastProvider: null, failures: { gemini: 0, grok: 0 } };

function parse(raw) {
  const m = String(raw).match(/\{[\s\S]*\}/);
  if (!m) throw new Error('no json');
  const j = JSON.parse(m[0]);
  return { violation: !!j.violation, category: j.category || 'none', severity: Math.min(3, Math.max(1, Number(j.severity) || 1)), reason: j.reason || '' };
}

async function gemini(text) {
  const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${config.ai.geminiModel}:generateContent?key=${config.ai.geminiKey}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(7000),
    body: JSON.stringify({
      systemInstruction: { parts: [{ text: PROMPT }] },
      contents: [{ role: 'user', parts: [{ text: `Message:\n${text}` }] }],
      generationConfig: { temperature: 0, responseMimeType: 'application/json' },
    }),
  });
  if (!r.ok) throw new Error(`gemini ${r.status}`);
  const j = await r.json();
  return parse(j.candidates[0].content.parts[0].text);
}

async function grok(text) {
  const r = await fetch('https://api.x.ai/v1/chat/completions', {
    method: 'POST', signal: AbortSignal.timeout(7000),
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.ai.grokKey}` },
    body: JSON.stringify({ model: config.ai.grokModel, temperature: 0, messages: [{ role: 'system', content: PROMPT }, { role: 'user', content: `Message:\n${text}` }] }),
  });
  if (!r.ok) throw new Error(`grok ${r.status}`);
  const j = await r.json();
  return parse(j.choices[0].message.content);
}

const providers = {
  gemini: { fn: gemini, key: () => config.ai.geminiKey },
  grok: { fn: grok, key: () => config.ai.grokKey },
};

/** Tries the primary provider, automatically falls back to the other. Returns null if both fail. */
async function classify(text) {
  const order = config.ai.primary === 'grok' ? ['grok', 'gemini'] : ['gemini', 'grok'];
  for (const name of order) {
    if (!providers[name].key()) continue;
    try {
      const res = await providers[name].fn(text);
      stats.lastProvider = name;
      return { ...res, provider: name };
    } catch (err) {
      stats.failures[name]++;
      console.warn(`[ai] ${name} failed (${err.message})${name === order[0] ? ' - switching to backup' : ''}`);
    }
  }
  return null;
}

/** free-text generation (used by the fun / AI commands). Same primary -> backup fallback. Returns string or null. */
async function ask(system, user) {
  const order = config.ai.primary === 'grok' ? ['grok', 'gemini'] : ['gemini', 'grok'];
  for (const name of order) {
    if (!providers[name].key()) continue;
    try {
      let out;
      if (name === 'gemini') {
        const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${config.ai.geminiModel}:generateContent?key=${config.ai.geminiKey}`, {
          method: 'POST', headers: { 'Content-Type': 'application/json' }, signal: AbortSignal.timeout(20000),
          body: JSON.stringify({ systemInstruction: { parts: [{ text: system }] }, contents: [{ role: 'user', parts: [{ text: user }] }], generationConfig: { temperature: 0.8 } }),
        });
        if (!r.ok) throw new Error(`gemini ${r.status}`);
        out = (await r.json()).candidates[0].content.parts[0].text;
      } else {
        const r = await fetch('https://api.x.ai/v1/chat/completions', {
          method: 'POST', signal: AbortSignal.timeout(20000),
          headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${config.ai.grokKey}` },
          body: JSON.stringify({ model: config.ai.grokModel, temperature: 0.8, messages: [{ role: 'system', content: system }, { role: 'user', content: user }] }),
        });
        if (!r.ok) throw new Error(`grok ${r.status}`);
        out = (await r.json()).choices[0].message.content;
      }
      stats.lastProvider = name;
      return String(out).trim();
    } catch (err) { stats.failures[name]++; console.warn(`[ai:ask] ${name} failed (${err.message})`); }
  }
  return null;
}

const available = () => Object.entries(providers).filter(([, p]) => p.key()).map(([n]) => n);
module.exports = { classify, ask, available, stats };
