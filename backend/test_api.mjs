// Self-check kontrak REST API (WBS 1.3.3). Jalankan API & worker lebih dulu.
// node test_api.mjs
import 'dotenv/config';
import pg from 'pg';

const BASE = process.env.API_BASE || 'http://localhost:3000/api';
const DSN = process.env.DATABASE_URL || 'postgresql://postgres@localhost:5433/ecostream';
let pass = 0, fail = 0;

function check(name, cond, detail = '') {
  if (cond) { pass++; console.log(`PASS  ${name}${detail ? ' | ' + detail : ''}`); }
  else { fail++; console.log(`FAIL  ${name}${detail ? ' | ' + detail : ''}`); }
}

async function call(method, path, { token, body } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: `Bearer ${token}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let json = null;
  try { json = await res.json(); } catch { /* no body */ }
  return { status: res.status, json };
}

const db = new pg.Client({ connectionString: DSN });
await db.connect();

const testAlertId = `ALT-TEST-${Date.now()}`;
await db.query(
  `INSERT INTO alerts (alert_id, device_id, alert_type, severity, trigger_value, action_required, status)
   VALUES ($1, 'ECOSTREAM-NODE-01', 'CAPACITY_CRITICAL_THRESHOLD', 'CRITICAL', '88.10%', 'DISPATCH_TRASH_COLLECTION_CREW', 'OPEN')`,
  [testAlertId]
);

const health = await call('GET', '/health');
check('GET /health -> 200', health.status === 200, `db=${health.json?.database} mqtt=${health.json?.mqtt_broker}`);

const badLogin = await call('POST', '/auth/login', { body: { email: 'admin.dlh@bengkaliskab.go.id', password: 'salah' } });
check('POST /auth/login password salah -> 401', badLogin.status === 401, badLogin.json?.error);

const admin = await call('POST', '/auth/login', { body: { email: 'admin.dlh@bengkaliskab.go.id', password: 'EcoStream#2026' } });
check('POST /auth/login ADMIN_DLH -> 200 + JWT', admin.status === 200 && !!admin.json?.access_token, `role=${admin.json?.user?.role} ttl=${admin.json?.expires_in_sec}s`);

const officer = await call('POST', '/auth/login', { body: { email: 'petugas1@bengkaliskab.go.id', password: 'EcoStream#2026' } });
check('POST /auth/login FIELD_OFFICER -> 200', officer.status === 200 && officer.json?.user?.role === 'FIELD_OFFICER');

const A = admin.json.access_token, O = officer.json.access_token;

const noToken = await call('GET', '/barriers');
check('GET /barriers tanpa token -> 401', noToken.status === 401, noToken.json?.error);

const barriers = await call('GET', '/barriers', { token: A });
check('GET /barriers -> 200', barriers.status === 200 && barriers.json?.count >= 3, `count=${barriers.json?.count}`);

const detail = await call('GET', '/barriers/ECOSTREAM-NODE-01', { token: A });
check('GET /barriers/{id} -> 200', detail.status === 200 && detail.json?.data?.device_id === 'ECOSTREAM-NODE-01', `status=${detail.json?.data?.capacity_status}`);

const missing = await call('GET', '/barriers/NODE-TIDAK-ADA', { token: A });
check('GET /barriers/{id} tidak ada -> 404', missing.status === 404);

const tele = await call('GET', '/barriers/ECOSTREAM-NODE-01/telemetry?range=24h', { token: A });
check('GET /barriers/{id}/telemetry -> 200', tele.status === 200 && tele.json?.data?.length > 0, `${tele.json?.data?.length} baris`);

const badRange = await call('GET', '/barriers/ECOSTREAM-NODE-01/telemetry?range=99x', { token: A });
check('range tidak valid jatuh ke 24h', badRange.status === 200 && badRange.json?.range === '24h');

const alerts = await call('GET', '/alerts?status=OPEN', { token: A });
check('GET /alerts?status=OPEN -> 200', alerts.status === 200 && Array.isArray(alerts.json?.data));

const ack = await call('PATCH', `/alerts/${testAlertId}`, { token: O, body: { status: 'ACKNOWLEDGED' } });
check('PATCH /alerts ACKNOWLEDGED -> 200', ack.status === 200 && ack.json?.data?.status === 'ACKNOWLEDGED');

const evac = await call('POST', '/evacuations', {
  token: O,
  body: {
    device_id: 'ECOSTREAM-NODE-01', alert_id: testAlertId, collected_weight_kg: 12.5,
    before_capacity_pct: 88.1, after_capacity_pct: 7.4,
    photo_url: 'https://cdn.ecostream-bengkalis.id/evac/test_api.jpg', notes: 'Uji otomatis WBS 1.3.3',
  },
});
check('POST /evacuations -> 201 + auto-resolve', evac.status === 201 && evac.json?.data?.report_id > 0,
  `report_id=${evac.json?.data?.report_id} officer=${evac.json?.data?.officer_name}`);

const resolved = await call('GET', '/alerts?status=RESOLVED', { token: A });
check('Alert otomatis RESOLVED setelah evakuasi', resolved.json?.data?.some(a => a.alert_id === testAlertId));

const evacList = await call('GET', '/evacuations', { token: A });
check('GET /evacuations -> 200 + total_weight_kg', evacList.status === 200 && typeof evacList.json?.total_weight_kg === 'number',
  `total=${evacList.json?.total_weight_kg} kg`);

const cmdDenied = await call('POST', '/barriers/ECOSTREAM-NODE-01/cmd', { token: O, body: { command: 'TARE_LOADCELL' } });
check('POST /cmd oleh FIELD_OFFICER -> 403', cmdDenied.status === 403, cmdDenied.json?.error);

const cmdOk = await call('POST', '/barriers/ECOSTREAM-NODE-01/cmd', { token: A, body: { command: 'TARE_LOADCELL' } });
check('POST /cmd oleh ADMIN_DLH -> 202', cmdOk.status === 202, `topic=${cmdOk.json?.mqtt_topic}`);

const cmdBad = await call('POST', '/barriers/ECOSTREAM-NODE-01/cmd', { token: A, body: { command: 'HAPUS_SEMUA' } });
check('POST /cmd perintah tidak dikenal -> 400', cmdBad.status === 400);

const fcm = await call('PUT', '/users/fcm-token', { token: O, body: { fcm_token: 'cK8x9pL2R4uM7vN0qW3zY1-test-token-1234567890' } });
check('PUT /users/fcm-token -> 200', fcm.status === 200);

const badEvac = await call('POST', '/evacuations', { token: O, body: { device_id: 'ECOSTREAM-NODE-01', collected_weight_kg: 0, photo_url: 'https://x.test/a.jpg' } });
check('POST /evacuations berat 0 -> 400', badEvac.status === 400);

await db.end();
console.log(`\nHASIL: ${pass} PASS, ${fail} FAIL`);
process.exit(fail ? 1 : 0);
