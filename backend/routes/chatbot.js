const express = require('express');
const router = express.Router();
const https = require('https');
const { protect } = require('../middleware/auth');
const Asset = require('../models/Asset');
const LicenseAllocation = require('../models/LicenseAllocation');
const Ticket = require('../models/Ticket');

// ─── Gemini REST call with automatic model fallback ──────────────────────────
const FALLBACK_MODELS = [
  'gemini-2.5-flash',       // primary — works
  'gemini-2.5-flash-lite',  // backup — works
  'gemini-2.0-flash',       // try if above quota
  'gemini-2.0-flash-lite'   // last resort
];

function callGeminiModel(prompt, model) {
  return new Promise((resolve, reject) => {
    const apiKey = process.env.GEMINI_API_KEY;
    const url = `https://generativelanguage.googleapis.com/v1/models/${model}:generateContent?key=${apiKey}`;
    const body = JSON.stringify({
      contents: [{ role: 'user', parts: [{ text: prompt }] }],
      generationConfig: { maxOutputTokens: 500, temperature: 0.75 }
    });
    const req = https.request(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(body) }
    }, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        try {
          const parsed = JSON.parse(data);
          if (parsed.error) return reject({ code: parsed.error.code, message: parsed.error.message });
          const text = parsed.candidates?.[0]?.content?.parts?.[0]?.text;
          if (!text) return reject({ code: 0, message: 'Empty response' });
          resolve(text.trim());
        } catch (e) {
          reject({ code: 0, message: 'Parse error' });
        }
      });
    });
    req.on('error', e => reject({ code: 0, message: e.message }));
    req.write(body);
    req.end();
  });
}

async function callGeminiREST(prompt) {
  const errors = [];
  for (const model of FALLBACK_MODELS) {
    try {
      const result = await callGeminiModel(prompt, model);
      console.log(`✅ Gemini responded using: ${model}`);
      return result;
    } catch (err) {
      errors.push(`${model}: ${err.message}`);
      if (err.code === 429 || err.code === 404 || err.code === 503) {
        console.warn(`⚠️  ${model} unavailable (${err.code}), trying next...`);
        continue;
      }
      // Auth error — no point trying other models
      if (err.code === 400 || err.code === 401 || err.code === 403) {
        throw new Error(err.message);
      }
      console.warn(`⚠️  ${model} failed: ${err.message}, trying next...`);
    }
  }
  console.error('All Gemini models failed:', errors.join(' | '));
  return "⏳ AI is temporarily unavailable. Please wait a few minutes and try again.";
}

// ─── Intent detection ─────────────────────────────────────────────────────────
function detectIntent(msg) {
  const m = msg.toLowerCase();
  if (/\bmy assets?\b|show (my )?assets?|list (my )?assets?/.test(m))       return 'my_assets';
  if (/\bmy licen|show (my )?licen|list (my )?licen/.test(m))               return 'my_licenses';
  if (/expiry alert|license alert|expiring soon|licenses? expir/.test(m))   return 'expiry_alerts';
  if (/\bmy tickets?\b|show (my )?tickets?|list (my )?tickets?/.test(m))    return 'tickets';
  if (/\b(my summary|my overview|my dashboard|my stats?)\b/.test(m))        return 'summary';
  return null; // → Gemini AI
}

// ─── DB handlers ──────────────────────────────────────────────────────────────
async function handleMyAssets(userId) {
  const assets = await Asset.find({
    $or: [{ assignedTo: userId }, { createdBy: userId }]
  }).select('assetName assetType status serialNumber category').limit(10);

  if (!assets.length) return "You don't have any assets assigned yet.\n\nGo to **My Assets** to add one!";

  const lines = assets.map(a =>
    `• **${a.assetName}** (${a.assetType}) — ${a.status}\n  Serial: \`${a.serialNumber || 'N/A'}\` | ${a.category || ''}`
  );
  return `📦 **Your Assets (${assets.length})**\n\n${lines.join('\n\n')}`;
}

async function handleMyLicenses(userId) {
  const allocations = await LicenseAllocation.find({
    allocatedTo: userId, allocationType: 'User', isActive: true
  }).populate('license', 'softwareName expiryDate licenseType').limit(10);

  const valid = allocations.filter(a => a.license);
  if (!valid.length) return "You don't have any licenses allocated yet.";

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const lines = valid.map(a => {
    const lic = a.license;
    let expiry = 'No expiry date';
    if (lic.expiryDate) {
      const days = Math.ceil((new Date(lic.expiryDate) - today) / 86400000);
      expiry = days < 0
        ? `❌ Expired ${Math.abs(days)} day${Math.abs(days) !== 1 ? 's' : ''} ago`
        : days === 0 ? '🚨 Expires **today**'
        : `📅 ${days} day${days !== 1 ? 's' : ''} left`;
    }
    return `• **${lic.softwareName}** (${lic.licenseType})\n  ${expiry}`;
  });
  return `🔑 **Your Licenses (${valid.length})**\n\n${lines.join('\n\n')}`;
}

async function handleExpiryAlerts(userId) {
  const allocations = await LicenseAllocation.find({
    allocatedTo: userId, allocationType: 'User', isActive: true
  }).populate('license', 'softwareName expiryDate');

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const alerts = allocations
    .filter(a => a.license?.expiryDate)
    .map(a => ({
      name: a.license.softwareName,
      days: Math.ceil((new Date(a.license.expiryDate) - today) / 86400000)
    }))
    .filter(a => a.days <= 30)
    .sort((a, b) => a.days - b.days);

  if (!alerts.length) return "✅ **All clear!** No licenses expiring in the next 30 days.";

  const lines = alerts.map(a => {
    const icon  = a.days < 0 ? '❌' : a.days <= 1 ? '🚨' : a.days <= 7 ? '⚠️' : '📅';
    const label = a.days < 0
      ? `Expired ${Math.abs(a.days)}d ago`
      : a.days === 0 ? 'Expires **TODAY**'
      : `${a.days} days left`;
    return `${icon} **${a.name}** — ${label}`;
  });
  return `⚠️ **License Alerts (${alerts.length})**\n\n${lines.join('\n')}`;
}

async function handleTickets(userId) {
  const tickets = await Ticket.find({ createdBy: userId })
    .select('title status priority createdAt').limit(5).sort('-createdAt');

  if (!tickets.length) return "You have no support tickets.\n\nGo to **Tickets** to raise one!";

  const lines = tickets.map(t => {
    const icon = t.priority === 'Critical' ? '🔴' : t.priority === 'High' ? '🟠' : t.priority === 'Medium' ? '🟡' : '🟢';
    return `${icon} **${t.title}**\n  Status: ${t.status} | Priority: ${t.priority}`;
  });
  return `🎫 **Your Tickets (${tickets.length})**\n\n${lines.join('\n\n')}`;
}

async function handleSummary(userId) {
  const [assetCount, licenseCount] = await Promise.all([
    Asset.countDocuments({ $or: [{ assignedTo: userId }, { createdBy: userId }] }),
    LicenseAllocation.countDocuments({ allocatedTo: userId, allocationType: 'User', isActive: true })
  ]);

  const allocs = await LicenseAllocation.find({
    allocatedTo: userId, allocationType: 'User', isActive: true
  }).populate('license', 'expiryDate');

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const alertCount = allocs.filter(a => {
    if (!a.license?.expiryDate) return false;
    return Math.ceil((new Date(a.license.expiryDate) - today) / 86400000) <= 30;
  }).length;

  const ticketCount = await Ticket.countDocuments({ createdBy: userId, status: { $ne: 'Closed' } });

  return `📊 **Your Dashboard Summary**\n\n📦 Assets: **${assetCount}**\n🔑 Licenses: **${licenseCount}**\n⚠️ Expiring (30d): **${alertCount}**\n🎫 Open Tickets: **${ticketCount}**\n\nAsk me anything for more details!`;
}

// ─── Gemini AI handler ────────────────────────────────────────────────────────
async function askGemini(history, currentMessage, userName, userRole) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'your-gemini-api-key-here') {
    return "🤖 AI responses require a Gemini API key.\n\nAdd it to `backend/.env`:\nGEMINI_API_KEY=AIza...\n\nFor now, try:\n• **My assets**\n• **My licenses**\n• **Expiry alerts**\n• **My summary**";
  }

  const systemPrompt = `You are a smart, helpful assistant named "Smart Assistant" embedded in an IT Asset Management system.

You can answer ANY question the user asks — general knowledge, science, history, geography, technology, or anything else. Never refuse to answer a question just because it's not about IT.

Additionally, you can help with IT-specific topics like assets, software licenses, expiry tracking, and support tickets.

Rules:
- Answer every question directly and helpfully
- Be friendly, concise, and conversational
- Use bullet points for lists, bold for key terms
- For live system data (user's assets/licenses/tickets), suggest they type "my assets", "my licenses", or "my tickets"
- Current user: ${userName} (Role: ${userRole})
- Today: ${new Date().toDateString()}`;

  let conversationContext = '';
  if (history.length > 0) {
    conversationContext = '\n\nRecent conversation:\n' +
      history.slice(-8).map(m => `${m.role === 'bot' ? 'Assistant' : 'User'}: ${m.text}`).join('\n');
  }

  const fullPrompt = `${systemPrompt}${conversationContext}\n\nUser: ${currentMessage}\nAssistant:`;
  return await callGeminiREST(fullPrompt);
}

// ─── Main route ───────────────────────────────────────────────────────────────
router.post('/', protect, async (req, res) => {
  try {
    const { message, history = [] } = req.body;
    if (!message?.trim()) return res.status(400).json({ reply: 'Please send a message.' });

    const userId   = req.user._id;
    const userName = req.user.name?.split(' ')[0] || 'there';
    const userRole = req.user.role || 'User';

    const intent = detectIntent(message);
    let reply = '';

    if      (intent === 'my_assets')     reply = await handleMyAssets(userId);
    else if (intent === 'my_licenses')   reply = await handleMyLicenses(userId);
    else if (intent === 'expiry_alerts') reply = await handleExpiryAlerts(userId);
    else if (intent === 'tickets')       reply = await handleTickets(userId);
    else if (intent === 'summary')       reply = await handleSummary(userId);
    else                                 reply = await askGemini(history, message, userName, userRole);

    res.json({ reply, intent: intent || 'ai' });

  } catch (error) {
    console.error('Chatbot error:', error);
    const msg = error?.message || '';

    if (msg.includes('API_KEY_INVALID') || msg.includes('401') || msg.includes('API key')) {
      return res.json({ reply: '❌ Invalid Gemini API key. Please check `GEMINI_API_KEY` in `.env`', intent: 'error' });
    }
    if (msg.includes('429') || msg.includes('quota') || msg.includes('RESOURCE_EXHAUSTED')) {
      return res.json({ reply: '⏳ Gemini rate limit reached. Please wait a moment and try again.', intent: 'error' });
    }

    res.status(500).json({ reply: 'Something went wrong. Please try again.' });
  }
});

module.exports = router;
