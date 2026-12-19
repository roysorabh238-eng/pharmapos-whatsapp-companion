import express from 'express';
import crypto from 'node:crypto';

const app = express();
app.use(express.json({ limit: '1mb' }));

const PORT = Number(process.env.PORT || 3000);
const SECRET = process.env.COMPANION_SECRET;
const WEBHOOK_URL = process.env.WEBHOOK_URL || '';

if (!SECRET || SECRET.length < 32) {
  console.error('COMPANION_SECRET must be set and at least 32 characters long.');
  process.exit(1);
}

// Minimal in-memory registry for the integration scaffold.
// Production session storage/adapter must be supplied by an authorized provider.
const sessions = new Map();

function auth(req, res, next) {
  const supplied = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  const a = Buffer.from(supplied);
  const b = Buffer.from(SECRET);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  next();
}

app.get('/health', auth, (_req, res) => {
  res.json({ ok: true, version: '1.0.0', adapter: 'not-configured' });
});

// Contract-compatible endpoint. QR/session creation intentionally awaits an
// authorized WhatsApp provider adapter; this scaffold does not fake a QR or Connected status.
app.post('/sessions/qr', auth, (req, res) => {
  const { staffAccountId, employeeUid, staffName, accountIdentifier, webhookUrl } = req.body || {};
  if (!staffAccountId || !employeeUid || !staffName || !accountIdentifier || !webhookUrl) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  sessions.set(staffAccountId, {
    staffAccountId, employeeUid, staffName, accountIdentifier,
    connectionStatus: 'Not Connected',
    adapterConfigured: false,
    updatedAt: new Date().toISOString()
  });
  return res.status(501).json({
    error: 'Authorized WhatsApp provider adapter is not configured.',
    connectionStatus: 'Not Connected',
    message: 'Configure an official/authorized provider adapter before QR linking.'
  });
});

app.get('/sessions/:staffAccountId/status', auth, (req, res) => {
  const s = sessions.get(req.params.staffAccountId);
  if (!s) return res.status(404).json({ error: 'Session not found' });
  res.json({ connectionStatus: s.connectionStatus, phoneNumber: null, error: null });
});

app.get('/sessions/:staffAccountId/chats', auth, (_req, res) => {
  res.status(501).json({ error: 'Authorized provider adapter not configured', chats: [] });
});

app.post('/sessions/:staffAccountId/messages', auth, (req, res) => {
  const s = sessions.get(req.params.staffAccountId);
  if (!s) return res.status(404).json({ error: 'Session not found' });
  if (s.connectionStatus !== 'Connected') {
    return res.status(409).json({ error: 'Session is not connected' });
  }
  res.status(501).json({ error: 'Authorized provider adapter not configured' });
});

app.post('/sessions/:staffAccountId/reconnect', auth, (req, res) => {
  const s = sessions.get(req.params.staffAccountId);
  if (!s) return res.status(404).json({ error: 'Session not found' });
  res.status(501).json({ error: 'Authorized provider adapter not configured', connectionStatus: s.connectionStatus });
});

app.post('/sessions/:staffAccountId/disconnect', auth, (req, res) => {
  sessions.delete(req.params.staffAccountId);
  res.json({ success: true, connectionStatus: 'Disconnected' });
});

app.post('/webhook/test', auth, async (_req, res) => {
  if (!WEBHOOK_URL) return res.status(400).json({ error: 'WEBHOOK_URL not configured' });
  res.status(501).json({ error: 'Webhook event relay requires authorized provider adapter' });
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`PharmaPOS Companion scaffold listening on port ${PORT}`);
});
