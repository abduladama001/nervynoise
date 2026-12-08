import express from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';
import { PDFDocument, StandardFonts, rgb } from 'pdf-lib';

dotenv.config();

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const isProd = process.env.NODE_ENV === 'production';

app.set('trust proxy', true);

// Read Firebase project ID once from firebase-applet-config.json for zero-IAM ID token verification
let FIREBASE_PROJECT_ID = '';
try {
  const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  if (fs.existsSync(cfgPath)) {
    const parsed = JSON.parse(fs.readFileSync(cfgPath, 'utf-8')) as { projectId?: string };
    FIREBASE_PROJECT_ID = parsed.projectId || '';
  }
} catch {
  FIREBASE_PROJECT_ID = '';
}

interface PlanSpec {
  id: 'fiction_monthly' | 'fiction_annual' | 'patron_annual';
  tier: 'fiction_member' | 'patron';
  label: string;
  description: string;
  ngnDisplay: string;
  usdDisplay: string;
  ngnKobo: number;
  usdCents: number;
  durationDays: number;
}

const MEMBERSHIP_PLANS: Record<PlanSpec['id'], PlanSpec> = {
  fiction_monthly: {
    id: 'fiction_monthly',
    tier: 'fiction_member',
    label: 'Fiction Desk · Monthly',
    description: 'Full access to all serialized and short fiction + archive issue PDFs.',
    ngnDisplay: '₦3,500 / mo',
    usdDisplay: '$5 / mo',
    ngnKobo: 350000,
    usdCents: 500,
    durationDays: 31,
  },
  fiction_annual: {
    id: 'fiction_annual',
    tier: 'fiction_member',
    label: 'Fiction Desk · Annual',
    description: 'Full year of original Nigerian fiction, serialized chapbooks, and issue PDFs.',
    ngnDisplay: '₦35,000 / yr',
    usdDisplay: '$50 / yr',
    ngnKobo: 3500000,
    usdCents: 5000,
    durationDays: 365,
  },
  patron_annual: {
    id: 'patron_annual',
    tier: 'patron',
    label: 'Nervy Noise Patron · Annual',
    description: 'Supports independent Lagos reporting & fiction + full archive access.',
    ngnDisplay: '₦75,000 / yr',
    usdDisplay: '$100 / yr',
    ngnKobo: 7500000,
    usdCents: 10000,
    durationDays: 365,
  },
};

// Cached Google public x509 certificates for verifying Firebase ID tokens (RS256)
let cachedFirebaseCerts: Record<string, string> = {};
let certsExpiresAt = 0;

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (now < certsExpiresAt && Object.keys(cachedFirebaseCerts).length > 0) {
    return cachedFirebaseCerts;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    throw new Error('Unable to fetch Firebase verification certificates.');
  }
  const certs = (await resp.json()) as Record<string, string>;
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
  const ttlMs = maxAgeMatch ? Number(maxAgeMatch[1]) * 1000 : 3600 * 1000;
  cachedFirebaseCerts = certs;
  certsExpiresAt = now + Math.max(60000, ttlMs);
  return certs;
}

interface VerifiedFirebaseUser {
  uid: string;
  email: string;
  emailVerified: boolean;
}

async function verifyFirebaseBearerToken(authHeader?: string): Promise<VerifiedFirebaseUser | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ') || !FIREBASE_PROJECT_ID) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const header = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      email?: string;
      email_verified?: boolean;
    };

    if (header.alg !== 'RS256' || !header.kid) return null;
    const nowSec = Math.floor(Date.now() / 1000);
    if (!payload.exp || payload.exp <= nowSec) return null;
    if (payload.iat && payload.iat > nowSec + 300) return null;
    if (payload.aud !== FIREBASE_PROJECT_ID) return null;
    if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) return null;
    if (!payload.sub || typeof payload.sub !== 'string' || payload.sub.length > 128) return null;

    const certs = await getFirebasePublicCerts();
    const cert = certs[header.kid];
    if (!cert) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    verifier.end();
    const sigBuffer = Buffer.from(parts[2], 'base64url');
    if (!verifier.verify(cert, sigBuffer)) return null;

    if (!payload.email || payload.email_verified !== true) return null;
    return {
      uid: payload.sub,
      email: payload.email.toLowerCase(),
      emailVerified: true,
    };
  } catch {
    return null;
  }
}

const processedWebhookIds = new Set<string>();
function markIdempotentEvent(key: string): boolean {
  if (processedWebhookIds.has(key)) return false;
  if (processedWebhookIds.size > 2000) {
    processedWebhookIds.clear();
  }
  processedWebhookIds.add(key);
  return true;
}

// Raw-body payment webhooks MUST be mounted before express.json() so HMAC signatures verify exact bytes
app.post('/api/payments/webhook/paystack', express.raw({ type: 'application/json' }), (req, res) => {
  const secret = process.env.PAYSTACK_SECRET_KEY;
  if (!secret) {
    res.status(503).json({ ok: false, error: 'Paystack webhook not configured.' });
    return;
  }
  const signature = req.headers['x-paystack-signature'];
  if (typeof signature !== 'string' || !Buffer.isBuffer(req.body)) {
    res.status(400).json({ ok: false, error: 'Invalid webhook request.' });
    return;
  }
  const expected = crypto.createHmac('sha512', secret).update(req.body).digest('hex');
  const sigBuf = Buffer.from(signature, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    res.status(401).json({ ok: false, error: 'Invalid Paystack signature.' });
    return;
  }

  try {
    const event = JSON.parse(req.body.toString('utf8')) as {
      event?: string;
      data?: { reference?: string };
    };
    const ref = event.data?.reference || '';
    if (ref && !markIdempotentEvent(`paystack:${event.event}:${ref}`)) {
      res.json({ ok: true, duplicate: true });
      return;
    }
    res.json({ ok: true });
  } catch {
    res.status(400).json({ ok: false, error: 'Malformed webhook JSON.' });
  }
});

app.post('/api/payments/webhook/stripe', express.raw({ type: 'application/json' }), (req, res) => {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    res.status(503).json({ ok: false, error: 'Stripe webhook not configured.' });
    return;
  }
  const sigHeader = req.headers['stripe-signature'];
  if (typeof sigHeader !== 'string' || !Buffer.isBuffer(req.body)) {
    res.status(400).json({ ok: false, error: 'Invalid Stripe webhook request.' });
    return;
  }

  const parts = Object.fromEntries(
    sigHeader.split(',').map((kv) => {
      const [k, v] = kv.split('=');
      return [k?.trim(), v?.trim()];
    })
  );
  const timestamp = Number(parts.t);
  const v1 = parts.v1;
  if (!timestamp || !v1 || Math.abs(Math.floor(Date.now() / 1000) - timestamp) > 300) {
    res.status(401).json({ ok: false, error: 'Expired or invalid Stripe signature header.' });
    return;
  }

  const signedPayload = `${timestamp}.${req.body.toString('utf8')}`;
  const expected = crypto.createHmac('sha256', webhookSecret).update(signedPayload).digest('hex');
  const sigBuf = Buffer.from(v1, 'utf8');
  const expBuf = Buffer.from(expected, 'utf8');
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    res.status(401).json({ ok: false, error: 'Stripe signature mismatch.' });
    return;
  }

  try {
    const event = JSON.parse(req.body.toString('utf8')) as { id?: string };
    if (event.id && !markIdempotentEvent(`stripe:${event.id}`)) {
      res.json({ ok: true, duplicate: true });
      return;
    }
    res.json({ ok: true });
  } catch {
    res.status(400).json({ ok: false, error: 'Malformed Stripe event JSON.' });
  }
});

app.use(express.json({ limit: '2mb' }));

// Simple sliding-window in-memory rate limiter for public participation endpoints
const rateBuckets = new Map<string, number[]>();

function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  const timestamps = (rateBuckets.get(key) || []).filter((t) => now - t < windowMs);
  if (timestamps.length >= maxRequests) {
    rateBuckets.set(key, timestamps);
    return false;
  }
  timestamps.push(now);
  rateBuckets.set(key, timestamps);
  return true;
}

function getBaseUrl(req: express.Request): string {
  if (process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL') {
    return process.env.APP_URL.replace(/\/$/, '');
  }
  const proto = req.headers['x-forwarded-proto'] || req.protocol || 'https';
  const host = req.headers['x-forwarded-host'] || req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`;
}

function escapeXml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

// Health check
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'nervy-noise-editorial', timestamp: new Date().toISOString() });
});

// Integration status (boolean flags only, never expose secrets)
app.get('/api/integrations/status', (_req, res) => {
  res.json({
    newsletterWebhookConfigured: Boolean(process.env.NEWSLETTER_WEBHOOK_URL),
    newsletterApiKeyConfigured: Boolean(process.env.NEWSLETTER_API_KEY),
    paystackConfigured: Boolean(process.env.PAYSTACK_SECRET_KEY),
    stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
    stripeWebhookConfigured: Boolean(process.env.STRIPE_WEBHOOK_SECRET),
    appUrlConfigured: Boolean(process.env.APP_URL && process.env.APP_URL !== 'MY_APP_URL'),
    geminiConfigured: Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY'),
  });
});

// Public payment configuration & canonical plans (no secret keys exposed)
app.get('/api/payments/status', (_req, res) => {
  res.json({
    paystackConfigured: Boolean(process.env.PAYSTACK_SECRET_KEY),
    stripeConfigured: Boolean(process.env.STRIPE_SECRET_KEY),
    plans: Object.values(MEMBERSHIP_PLANS),
  });
});

// Initiate Paystack or Stripe checkout session (authenticated Firebase user required; canonical server pricing)
app.post('/api/payments/checkout', async (req, res) => {
  const clientIp = req.ip || 'unknown';
  if (!checkRateLimit(`pay:${clientIp}`, 10, 10 * 60 * 1000)) {
    res.status(429).json({ ok: false, error: 'Too many checkout requests. Please wait a few minutes.' });
    return;
  }

  const authUser = await verifyFirebaseBearerToken(req.headers.authorization);
  if (!authUser) {
    res.status(401).json({ ok: false, error: 'Verified sign-in is required to start membership checkout.' });
    return;
  }

  const { planId, provider } = req.body ?? {};
  if (typeof planId !== 'string' || !(planId in MEMBERSHIP_PLANS)) {
    res.status(400).json({ ok: false, error: 'Invalid membership plan selected.' });
    return;
  }
  if (provider !== 'paystack' && provider !== 'stripe') {
    res.status(400).json({ ok: false, error: 'Select Paystack or Stripe as payment provider.' });
    return;
  }

  const plan = MEMBERSHIP_PLANS[planId as PlanSpec['id']];
  const baseUrl = getBaseUrl(req);
  const callbackUrl = `${baseUrl}/account?checkout=return&provider=${provider}&plan=${plan.id}`;

  if (provider === 'paystack') {
    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) {
      res.status(200).json({
        ok: false,
        configured: false,
        mode: 'editorial_pass_required',
        message:
          'Paystack secret key is not configured on the server yet. Editors can manage member passes directly in the Admin Console.',
      });
      return;
    }

    try {
      const upstream = await fetch('https://api.paystack.co/transaction/initialize', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secret}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email: authUser.email,
          amount: plan.ngnKobo,
          currency: 'NGN',
          callback_url: callbackUrl,
          metadata: {
            uid: authUser.uid,
            planId: plan.id,
            tier: plan.tier,
          },
        }),
      });
      const json = (await upstream.json()) as {
        status?: boolean;
        message?: string;
        data?: { authorization_url?: string; reference?: string };
      };
      if (!upstream.ok || !json.status || !json.data?.authorization_url) {
        res.status(502).json({ ok: false, error: json.message || 'Unable to initialize Paystack checkout.' });
        return;
      }
      res.json({
        ok: true,
        configured: true,
        provider: 'paystack',
        checkoutUrl: json.data.authorization_url,
        reference: json.data.reference,
      });
      return;
    } catch {
      res.status(502).json({ ok: false, error: 'Unable to reach Paystack checkout service.' });
      return;
    }
  }

  const stripeSecret = process.env.STRIPE_SECRET_KEY;
  if (!stripeSecret) {
    res.status(200).json({
      ok: false,
      configured: false,
      mode: 'editorial_pass_required',
      message:
        'Stripe secret key is not configured on the server yet. Editors can manage member passes directly in the Admin Console.',
    });
    return;
  }

  try {
    const form = new URLSearchParams();
    form.set('mode', 'payment');
    form.set('success_url', `${callbackUrl}&session_id={CHECKOUT_SESSION_ID}`);
    form.set('cancel_url', `${baseUrl}/account?checkout=cancelled`);
    form.set('customer_email', authUser.email);
    form.set('client_reference_id', authUser.uid);
    form.set('line_items[0][quantity]', '1');
    form.set('line_items[0][price_data][currency]', 'usd');
    form.set('line_items[0][price_data][unit_amount]', String(plan.usdCents));
    form.set('line_items[0][price_data][product_data][name]', `Nervy Noise — ${plan.label}`);
    form.set('metadata[uid]', authUser.uid);
    form.set('metadata[planId]', plan.id);
    form.set('metadata[tier]', plan.tier);

    const upstream = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${stripeSecret}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: form.toString(),
    });
    const json = (await upstream.json()) as {
      id?: string;
      url?: string;
      error?: { message?: string };
    };
    if (!upstream.ok || !json.url) {
      res.status(502).json({ ok: false, error: json.error?.message || 'Unable to initialize Stripe checkout.' });
      return;
    }
    res.json({
      ok: true,
      configured: true,
      provider: 'stripe',
      checkoutUrl: json.url,
      reference: json.id,
    });
  } catch {
    res.status(502).json({ ok: false, error: 'Unable to reach Stripe checkout service.' });
  }
});

// Server-to-server transaction verification (never trusts browser callback query params alone)
app.post('/api/payments/verify', async (req, res) => {
  const authUser = await verifyFirebaseBearerToken(req.headers.authorization);
  if (!authUser) {
    res.status(401).json({ ok: false, error: 'Verified sign-in required.' });
    return;
  }

  const { provider, reference, planId } = req.body ?? {};
  if (
    (provider !== 'paystack' && provider !== 'stripe') ||
    typeof reference !== 'string' ||
    !/^[a-zA-Z0-9_-]{4,160}$/.test(reference) ||
    typeof planId !== 'string' ||
    !(planId in MEMBERSHIP_PLANS)
  ) {
    res.status(400).json({ ok: false, error: 'Invalid verification parameters.' });
    return;
  }

  const plan = MEMBERSHIP_PLANS[planId as PlanSpec['id']];

  if (provider === 'paystack') {
    const secret = process.env.PAYSTACK_SECRET_KEY;
    if (!secret) {
      res.status(503).json({ ok: false, error: 'Paystack verification unavailable.' });
      return;
    }
    try {
      const upstream = await fetch(
        `https://api.paystack.co/transaction/verify/${encodeURIComponent(reference)}`,
        { headers: { Authorization: `Bearer ${secret}` } }
      );
      const json = (await upstream.json()) as {
        status?: boolean;
        data?: {
          status?: string;
          amount?: number;
          currency?: string;
          metadata?: { uid?: string; planId?: string };
        };
      };
      const verified =
        Boolean(json.status) &&
        json.data?.status === 'success' &&
        json.data?.currency === 'NGN' &&
        Number(json.data?.amount) >= plan.ngnKobo &&
        json.data?.metadata?.uid === authUser.uid;
      if (!verified) {
        res.status(400).json({ ok: false, error: 'Payment could not be verified for this account.' });
        return;
      }
      res.json({ ok: true, verified: true, tier: plan.tier, planLabel: plan.label, reference });
      return;
    } catch {
      res.status(502).json({ ok: false, error: 'Verification request failed.' });
      return;
    }
  }

  const stripeSecret = process.env.STRIPE_SECRET_KEY;
  if (!stripeSecret) {
    res.status(503).json({ ok: false, error: 'Stripe verification unavailable.' });
    return;
  }
  try {
    const upstream = await fetch(
      `https://api.stripe.com/v1/checkout/sessions/${encodeURIComponent(reference)}`,
      { headers: { Authorization: `Bearer ${stripeSecret}` } }
    );
    const json = (await upstream.json()) as {
      payment_status?: string;
      amount_total?: number;
      currency?: string;
      client_reference_id?: string;
    };
    const verified =
      upstream.ok &&
      json.payment_status === 'paid' &&
      json.currency === 'usd' &&
      Number(json.amount_total) >= plan.usdCents &&
      json.client_reference_id === authUser.uid;
    if (!verified) {
      res.status(400).json({ ok: false, error: 'Stripe payment could not be verified for this account.' });
      return;
    }
    res.json({ ok: true, verified: true, tier: plan.tier, planLabel: plan.label, reference });
  } catch {
    res.status(502).json({ ok: false, error: 'Stripe verification request failed.' });
  }
});

// Rate-limit & honeypot gate for public reader submissions before Firestore persistence
app.post('/api/submissions/validate', (req, res) => {
  const clientIp = req.ip || 'unknown';
  if (!checkRateLimit(`sub:${clientIp}`, 8, 10 * 60 * 1000)) {
    res.status(429).json({
      ok: false,
      error: 'Too many submissions in a short period. Please wait a few minutes before trying again.',
    });
    return;
  }

  const { honeypot, type, subject, body, consentAccepted, email } = req.body ?? {};
  if (typeof honeypot === 'string' && honeypot.trim().length > 0) {
    res.status(400).json({ ok: false, error: 'Automated submission rejected.' });
    return;
  }

  const allowedTypes = ['dilemma', 'mailroom', 'pitch', 'contributor_application', 'ranking_nomination'];
  if (!allowedTypes.includes(type)) {
    res.status(400).json({ ok: false, error: 'Invalid submission category.' });
    return;
  }

  if (typeof subject !== 'string' || subject.trim().length < 3 || subject.trim().length > 220) {
    res.status(400).json({ ok: false, error: 'Subject must be between 3 and 220 characters.' });
    return;
  }

  if (typeof body !== 'string' || body.trim().length < 15 || body.trim().length > 8000) {
    res.status(400).json({ ok: false, error: 'Submission body must be between 15 and 8,000 characters.' });
    return;
  }

  if (consentAccepted !== true) {
    res.status(400).json({ ok: false, error: 'Editorial consent is required.' });
    return;
  }

  if (email && (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()))) {
    res.status(400).json({ ok: false, error: 'Please provide a valid email address.' });
    return;
  }

  res.json({ ok: true });
});

// Newsletter server-side validation + optional external provider webhook sync
app.post('/api/newsletter/subscribe', async (req, res) => {
  const clientIp = req.ip || 'unknown';
  if (!checkRateLimit(`news:${clientIp}`, 6, 10 * 60 * 1000)) {
    res.status(429).json({ ok: false, error: 'Please wait a few minutes before subscribing again.' });
    return;
  }

  const { email, name, consentAccepted, honeypot, cadence } = req.body ?? {};
  if (typeof honeypot === 'string' && honeypot.trim().length > 0) {
    res.status(400).json({ ok: false, error: 'Rejected.' });
    return;
  }

  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()) || email.length > 200) {
    res.status(400).json({ ok: false, error: 'Enter a valid email address.' });
    return;
  }

  if (consentAccepted !== true) {
    res.status(400).json({ ok: false, error: 'Please confirm newsletter consent.' });
    return;
  }

  const allowedCadences = ['sunday_dispatch', 'issue_alerts', 'fiction_drops'];
  const normalizedCadence =
    typeof cadence === 'string' && allowedCadences.includes(cadence) ? cadence : 'sunday_dispatch';

  let externalSynced = false;
  const webhookUrl = process.env.NEWSLETTER_WEBHOOK_URL;
  if (webhookUrl && webhookUrl.startsWith('https://')) {
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (process.env.NEWSLETTER_API_KEY) {
        headers['Authorization'] = `Bearer ${process.env.NEWSLETTER_API_KEY}`;
      }
      const upstream = await fetch(webhookUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          email: email.trim().toLowerCase(),
          name: typeof name === 'string' ? name.trim().slice(0, 120) : '',
          cadence: normalizedCadence,
          source: 'nervy-noise-web',
        }),
      });
      externalSynced = upstream.ok;
    } catch {
      externalSynced = false;
    }
  }

  res.json({ ok: true, externalSynced, cadence: normalizedCadence });
});

// Genuine downloadable PDF generation for Nervy Noise Issues (served as application/pdf)
app.get('/api/issues/:number/pdf', async (req, res) => {
  try {
    const issueNum = Math.max(1, Math.min(999, parseInt(req.params.number, 10) || 1));
    const titleParam = typeof req.query.title === 'string' ? req.query.title.slice(0, 120) : `Issue ${String(issueNum).padStart(2, '0')} — Welcome to Nervy Noise`;
    const themeParam = typeof req.query.theme === 'string' ? req.query.theme.slice(0, 160) : 'The Frequency of Now · Demonstration Inaugural Edition';

    const pdfDoc = await PDFDocument.create();
    pdfDoc.setTitle(`Nervy Noise — ${titleParam}`);
    pdfDoc.setAuthor('Nervy Noise Editorial');
    pdfDoc.setSubject(themeParam);

    const fontBold = await pdfDoc.embedFont(StandardFonts.HelveticaBold);
    const fontSerif = await pdfDoc.embedFont(StandardFonts.TimesRoman);
    const fontSerifItalic = await pdfDoc.embedFont(StandardFonts.TimesRomanItalic);

    const paper = rgb(243 / 255, 237 / 255, 226 / 255); // #F3EDE2
    const ink = rgb(12 / 255, 31 / 255, 30 / 255);      // #0C1F1E
    const muted = rgb(79 / 255, 91 / 255, 88 / 255);    // #4F5B58
    const red = rgb(220 / 255, 51 / 255, 34 / 255);     // #DC3322
    const petrol = rgb(7 / 255, 82 / 255, 76 / 255);    // #07524C
    const mango = rgb(255 / 255, 196 / 255, 91 / 255);  // #FFC45B

    // Page 1: Full-Bleed Petrol Cover with Red Stripe Band (Wordmark: Paper "nervy" + Mango "noise")
    const cover = pdfDoc.addPage([595.28, 841.89]); // A4
    cover.drawRectangle({ x: 0, y: 0, width: 595.28, height: 841.89, color: petrol });
    // Red stripe band across top of petrol cover
    cover.drawRectangle({ x: 0, y: 825, width: 595.28, height: 17, color: red });

    cover.drawText(`ISSUE ${String(issueNum).padStart(2, '0')}  ·  INAUGURAL DIGITAL EDITION`, {
      x: 52,
      y: 770,
      size: 9,
      font: fontBold,
      color: mango,
    });

    // Stacked lowercase masthead (Paper + Mango on Petrol; never red text on petrol)
    cover.drawText('nervy', { x: 52, y: 695, size: 64, font: fontBold, color: paper });
    cover.drawText('noise', { x: 56, y: 636, size: 64, font: fontBold, color: rgb(255 / 255, 196 / 255, 91 / 255) });
    cover.drawText('noise', { x: 52, y: 640, size: 64, font: fontBold, color: mango });

    cover.drawLine({ start: { x: 52, y: 608 }, end: { x: 543, y: 608 }, thickness: 1.5, color: red });

    cover.drawText(titleParam, { x: 52, y: 565, size: 22, font: fontBold, color: paper });
    cover.drawText(themeParam, { x: 52, y: 538, size: 13, font: fontSerifItalic, color: mango });

    const coverIntro = [
      'Nervy Noise is an independent Nigerian digital publication covering culture,',
      'society, technology, entertainment, sports, relationships, and ideas.',
      '',
      'Rooted in Lagos and wired into conversations across the continent and diaspora,',
      'this inaugural demonstration issue brings together our six permanent desks:',
      'The Opinion Desk, Culture Club, The Interface, The Touchline, The Reflection,',
      'and The Verdict.',
    ];
    let yPos = 475;
    for (const line of coverIntro) {
      cover.drawText(line, { x: 52, y: yPos, size: 12, font: fontSerif, color: paper });
      yPos -= 20;
    }

    // Stamp box at bottom
    cover.drawRectangle({
      x: 52,
      y: 64,
      width: 491,
      height: 56,
      borderColor: mango,
      borderWidth: 1,
    });
    cover.drawText('NERVY NOISE PUBLICATION ARCHIVE  ·  BONE & PETROL EDITION', {
      x: 68,
      y: 94,
      size: 9,
      font: fontBold,
      color: mango,
    });
    cover.drawText('Readable online and formatted for offline Android & mobile reading.', {
      x: 68,
      y: 78,
      size: 10,
      font: fontSerif,
      color: paper,
    });

    // Page 2: Paper Background (easy long-form reading & printer-friendly) with Petrol stripe & Ink prose
    const page2 = pdfDoc.addPage([595.28, 841.89]);
    page2.drawRectangle({ x: 0, y: 0, width: 595.28, height: 841.89, color: paper });
    // Petrol stripe band on Paper page
    page2.drawRectangle({ x: 0, y: 829, width: 595.28, height: 13, color: petrol });
    page2.drawText('EDITOR\'S NOTE & CONTENTS', { x: 52, y: 780, size: 10, font: fontBold, color: petrol });
    page2.drawLine({ start: { x: 52, y: 768 }, end: { x: 543, y: 768 }, thickness: 0.75, color: ink });

    page2.drawText('Why We Built a Louder, Sharper Paper', { x: 52, y: 734, size: 22, font: fontBold, color: ink });

    const noteLines = [
      'Most Nigerian digital media asks you to choose between speed and depth. Either',
      'you get a breathless breaking-news feed chasing every timeline flare-up, or a',
      'glossy lifestyle template scrubbed of any real argument. Nervy Noise exists in',
      'the space between those two habits.',
      '',
      'We wanted a home for essays that sound like an honest late-night argument in',
      'Yaba, reported features that trace how infrastructure and ambition actually meet,',
      'sports writing that respects tactics as much as folklore, and cultural criticism',
      'willing to score the work plainly.',
      '',
      'The echo in our mark is deliberate: an idea worth printing should keep',
      'reverberating after you close the tab.',
    ];
    let y2 = 696;
    for (const line of noteLines) {
      page2.drawText(line, { x: 52, y: y2, size: 12, font: fontSerif, color: ink });
      y2 -= 19;
    }

    page2.drawText('IN THIS ISSUE', { x: 52, y: 420, size: 10, font: fontBold, color: petrol });
    page2.drawLine({ start: { x: 52, y: 408 }, end: { x: 543, y: 408 }, thickness: 0.75, color: ink });

    const tocItems = [
      '01. THE OPINION DESK — The Myth of the Patience Economy in Lagos',
      '02. CULTURE CLUB — Inside the Bedroom Studios Redrawing Afrobeats',
      '03. THE INTERFACE — Why Hardware Tinkering in Yaba Outlasts Hype Cycles',
      '04. THE TOUCHLINE — Floodlights Over Surulere: Street Football\'s New Economy',
      '05. THE REFLECTION — Notes on Leaving the Group Chat Without Leaving the City',
      '06. THE VERDICT & RANKINGS — Critical Scores & Cultural Lists',
    ];
    let yToc = 380;
    for (const item of tocItems) {
      page2.drawText(item, { x: 52, y: yToc, size: 11, font: fontBold, color: ink });
      yToc -= 28;
    }

    page2.drawText(`Nervy Noise · Issue ${String(issueNum).padStart(2, '0')} · Page 2`, {
      x: 52,
      y: 44,
      size: 9,
      font: fontSerif,
      color: muted,
    });

    const pdfBytes = await pdfDoc.save();
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename="nervy-noise-issue-${String(issueNum).padStart(2, '0')}.pdf"`
    );
    res.send(Buffer.from(pdfBytes));
  } catch (err) {
    console.error('PDF generation failed:', err);
    res.status(500).json({ error: 'Unable to generate issue PDF.' });
  }
});

// RSS 2.0 Feed
app.get('/rss.xml', (req, res) => {
  const baseUrl = getBaseUrl(req);
  const now = new Date().toUTCString();
  const demoFeedItems = [
    {
      title: 'The Myth of the Patience Economy in Lagos',
      slug: 'the-myth-of-the-patience-economy-in-lagos',
      dept: 'The Opinion Desk',
      summary: 'Why endurance is treated as a civic virtue when infrastructure fails, and what happens when a generation stops applauding survival.',
    },
    {
      title: 'Inside the Bedroom Studios Redrawing Afrobeats',
      slug: 'inside-the-bedroom-studios-redrawing-afrobeats',
      dept: 'Culture Club',
      summary: 'Away from major-label rollouts, a quieter cohort of producers in Surulere and Gbagada is rebuilding percussion from scratch.',
    },
    {
      title: 'Why Hardware Tinkering in Yaba Outlasts Hype Cycles',
      slug: 'why-hardware-tinkering-in-yaba-outlasts-hype-cycles',
      dept: 'The Interface',
      summary: 'Between power-grid improvisation and solar inverters, Nigerian engineers are solving physical constraints software cannot patch.',
    },
    {
      title: 'Floodlights Over Surulere: Street Football’s New Economy',
      slug: 'floodlights-over-surulere-street-footballs-new-economy',
      dept: 'The Touchline',
      summary: 'How five-a-side turf leagues and neighborhood bragging rights became Lagos’s fiercest weekly sporting theater.',
    },
  ];

  const itemsXml = demoFeedItems
    .map(
      (item) => `
    <item>
      <title>${escapeXml(item.title)}</title>
      <link>${baseUrl}/stories/${item.slug}</link>
      <guid>${baseUrl}/stories/${item.slug}</guid>
      <category>${escapeXml(item.dept)}</category>
      <description>${escapeXml(item.summary)}</description>
      <pubDate>${now}</pubDate>
    </item>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8" ?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>Nervy Noise</title>
    <link>${baseUrl}</link>
    <description>Independent Nigerian digital publication covering culture, society, technology, sports, and ideas.</description>
    <language>en-ng</language>
    <lastBuildDate>${now}</lastBuildDate>
    <atom:link href="${baseUrl}/rss.xml" rel="self" type="application/rss+xml" />
    ${itemsXml}
  </channel>
</rss>`;

  res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8');
  res.send(xml);
});

// XML Sitemap
app.get('/sitemap.xml', (req, res) => {
  const baseUrl = getBaseUrl(req);
  const staticRoutes = [
    '/',
    '/stories',
    '/issues',
    '/issues/1',
    '/issues/1/read',
    '/departments',
    '/series',
    '/opinion-desk',
    '/culture-club',
    '/the-interface',
    '/the-touchline',
    '/the-reflection',
    '/the-verdict',
    '/contributors',
    '/dispatch',
    '/about',
    '/manifesto',
    '/submit',
    '/mailroom',
    '/contact',
    '/policies',
    '/search',
  ];

  const urls = staticRoutes
    .map(
      (route) => `
  <url>
    <loc>${baseUrl}${route}</loc>
    <changefreq>${route === '/' || route === '/stories' ? 'daily' : 'weekly'}</changefreq>
    <priority>${route === '/' ? '1.0' : '0.8'}</priority>
  </url>`
    )
    .join('');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls}
</urlset>`;

  res.setHeader('Content-Type', 'application/xml; charset=utf-8');
  res.send(xml);
});

app.get('/robots.txt', (req, res) => {
  const baseUrl = getBaseUrl(req);
  res.setHeader('Content-Type', 'text/plain; charset=utf-8');
  res.send(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /editor\nSitemap: ${baseUrl}/sitemap.xml\n`);
});

async function startServer() {
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir, { maxAge: '7d' }));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Nervy Noise server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
