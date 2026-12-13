import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { pool, query } from './db.js';
import { pub, publishJson } from './mqtt_client.js';

export const app = express();
const JWT_SECRET = process.env.JWT_SECRET || 'dev-only-change-me';
const TOKEN_TTL_SEC = 28800;

app.use(helmet());
app.use(cors());
app.use(express.json({ limit: '256kb' }));

/* ---------- Unggah foto bukti evakuasi (mobile) ---------- */
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const uploadsDir = path.join(__dirname, '..', 'uploads');
fs.mkdirSync(uploadsDir, { recursive: true });
const upload = multer({
  storage: multer.diskStorage({
    destination: uploadsDir,
    filename: (_req, file, cb) => {
      const ext = (path.extname(file.originalname || '').toLowerCase().replace(/[^a-z0-9.]/g, '')) || '.jpg';
      cb(null, `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`);
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (String(file.mimetype || '').startsWith('image/')) cb(null, true);
    else cb(new Error('Hanya berkas gambar yang diterima.'));
  },
});
app.use('/uploads', express.static(uploadsDir));
app.post('/api/uploads', auth, (req, res) => {
  upload.single('photo')(req, res, (err) => {
    if (err) return fail(res, 400, 'VALIDATION_ERROR', err.message);
    if (!req.file) return fail(res, 400, 'VALIDATION_ERROR', 'Field photo wajib berupa berkas gambar.');
    const url = `${req.protocol}://${req.get('host')}/uploads/${req.file.filename}`;
    res.status(201).json({ success: true, url, filename: req.file.filename, size: req.file.size });
  });
});

const h = fn => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
const fail = (res, status, error, message) => res.status(status).json({ success: false, error, message });
const iso = () => new Date().toISOString();

/* ---------- Autentikasi JWT & RBAC ---------- */
function auth(req, res, next) {
  const header = req.headers.authorization || '';
  if (!header.startsWith('Bearer ')) return fail(res, 401, 'UNAUTHORIZED', 'Header Authorization Bearer wajib diisi.');
  try {
    req.user = jwt.verify(header.slice(7), JWT_SECRET);
    next();
  } catch {
    fail(res, 401, 'UNAUTHORIZED', 'Token JWT tidak valid atau kedaluwarsa.');
  }
}
const requireRole = role => (req, res, next) =>
  req.user?.role === role ? next() : fail(res, 403, 'FORBIDDEN', `Endpoint ini hanya untuk peran ${role}.`);

/* ---------- Rate limit login sederhana (in-memory) ---------- */
const attempts = new Map();
function loginLimiter(req, res, next) {
  const key = req.ip;
  const now = Date.now();
  const rec = attempts.get(key) || { count: 0, reset: now + 300000 };
  if (now > rec.reset) { rec.count = 0; rec.reset = now + 300000; }
  // ponytail: batas 50/5 menit cukup untuk demo (WebGIS + Android + Postman
  // memakai IP sama). Naikkan ke Redis-based limiter kalau sudah produksi.
  if (rec.count >= 50) return fail(res, 429, 'TOO_MANY_REQUESTS', 'Terlalu banyak percobaan login. Coba lagi 5 menit.');
  rec.count += 1;
  attempts.set(key, rec);
  next();
}

/* ---------- System ---------- */
app.get('/api/health', h(async (_req, res) => {
  let database = 'DISCONNECTED';
  try { await pool.query('SELECT 1'); database = 'CONNECTED'; } catch { /* tetap 503 */ }
  const ok = database === 'CONNECTED' && pub.connected;
  res.status(ok ? 200 : 503).json({
    status: ok ? 'OK' : 'DEGRADED',
    database,
    mqtt_broker: pub.connected ? 'CONNECTED' : 'DISCONNECTED',
    timestamp: iso(),
  });
}));

/* ---------- Auth ---------- */
app.post('/api/auth/login', loginLimiter, h(async (req, res) => {
  const { email, password } = req.body || {};
  if (!email || !password) return fail(res, 400, 'VALIDATION_ERROR', 'email dan password wajib diisi.');
  const { rows } = await query(
    'SELECT user_id, full_name, email, role, phone_number, password_hash FROM users WHERE email = $1 AND is_active = TRUE',
    [email]
  );
  const user = rows[0];
  if (!user || !(await bcrypt.compare(String(password), user.password_hash))) {
    return fail(res, 401, 'UNAUTHORIZED', 'Email atau kata sandi tidak valid.');
  }
  const access_token = jwt.sign({ sub: user.user_id, role: user.role, email: user.email }, JWT_SECRET, { expiresIn: TOKEN_TTL_SEC });
  res.json({
    success: true,
    access_token,
    token_type: 'Bearer',
    expires_in_sec: TOKEN_TTL_SEC,
    user: { user_id: user.user_id, full_name: user.full_name, email: user.email, role: user.role, phone_number: user.phone_number },
  });
}));

app.put('/api/users/fcm-token', auth, h(async (req, res) => {
  const { fcm_token } = req.body || {};
  if (!fcm_token || String(fcm_token).length < 20) return fail(res, 400, 'VALIDATION_ERROR', 'fcm_token wajib diisi minimal 20 karakter.');
  await query('UPDATE users SET fcm_token = $1, updated_at = NOW() WHERE user_id = $2', [fcm_token, req.user.sub]);
  res.json({ success: true, message: 'FCM token updated' });
}));

/* ---------- Barriers ---------- */
app.get('/api/barriers', auth, h(async (_req, res) => {
  const { rows } = await query('SELECT * FROM v_barrier_latest_status ORDER BY device_id');
  res.json({ success: true, count: rows.length, data: rows });
}));

app.get('/api/barriers/:device_id', auth, h(async (req, res) => {
  const { rows } = await query('SELECT * FROM v_barrier_latest_status WHERE device_id = $1', [req.params.device_id]);
  if (!rows.length) return fail(res, 404, 'NOT_FOUND', `Perangkat ${req.params.device_id} tidak ditemukan.`);
  res.json({ success: true, data: rows[0] });
}));

const RANGE_INTERVAL = { '24h': '24 hours', '7d': '7 days', '30d': '30 days' };

app.get('/api/barriers/:device_id/telemetry', auth, h(async (req, res) => {
  const range = RANGE_INTERVAL[req.query.range] ? req.query.range : '24h';
  const { rows } = await query(
    `SELECT device_id, recorded_at, trash_distance_cm, capacity_percent, capacity_status, weight_kg,
            battery_voltage, battery_percent, latitude, longitude, drift_distance_m, satellites,
            is_gps_fix, is_critical, is_geofence_violation
       FROM telemetry_logs
      WHERE device_id = $1 AND recorded_at >= NOW() - $2::interval
      ORDER BY recorded_at ASC`,
    [req.params.device_id, RANGE_INTERVAL[range]]
  );
  res.json({ success: true, device_id: req.params.device_id, range, data: rows });
}));

const COMMANDS = new Set(['TARE_LOADCELL', 'FORCE_TELEMETRY', 'UPDATE_HOME_ANCHOR']);

app.post('/api/barriers/:device_id/cmd', auth, requireRole('ADMIN_DLH'), h(async (req, res) => {
  const { command } = req.body || {};
  if (!COMMANDS.has(command)) {
    return fail(res, 400, 'VALIDATION_ERROR', `command harus salah satu dari: ${[...COMMANDS].join(', ')}.`);
  }
  const { rowCount } = await query('SELECT 1 FROM barriers WHERE device_id = $1', [req.params.device_id]);
  if (!rowCount) return fail(res, 404, 'NOT_FOUND', `Perangkat ${req.params.device_id} tidak ditemukan.`);

  const topic = `ecostream/device/${req.params.device_id}/cmd`;
  try {
    await publishJson(topic, { command, issued_by: req.user.sub, issued_at: iso() }, 1);
  } catch (err) {
    return fail(res, 503, 'MQTT_UNAVAILABLE', `Perintah tidak terkirim: ${err.message}`);
  }
  res.status(202).json({ success: true, mqtt_topic: topic, queued_at: iso() });
}));

/* ---------- Alerts ---------- */
app.get('/api/alerts', auth, h(async (req, res) => {
  const { status, device_id } = req.query;
  const where = [];
  const params = [];
  if (status) { params.push(status); where.push(`a.status = $${params.length}`); }
  if (device_id) { params.push(device_id); where.push(`a.device_id = $${params.length}`); }
  const { rows } = await query(
    `SELECT a.*, b.location_name
       FROM alerts a JOIN barriers b USING (device_id)
      ${where.length ? 'WHERE ' + where.join(' AND ') : ''}
      ORDER BY a.triggered_at DESC
      LIMIT 200`,
    params
  );
  res.json({ success: true, data: rows });
}));

app.patch('/api/alerts/:alert_id', auth, h(async (req, res) => {
  const { status } = req.body || {};
  if (!['ACKNOWLEDGED', 'RESOLVED'].includes(status)) {
    return fail(res, 400, 'VALIDATION_ERROR', 'status harus ACKNOWLEDGED atau RESOLVED.');
  }
  const { rows } = await query(
    `UPDATE alerts
        SET status = $1::varchar,
            acknowledged_by = CASE WHEN $1::varchar = 'ACKNOWLEDGED' THEN $3::uuid ELSE acknowledged_by END,
            acknowledged_at = CASE WHEN $1::varchar = 'ACKNOWLEDGED' THEN NOW() ELSE acknowledged_at END,
            resolved_at     = CASE WHEN $1::varchar = 'RESOLVED' THEN NOW() ELSE resolved_at END
      WHERE alert_id = $2
      RETURNING *`,
    [status, req.params.alert_id, req.user.sub]
  );
  if (!rows.length) return fail(res, 404, 'NOT_FOUND', `Alert ${req.params.alert_id} tidak ditemukan.`);
  res.json({ success: true, data: rows[0] });
}));

/* ---------- Evacuations ---------- */
const EVAC_SELECT = `
  SELECT e.*, u.full_name AS officer_name, b.location_name
    FROM evacuation_reports e
    JOIN users u ON u.user_id = e.officer_id
    JOIN barriers b ON b.device_id = e.device_id`;

app.get('/api/evacuations', auth, h(async (req, res) => {
  const { month, device_id } = req.query;
  const where = [];
  const params = [];
  if (month) {
    if (!/^\d{4}-\d{2}$/.test(month)) return fail(res, 400, 'VALIDATION_ERROR', 'month harus berformat YYYY-MM.');
    params.push(month); where.push(`to_char(e.evacuated_at, 'YYYY-MM') = $${params.length}`);
  }
  if (device_id) { params.push(device_id); where.push(`e.device_id = $${params.length}`); }
  const { rows } = await query(
    `${EVAC_SELECT} ${where.length ? 'WHERE ' + where.join(' AND ') : ''} ORDER BY e.evacuated_at DESC LIMIT 200`,
    params
  );
  const total = rows.reduce((sum, r) => sum + Number(r.collected_weight_kg || 0), 0);
  res.json({ success: true, total_weight_kg: Math.round(total * 100) / 100, data: rows });
}));

app.post('/api/evacuations', auth, h(async (req, res) => {
  const { device_id, alert_id = null, collected_weight_kg, before_capacity_pct = null,
          after_capacity_pct = null, photo_url, notes = null } = req.body || {};
  if (!device_id) return fail(res, 400, 'VALIDATION_ERROR', 'device_id wajib diisi.');
  if (!(Number(collected_weight_kg) > 0)) return fail(res, 400, 'VALIDATION_ERROR', 'Field collected_weight_kg wajib lebih besar dari 0.');
  if (!/^https?:\/\//.test(String(photo_url || ''))) return fail(res, 400, 'VALIDATION_ERROR', 'photo_url wajib berupa URL http(s) yang valid.');

  const device = await query('SELECT 1 FROM barriers WHERE device_id = $1', [device_id]);
  if (!device.rowCount) return fail(res, 404, 'NOT_FOUND', `Perangkat ${device_id} tidak ditemukan.`);
  if (alert_id) {
    const alert = await query('SELECT device_id FROM alerts WHERE alert_id = $1', [alert_id]);
    if (!alert.rowCount) return fail(res, 404, 'NOT_FOUND', `Alert ${alert_id} tidak ditemukan.`);
    if (alert.rows[0].device_id !== device_id) return fail(res, 400, 'VALIDATION_ERROR', 'alert_id bukan milik device_id tersebut.');
  }

  const { rows } = await query(
    `INSERT INTO evacuation_reports
       (device_id, alert_id, officer_id, collected_weight_kg, before_capacity_pct, after_capacity_pct, photo_url, notes)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING report_id`,
    [device_id, alert_id, req.user.sub, collected_weight_kg, before_capacity_pct, after_capacity_pct, photo_url, notes]
  );
  if (alert_id) {
    await query(`UPDATE alerts SET status = 'RESOLVED', resolved_at = NOW() WHERE alert_id = $1 AND status <> 'RESOLVED'`, [alert_id]);
  }
  const record = await query(`${EVAC_SELECT} WHERE e.report_id = $1`, [rows[0].report_id]);
  res.status(201).json({ success: true, data: record.rows[0] });
}));

/* ---------- Fallback ---------- */
app.use((_req, res) => fail(res, 404, 'NOT_FOUND', 'Endpoint tidak ditemukan.'));
app.use((err, _req, res, _next) => {
  console.error('[api] error:', err);
  fail(res, 500, 'INTERNAL_ERROR', 'Terjadi kesalahan pada server.');
});
