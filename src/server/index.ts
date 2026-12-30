import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import session from 'express-session';
import helmet from 'helmet';
import bcrypt from 'bcryptjs';
import { EventEmitter } from 'node:events';
import crypto from 'node:crypto';
import { resolve } from 'node:path';
import { existsSync, readFileSync } from 'node:fs';
import { z } from 'zod';
import { db } from './db.js';

declare module 'express-session' {
  interface SessionData {
    admin?: boolean;
    userId?: number;
  }
}

const app = express();
const port = Number(process.env.PORT ?? 3000);
const production = process.env.NODE_ENV === 'production';
const eventBus = new EventEmitter();

app.use((req, res, next) => {
  if (req.method === 'GET' && !req.path.startsWith('/api/')) {
    const ip = (req.headers['x-forwarded-for'] as string)?.split(',')[0]?.trim() || req.socket.remoteAddress || 'unknown';
    const day = new Date().toISOString().slice(0, 10);
    db.prepare(`INSERT OR IGNORE INTO page_views (ip, day) VALUES (?, ?)`).run(ip, day).catch(() => {});
  }
  next();
});

if (production && !process.env.SESSION_SECRET) {
  throw new Error('SESSION_SECRET est requis en production.');
}
if (production && !process.env.ADMIN_PASSWORD_HASH) {
  throw new Error('ADMIN_PASSWORD_HASH est requis en production.');
}

const passwordHash =
  process.env.ADMIN_PASSWORD_HASH ??
  bcrypt.hashSync(process.env.ADMIN_PASSWORD ?? 'masterempire', 12);

app.use(helmet({ contentSecurityPolicy: false }));
app.use(express.json({ limit: '20kb' }));
app.use(
  session({
    secret: process.env.SESSION_SECRET ?? 'developpement-local-master-empire',
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: production,
      maxAge: 8 * 60 * 60 * 1000
    }
  })
);

const adminSecret = process.env.SESSION_SECRET ?? 'developpement-local-master-empire';
const adminToken = (value = 'admin') => crypto.createHmac('sha256', adminSecret).update(value).digest('hex');
const getCookie = (req: Request, name: string) => {
  const raw = req.headers.cookie ?? '';
  const match = raw.split(';').map((p) => p.trim()).find((p) => p.startsWith(`${name}=`));
  return match ? decodeURIComponent(match.slice(name.length + 1)) : '';
};

const requireAdmin = (req: Request, res: Response, next: NextFunction) => {
  if (getCookie(req, 'admin_token') !== adminToken()) return res.status(401).json({ error: 'Authentification requise.' });
  next();
};

const requireUser = (req: Request, res: Response, next: NextFunction) => {
  if (!getUserId(req)) return res.status(401).json({ error: 'Connexion requise.' });
  next();
};
const getUserId = (req: Request): number | null => {
  const raw = getCookie(req, 'user_token');
  const n = Number(raw);
  return Number.isInteger(n) && n > 0 ? n : null;
};

const registrationSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(8).max(25),
  email: z.union([z.string().trim().email().max(160), z.literal('')]),
  itemType: z.enum(['formation', 'service']),
  itemId: z.coerce.number().int().positive().nullable(),
  itemTitle: z.string().trim().min(2).max(160),
  currentLevel: z.string().trim().max(100).optional().default('Non précisé'),
  preferredSchedule: z.string().trim().max(120).optional().default('À discuter'),
  totalAmount: z.string().trim().min(1).max(50).default('0'),
  amountPaid: z.string().trim().min(1).max(50).default('0'),
  amountRemaining: z.string().trim().min(1).max(50).default('0'),
  paymentStatus: z.enum(['impayé', 'partiel', 'complet']).default('impayé')
});

const accountSchema = z.object({
  fullName: z.string().trim().min(2).max(100),
  phone: z.string().trim().min(8).max(25),
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(72)
});

const accountLoginSchema = z.object({
  email: z.string().trim().email().max(160),
  password: z.string().min(8).max(72)
});

type AccountDbUser = {
  id: number;
  full_name: string;
  phone: string;
  email: string;
  status?: 'actif' | 'suspendu';
};

type RegistrationRow = {
  id: number;
  full_name: string;
  phone: string;
  email: string;
  item_type: string;
  item_title: string;
  total_amount: string;
  amount_paid: string;
  amount_remaining: string;
  payment_status: string;
};

function serializeAccountUser(user: AccountDbUser) {
  return {
    id: user.id,
    fullName: user.full_name,
    phone: user.phone,
    email: user.email
  };
}

const userStatusSchema = z.object({
  status: z.enum(['actif', 'suspendu'])
});

const messageSchema = z.object({
  message: z.string().trim().min(1).max(2000),
  fileUrl: z.string().trim().url().optional().nullable()
});

const announcementSchema = z.object({
  title: z.string().trim().min(2).max(160),
  message: z.string().trim().min(5).max(2000),
  kind: z.enum(['nouvelle', 'offre', 'formation', 'urgent'])
});

const groupSchema = z.object({
  title: z.string().trim().min(2).max(160),
  description: z.string().trim().min(5).max(500),
  itemTitle: z.string().trim().max(160).nullable()
});

type RegistrationData = z.infer<typeof registrationSchema>;

async function sendWhatsAppRegistrationNotification(data: RegistrationData) {
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  if (!accessToken || !phoneNumberId) {
    return { sent: false, reason: 'Configuration WhatsApp incomplète.' };
  }

  const recipient = process.env.WHATSAPP_ADMIN_PHONE ?? '243995014865';
  const templateName = process.env.WHATSAPP_TEMPLATE_NAME ?? 'registration_notification';
  const templateLanguage = process.env.WHATSAPP_TEMPLATE_LANGUAGE ?? 'fr';
  const apiVersion = process.env.WHATSAPP_API_VERSION ?? 'v22.0';
  const parameters = [
    data.fullName,
    data.itemTitle,
    data.phone,
    data.email,
    data.currentLevel,
    data.preferredSchedule
  ];

  try {
    const response = await fetch(
      `https://graph.facebook.com/${apiVersion}/${phoneNumberId}/messages`,
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          messaging_product: 'whatsapp',
          to: recipient,
          type: 'template',
          template: {
            name: templateName,
            language: { code: templateLanguage },
            components: [{
              type: 'body',
              parameters: parameters.map((text) => ({ type: 'text', text }))
            }]
          }
        })
      }
    );

    if (!response.ok) {
      const body = await response.text();
      throw new Error(`WhatsApp API HTTP ${response.status}: ${body}`);
    }
    return { sent: true };
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Erreur inconnue.';
    console.error('Notification WhatsApp impossible:', message);
    return { sent: false, reason: message };
  }
}

const catalogSchema = z.object({
  type: z.enum(['formation', 'service']),
  category: z.string().trim().min(2).max(80),
  title: z.string().trim().min(2).max(160),
  shortDescription: z.string().trim().min(10).max(280),
  details: z.string().trim().min(10).max(2000),
  duration: z.string().trim().max(80).nullable(),
  level: z.string().trim().max(80).nullable(),
  price: z.string().trim().max(80).nullable(),
  active: z.boolean()
});

app.get('/api/catalog', async (req, res) => {
  const type = req.query.type;
  const sql =
    type === 'formation' || type === 'service'
      ? 'SELECT * FROM catalog_items WHERE active = 1 AND type = ? ORDER BY category, title'
      : 'SELECT * FROM catalog_items WHERE active = 1 ORDER BY type, category, title';
  const rows = type === 'formation' || type === 'service'
    ? await db.prepare(sql).all(type)
    : await db.prepare(sql).all();
  res.json(rows);
});

app.post('/api/registrations', async (req, res) => {
  const parsed = registrationSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Veuillez vérifier les informations du formulaire.', details: parsed.error.flatten() });
  }
  const data = parsed.data;
  const item = data.itemId
    ? await db.prepare('SELECT id, title, type FROM catalog_items WHERE id = ? AND active = 1').get(data.itemId) as
        | { id: number; title: string; type: string }
        | undefined
    : undefined;
  if (data.itemId && (!item || item.type !== data.itemType || item.title !== data.itemTitle)) {
    return res.status(400).json({ error: 'La formation ou le service sélectionné est invalide.' });
  }

  const totalAmount = data.totalAmount || '0';
  const amountPaid = data.amountPaid || '0';
  const totalNum = Number(totalAmount.replace(/[^0-9.,]/g, '').replace(',', '.')) || 0;
  const paidNum = Number(amountPaid.replace(/[^0-9.,]/g, '').replace(',', '.')) || 0;
  const amountRemaining = Math.max(0, totalNum - paidNum).toFixed(2);

  const paymentStatus = paidNum <= 0
    ? 'impaye'
    : paidNum >= totalNum
      ? 'complet'
      : 'partiel';

  const result = await db.prepare(`
    INSERT INTO registrations
      (full_name, phone, email, item_type, item_id, item_title, current_level, preferred_schedule,
       total_amount, amount_paid, amount_remaining, payment_status, user_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    data.fullName, data.phone, data.email, data.itemType, data.itemId,
    data.itemTitle, data.currentLevel, data.preferredSchedule,
    totalAmount, amountPaid, amountRemaining, paymentStatus, null
  );
  const registrationId = Number(result.lastInsertRowid);
  eventBus.emit('change', 'registration');
  const whatsappNotification = await sendWhatsAppRegistrationNotification(data);
  res.status(201).json({
    id: registrationId,
    totalAmount,
    amountPaid,
    amountRemaining,
    paymentStatus,
    whatsappNotification: whatsappNotification.sent ? 'sent' : 'failed'
  });
});

app.get('/api/registrations/recent', async (_req, res) => {
  const rows = await db.prepare(`
    SELECT id, full_name, phone, email, item_type, item_title, current_level, preferred_schedule,
           total_amount, amount_paid, amount_remaining, payment_status, invoice_number, invoice_generated_at, status, created_at
    FROM registrations
    ORDER BY created_at DESC
    LIMIT 50
  `).all();
  res.json(rows);
});

app.post('/api/invoices', async (req, res) => {
  const { registrationId } = req.body;
  if (!registrationId) {
    return res.status(400).json({ error: 'Identifiant d’inscription requis.' });
  }
  const registration = await db.prepare(`
    SELECT id, full_name, phone, email, item_type, item_title, total_amount, amount_paid, amount_remaining, payment_status
    FROM registrations WHERE id = ?
  `).get(registrationId) as RegistrationRow;
  if (!registration) {
    return res.status(404).json({ error: 'Inscription introuvable.' });
  }

  const invoiceNumber = `ME-${String(registration.id).padStart(6, '0')}-${Date.now().toString(36).toUpperCase()}`;
  const now = new Date().toISOString();

  await db.batch([
    {
      sql: `INSERT INTO invoices
        (registration_id, invoice_number, client_name, client_phone, client_email, item_title, item_type,
         total_amount, amount_paid, amount_remaining, payment_status, generated_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        registration.id, invoiceNumber, registration.full_name, registration.phone, registration.email,
        registration.item_title, registration.item_type, registration.total_amount,
        registration.amount_paid, registration.amount_remaining, registration.payment_status, now
      ]
    },
    {
      sql: `UPDATE registrations SET invoice_number = ?, invoice_generated_at = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?`,
      args: [invoiceNumber, now, registration.id]
    }
  ]);
  eventBus.emit('change', 'registration');
  res.status(201).json({ invoiceNumber, registrationId: Number(registration.id) });
});

app.get('/api/invoices', async (_req, res) => {
  const rows = await db.prepare(`
    SELECT i.id, i.registration_id, i.invoice_number, i.client_name, i.client_phone, i.client_email,
           i.item_title, i.item_type, i.total_amount, i.amount_paid, i.amount_remaining,
           i.payment_status, i.generated_at
    FROM invoices i
    ORDER BY i.generated_at DESC
  `).all();
  res.json(rows);
});


app.post('/api/account/signup', async (req, res) => {
  const parsed = accountSchema.safeParse(req.body);
  if (!parsed.success) {
    return res.status(400).json({ error: 'Veuillez vérifier les informations du compte.', details: parsed.error.flatten() });
  }
  const data = parsed.data;
  const email = data.email.toLowerCase();
  if (await db.prepare('SELECT id FROM users WHERE email = ?').get(email)) {
    return res.status(409).json({ error: 'Un compte existe déjà avec cette adresse e-mail.' });
  }
  const passwordHash = await bcrypt.hash(data.password, 12);
  const result = await db.prepare(`
    INSERT INTO users (full_name, phone, email, password_hash)
    VALUES (?, ?, ?, ?)
  `).run(data.fullName, data.phone, email, passwordHash);
  const userId = Number(result.lastInsertRowid);
  const secure = process.env.NODE_ENV === 'production';
  res.setHeader('Set-Cookie', `user_token=${userId}; Path=/; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}; Max-Age=2592000`);
  res.status(201).json({
    authenticated: true,
    user: { id: userId, fullName: data.fullName, phone: data.phone, email }
  });
});

app.post('/api/account/login', async (req, res) => {
  const parsed = accountLoginSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'E-mail ou mot de passe invalide.' });
  const user = await db.prepare(`
    SELECT id, full_name, phone, email, password_hash, status
    FROM users WHERE email = ?
  `).get(parsed.data.email.toLowerCase()) as
    | (AccountDbUser & { password_hash: string; status: 'actif' | 'suspendu' })
    | undefined;
  if (!user || user.status !== 'actif' || !(await bcrypt.compare(parsed.data.password, user.password_hash))) {
    return res.status(401).json({ error: 'E-mail ou mot de passe incorrect.' });
  }
  const secure = process.env.NODE_ENV === 'production';
  res.setHeader('Set-Cookie', `user_token=${user.id}; Path=/; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}; Max-Age=2592000`);
  res.json({
    authenticated: true,
    user: serializeAccountUser(user)
  });
});

app.post('/api/account/logout', requireUser, (req, res) => {
  res.setHeader('Set-Cookie', 'user_token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
  res.json({ authenticated: false });
});

app.get('/api/account/me', requireUser, async (req, res) => {
  const user = await db.prepare(`
    SELECT id, full_name, phone, email
    FROM users WHERE id = ?
  `).get(getUserId(req)) as
    | AccountDbUser
    | undefined;
  if (!user) return res.status(401).json({ error: 'Compte introuvable.' });
  res.json({
    authenticated: true,
    user: serializeAccountUser(user)
  });
});

app.get('/api/account/registrations', requireUser, async (req, res) => {
  const rows = await db.prepare(`
    SELECT id, item_type, item_title, current_level, preferred_schedule, status, created_at
    FROM registrations WHERE user_id = ? ORDER BY created_at DESC
  `).all(getUserId(req));
  res.json(rows);
});

app.get('/api/account/announcements', requireUser, async (req, res) => {
  const rows = await db.prepare(`
    SELECT a.id, a.title, a.message, a.kind, a.created_at,
      CASE WHEN ar.user_id IS NULL THEN 0 ELSE 1 END AS is_read
    FROM announcements a
    LEFT JOIN announcement_reads ar
      ON ar.announcement_id = a.id AND ar.user_id = ?
    ORDER BY a.created_at DESC
  `).all(getUserId(req));
  res.json(rows);
});

app.post('/api/account/announcements/:id/read', requireUser, async (req, res) => {
  await db.prepare(`
    INSERT OR IGNORE INTO announcement_reads (user_id, announcement_id)
    VALUES (?, ?)
  `).run(getUserId(req), Number(req.params.id));
  res.json({ read: true });
});

app.get('/api/account/groups', requireUser, async (req, res) => {
  const rows = await db.prepare(`
    SELECT g.id, g.title, g.description, g.item_title, g.created_at,
      (SELECT COUNT(*) FROM group_members WHERE group_id = g.id) AS member_count
    FROM community_groups g
    JOIN group_members gm ON gm.group_id = g.id
    WHERE gm.user_id = ?
    ORDER BY g.created_at DESC
  `).all(getUserId(req));
  res.json(rows);
});

app.get('/api/account/groups/:id/messages', requireUser, async (req, res) => {
  const groupId = Number(req.params.id);
  const member = await db.prepare(`
    SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?
  `).get(groupId, getUserId(req));
  if (!member) return res.status(403).json({ error: 'Vous ne faites pas partie de ce groupe.' });
  const rows = await db.prepare(`
    SELECT gm.id, gm.sender_type, gm.message, gm.created_at,
      u.full_name AS user_name
    FROM group_messages gm
    LEFT JOIN users u ON u.id = gm.user_id
    WHERE gm.group_id = ? ORDER BY gm.created_at ASC
  `).all(groupId);
  res.json(rows);
});

app.post('/api/account/groups/:id/messages', requireUser, async (req, res) => {
  const parsed = messageSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Veuillez écrire un message.' });
  const groupId = Number(req.params.id);
  const member = await db.prepare(`
    SELECT 1 FROM group_members WHERE group_id = ? AND user_id = ?
  `).get(groupId, getUserId(req));
  if (!member) return res.status(403).json({ error: 'Vous ne faites pas partie de ce groupe.' });
  const result = await db.prepare(`
    INSERT INTO group_messages (group_id, user_id, sender_type, message)
    VALUES (?, ?, 'user', ?)
  `).run(groupId, getUserId(req), parsed.data.message);
  eventBus.emit('change', 'group');
  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

app.get('/api/account/messages', requireUser, async (req, res) => {
  const rows = await db.prepare(`
    SELECT id, sender, message, created_at
    FROM messages WHERE user_id = ? ORDER BY created_at ASC
  `).all(getUserId(req));
  res.json(rows);
});

app.post('/api/account/messages', requireUser, async (req, res) => {
  const parsed = messageSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Veuillez écrire un message.' });
  const result = await db.prepare(`
    INSERT INTO messages (user_id, sender, message, file_url) VALUES (?, 'user', ?, ?)
  `).run(getUserId(req), parsed.data.message, parsed.data.fileUrl ?? null);
  eventBus.emit('change', 'chat');
  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

app.post('/api/account/messages/read', requireUser, async (req, res) => {
  const userId = getUserId(req);
  const rows = await db.prepare(`SELECT id FROM messages WHERE user_id = ? AND sender = 'admin'`).all(userId) as { id: number }[];
  for (const row of rows) {
    await db.prepare(`INSERT OR IGNORE INTO message_reads (user_id, message_id) VALUES (?, ?)`).run(userId, row.id);
  }
  res.json({ ok: true });
});

app.get('/api/account/unread-count', requireUser, async (req, res) => {
  const [msgResult, annResult] = await Promise.all([
    db.prepare(`SELECT COUNT(*) AS count FROM messages m WHERE m.user_id = ? AND m.sender = 'admin' AND NOT EXISTS (SELECT 1 FROM message_reads r WHERE r.user_id = ? AND r.message_id = m.id)`).all(getUserId(req), getUserId(req)),
    db.prepare(`SELECT COUNT(*) AS count FROM announcements a LEFT JOIN announcement_reads ar ON ar.announcement_id = a.id AND ar.user_id = ? WHERE ar.user_id IS NULL`).all(getUserId(req))
  ]);
  const msgCount = (msgResult as { count: number }[])[0].count;
  const annCount = (annResult as { count: number }[])[0].count;
  res.json({ messages: msgCount, announcements: annCount });
});

app.post('/api/admin/login', async (req, res) => {
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  if (password.length < 8 || !(await bcrypt.compare(password, passwordHash))) {
    return res.status(401).json({ error: 'Identifiants incorrects.' });
  }
  const secure = process.env.NODE_ENV === 'production';
  res.setHeader('Set-Cookie', `admin_token=${adminToken()}; Path=/; HttpOnly; SameSite=Lax${secure ? '; Secure' : ''}; Max-Age=28800`);
  res.json({ authenticated: true });
});

app.post('/api/admin/logout', requireAdmin, (req, res) => {
  res.setHeader('Set-Cookie', 'admin_token=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0');
  res.json({ authenticated: false });
});

app.get('/api/admin/me', requireAdmin, (_req, res) => res.json({ authenticated: true }));

app.get('/api/admin/visitors', requireAdmin, async (_req, res) => {
  const total = await db.prepare(`SELECT COUNT(DISTINCT ip) AS count FROM page_views`).get() as { count: number };
  const today = await db.prepare(`SELECT COUNT(DISTINCT ip) AS count FROM page_views WHERE day = ?`).get(new Date().toISOString().slice(0, 10)) as { count: number };
  res.json({ total: total.count, today: today.count });
});

app.get('/api/admin/users', requireAdmin, async (_req, res) => {
  const rows = await db.prepare(`
    SELECT u.id, u.full_name, u.phone, u.email, u.status, u.created_at,
      (SELECT COUNT(*) FROM registrations WHERE user_id = u.id) AS registration_count,
      (SELECT COUNT(*) FROM messages WHERE user_id = u.id) AS message_count,
      (SELECT COUNT(*) FROM group_members WHERE user_id = u.id) AS group_count
    FROM users u ORDER BY u.created_at DESC
  `).all();
  res.json(rows);
});

app.get('/api/admin/users/:id', requireAdmin, async (req, res) => {
  const user = await db.prepare(`
    SELECT u.id, u.full_name, u.phone, u.email, u.status, u.created_at,
      (SELECT COUNT(*) FROM registrations WHERE user_id = u.id) AS registration_count,
      (SELECT COUNT(*) FROM messages WHERE user_id = u.id) AS message_count,
      (SELECT COUNT(*) FROM group_members WHERE user_id = u.id) AS group_count
    FROM users u WHERE u.id = ?
  `).get(Number(req.params.id));
  if (!user) return res.status(404).json({ error: 'Utilisateur introuvable.' });
  const registrations = await db.prepare(`
    SELECT id, item_title, item_type, status, created_at
    FROM registrations WHERE user_id = ? ORDER BY created_at DESC
  `).all(Number(req.params.id));
  res.json({ user, registrations });
});

app.patch('/api/admin/users/:id/status', requireAdmin, async (req, res) => {
  const parsed = userStatusSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Statut utilisateur invalide.' });
  const result = await db.prepare(`
    UPDATE users SET status=?, updated_at=CURRENT_TIMESTAMP WHERE id=?
  `).run(parsed.data.status, Number(req.params.id));
  if (result.changes === 0) return res.status(404).json({ error: 'Utilisateur introuvable.' });
  eventBus.emit('change', 'user');
  res.json({ updated: true });
});

app.delete('/api/admin/users/:id', requireAdmin, async (req, res) => {
  const userId = Number(req.params.id);
  const user = await db.prepare('SELECT id FROM users WHERE id = ?').get(userId);
  if (!user) return res.status(404).json({ error: 'Utilisateur introuvable.' });
  await db.batch([
    { sql: 'DELETE FROM messages WHERE user_id = ?', args: [userId] },
    { sql: 'DELETE FROM announcement_reads WHERE user_id = ?', args: [userId] },
    { sql: 'DELETE FROM group_members WHERE user_id = ?', args: [userId] },
    { sql: 'DELETE FROM users WHERE id = ?', args: [userId] }
  ]);
  eventBus.emit('change', 'user');
  res.json({ deleted: true });
});

app.get('/api/admin/registrations', requireAdmin, async (req, res) => {
  const item = typeof req.query.item === 'string' ? req.query.item : '';
  const status = typeof req.query.status === 'string' ? req.query.status : '';
  let sql = 'SELECT * FROM registrations WHERE 1 = 1';
  const params: string[] = [];
  if (item) {
    sql += ' AND item_title = ?';
    params.push(item);
  }
  if (status) {
    sql += ' AND status = ?';
    params.push(status);
  }
  sql += ' ORDER BY created_at DESC';
  res.json(await db.prepare(sql).all(...params));
});

app.get('/api/admin/chat/users', requireAdmin, async (_req, res) => {
  const rows = await db.prepare(`
    SELECT u.id, u.full_name, u.phone, u.email,
      (SELECT message FROM messages WHERE user_id = u.id ORDER BY created_at DESC LIMIT 1) AS last_message,
      (SELECT created_at FROM messages WHERE user_id = u.id ORDER BY created_at DESC LIMIT 1) AS last_message_at
    FROM users u
    ORDER BY last_message_at DESC NULLS LAST, u.created_at DESC
  `).all();
  res.json(rows);
});

app.get('/api/admin/announcements', requireAdmin, async (_req, res) => {
  res.json(await db.prepare(`
    SELECT id, title, message, kind, created_at
    FROM announcements ORDER BY created_at DESC
  `).all());
});

app.post('/api/admin/announcements', requireAdmin, async (req, res) => {
  const parsed = announcementSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Annonce invalide.', details: parsed.error.flatten() });
  const result = await db.prepare(`
    INSERT INTO announcements (title, message, kind) VALUES (?, ?, ?)
  `).run(parsed.data.title, parsed.data.message, parsed.data.kind);
  eventBus.emit('change', 'announcement');
  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

app.delete('/api/admin/announcements/:id', requireAdmin, async (req, res) => {
  const result = await db.prepare('DELETE FROM announcements WHERE id = ?').run(Number(req.params.id));
  if (result.changes === 0) return res.status(404).json({ error: 'Annonce introuvable.' });
  eventBus.emit('change', 'announcement');
  res.json({ deleted: true });
});

app.get('/api/admin/groups', requireAdmin, async (_req, res) => {
  res.json(await db.prepare(`
    SELECT g.id, g.title, g.description, g.item_title, g.created_at,
      (SELECT COUNT(*) FROM group_members WHERE group_id = g.id) AS member_count
    FROM community_groups g ORDER BY g.created_at DESC
  `).all());
});

app.post('/api/admin/groups', requireAdmin, async (req, res) => {
  const parsed = groupSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Groupe invalide.', details: parsed.error.flatten() });
  const result = await db.prepare(`
    INSERT INTO community_groups (title, description, item_title)
    VALUES (?, ?, ?)
  `).run(parsed.data.title, parsed.data.description, parsed.data.itemTitle);
  const groupId = Number(result.lastInsertRowid);
  if (parsed.data.itemTitle) {
    await db.prepare(`
      INSERT OR IGNORE INTO group_members (group_id, user_id)
      SELECT ?, user_id FROM registrations
      WHERE item_title = ? AND user_id IS NOT NULL
    `).run(groupId, parsed.data.itemTitle);
  }
  eventBus.emit('change', 'group');
  res.status(201).json({ id: groupId });
});

app.delete('/api/admin/groups/:id', requireAdmin, async (req, res) => {
  const result = await db.prepare('DELETE FROM community_groups WHERE id = ?').run(Number(req.params.id));
  if (result.changes === 0) return res.status(404).json({ error: 'Groupe introuvable.' });
  eventBus.emit('change', 'group');
  res.json({ deleted: true });
});

app.get('/api/admin/groups/:id/messages', requireAdmin, async (req, res) => {
  const rows = await db.prepare(`
    SELECT gm.id, gm.sender_type, gm.message, gm.created_at,
      u.full_name AS user_name
    FROM group_messages gm
    LEFT JOIN users u ON u.id = gm.user_id
    WHERE gm.group_id = ? ORDER BY gm.created_at ASC
  `).all(Number(req.params.id));
  res.json(rows);
});

app.post('/api/admin/groups/:id/messages', requireAdmin, async (req, res) => {
  const parsed = messageSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Veuillez écrire un message.' });
  const groupId = Number(req.params.id);
  if (!await db.prepare('SELECT id FROM community_groups WHERE id = ?').get(groupId)) {
    return res.status(404).json({ error: 'Groupe introuvable.' });
  }
  const result = await db.prepare(`
    INSERT INTO group_messages (group_id, sender_type, message)
    VALUES (?, 'admin', ?)
  `).run(groupId, parsed.data.message);
  eventBus.emit('change', 'group');
  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

app.get('/api/admin/chat/:userId', requireAdmin, async (req, res) => {
  const rows = await db.prepare(`
    SELECT id, sender, message, file_url, created_at
    FROM messages WHERE user_id = ? ORDER BY created_at ASC
  `).all(Number(req.params.userId));
  res.json(rows);
});

app.post('/api/admin/chat/:userId', requireAdmin, async (req, res) => {
  const parsed = messageSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Veuillez écrire un message.' });
  const userId = Number(req.params.userId);
  if (!await db.prepare('SELECT id FROM users WHERE id = ?').get(userId)) {
    return res.status(404).json({ error: 'Utilisateur introuvable.' });
  }
  const result = await db.prepare(`
    INSERT INTO messages (user_id, sender, message, file_url) VALUES (?, 'admin', ?, ?)
  `).run(userId, parsed.data.message, parsed.data.fileUrl ?? null);
  eventBus.emit('change', 'chat');
  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

app.patch('/api/admin/registrations/:id/status', requireAdmin, async (req, res) => {
  const parsed = z.object({ status: z.enum(['nouveau', 'contacté', 'confirmé', 'annulé']) }).safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Statut invalide.' });
  await db.prepare("UPDATE registrations SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?")
    .run(parsed.data.status, Number(req.params.id));
  eventBus.emit('change', 'registration');
  res.json({ updated: true });
});

app.delete('/api/admin/registrations/:id', requireAdmin, async (req, res) => {
  const result = await db.prepare('DELETE FROM registrations WHERE id = ?').run(Number(req.params.id));
  if (result.changes === 0) return res.status(404).json({ error: 'Inscription introuvable.' });
  eventBus.emit('change', 'registration');
  res.json({ deleted: true });
});

app.get('/api/admin/export.csv', requireAdmin, async (_req, res) => {
  const rows = await db.prepare('SELECT * FROM registrations ORDER BY created_at DESC').all() as Record<string, unknown>[];
  const columns = ['id', 'full_name', 'phone', 'email', 'item_type', 'item_title', 'current_level', 'preferred_schedule', 'status', 'created_at'];
  const escape = (value: unknown) => `"${String(value ?? '').replaceAll('"', '""')}"`;
  const csv = [columns.join(','), ...rows.map((row) => columns.map((column) => escape(row[column])).join(','))].join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', 'attachment; filename="master-empire-inscriptions.csv"');
  res.send(`\uFEFF${csv}`);
});

app.get('/api/admin/catalog', requireAdmin, async (_req, res) => {
  res.json(await db.prepare('SELECT * FROM catalog_items ORDER BY type, category, title').all());
});

app.post('/api/admin/catalog', requireAdmin, async (req, res) => {
  const parsed = catalogSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Catalogue invalide.', details: parsed.error.flatten() });
  const d = parsed.data;
  const result = await db.prepare(`
    INSERT INTO catalog_items
      (type, category, title, short_description, details, duration, level, price, active)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(d.type, d.category, d.title, d.shortDescription, d.details, d.duration, d.level, d.price, d.active ? 1 : 0);
  eventBus.emit('change', 'catalog');
  res.status(201).json({ id: Number(result.lastInsertRowid) });
});

app.put('/api/admin/catalog/:id', requireAdmin, async (req, res) => {
  const parsed = catalogSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: 'Catalogue invalide.' });
  const d = parsed.data;
  await db.prepare(`
    UPDATE catalog_items SET type=?, category=?, title=?, short_description=?, details=?,
      duration=?, level=?, price=?, active=?, updated_at=CURRENT_TIMESTAMP WHERE id=?
  `).run(d.type, d.category, d.title, d.shortDescription, d.details, d.duration, d.level, d.price, d.active ? 1 : 0, Number(req.params.id));
  eventBus.emit('change', 'catalog');
  res.json({ updated: true });
});

app.delete('/api/admin/catalog/:id', requireAdmin, async (req, res) => {
  await db.prepare('DELETE FROM catalog_items WHERE id = ?').run(Number(req.params.id));
  eventBus.emit('change', 'catalog');
  res.json({ deleted: true });
});

app.get('/api/admin/events', requireAdmin, (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();
  res.write('data: connected\n\n');
  const listener = (kind: string) => res.write(`data: ${kind}\n\n`);
  eventBus.on('change', listener);
  req.on('close', () => eventBus.off('change', listener));
});

app.use('/api', (_req, res) => res.status(404).json({ error: 'Route API introuvable.' }));

const distDir = resolve(process.cwd(), 'dist');
if (production && existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.type('html').send(readFileSync(resolve(distDir, 'index.html')));
  });
}

if (!process.env.VERCEL) {
  app.listen(port, () => {
    console.log(`Master Empire API: http://localhost:${port}`);
    if (!production) console.warn('Mode développement: mot de passe admin par défaut "masterempire".');
  });
}

export default app;
