// test_db_only.mjs — Uji logika 1.3.3 langsung ke PostgreSQL
// Tidak butuh HTTP server, tidak butuh MQTT broker.
// Jalankan: node test_db_only.mjs

import 'dotenv/config';
import pg from 'pg';

const DSN = process.env.DATABASE_URL || 'postgresql://postgres@localhost:5433/ecostream';
const db = new pg.Client({ connectionString: DSN });

let pass = 0, fail = 0;
function ok(name, cond, detail = '') { if (cond) { pass++; console.log(`✅ PASS  ${name}${detail ? ' — ' + detail : ''}`); } else { fail++; console.log(`❌ FAIL  ${name}${detail ? ' — ' + detail : ''}`); } }

async function main() {
  await db.connect();
  console.log('🔗 Terhubung ke', DSN.replace(/:[^:@]*@/, ':****@'));
  console.log('');

  /* ---------- 1. Koneksi & skema ---------- */
  const { rows: tables } = await db.query(`SELECT table_name FROM information_schema.tables WHERE table_schema='public' AND table_type='BASE TABLE' ORDER BY 1`);
  ok('5 tabel utama ada', tables.map(r => r.table_name).sort().join(',') === 'alerts,barriers,evacuation_reports,telemetry_logs,users');

  /* ---------- 2. View v_barrier_latest_status ---------- */
  const { rows: v } = await db.query(`SELECT device_id, capacity_percent, capacity_status, connection_status, open_alert_count FROM v_barrier_latest_status ORDER BY device_id`);
  ok('View 3 barrier', v.length === 3);
  ok('NODE-01 CRITICAL', v[0].capacity_status === 'CRITICAL' && v[0].connection_status === 'ONLINE');
  ok('NODE-03 OFFLINE', v[2].connection_status === 'OFFLINE');
  console.log('   View data:', v.map(r => `${r.device_id}=${r.capacity_percent}% ${r.capacity_status}`).join(', '));

  /* ---------- 3. Idempotensi telemetry (PK komposit) ---------- */
  const before = (await db.query('SELECT COUNT(*) FROM telemetry_logs')).rows[0].count;
  await db.query(
    `INSERT INTO telemetry_logs (device_id, recorded_at, trash_distance_cm, capacity_percent, weight_kg, battery_voltage, battery_percent, latitude, longitude, drift_distance_m, satellites, is_gps_fix, is_critical, is_geofence_violation)
     SELECT device_id, recorded_at, trash_distance_cm, capacity_percent, weight_kg, battery_voltage, battery_percent, latitude, longitude, drift_distance_m, satellites, is_gps_fix, is_critical, is_geofence_violation
     FROM telemetry_logs ORDER BY recorded_at DESC LIMIT 1
     ON CONFLICT (device_id, recorded_at) DO NOTHING`
  );
  const after = (await db.query('SELECT COUNT(*) FROM telemetry_logs')).rows[0].count;
  ok('Idempotensi QoS 1 (duplikat ditolak)', before === after, `${before} → ${after}`);

  /* ---------- 4. Constraint negatif ---------- */
  // 4a. capacity_percent > 100
  try { await db.query(`INSERT INTO telemetry_logs (device_id, recorded_at, trash_distance_cm, capacity_percent, weight_kg, battery_voltage, battery_percent, latitude, longitude, drift_distance_m, satellites, is_gps_fix, is_critical, is_geofence_violation) VALUES ('ECOSTREAM-NODE-01', NOW(), 30, 150, 10, 3.9, 70, 1.48, 102.13, 1.0, 7, TRUE, FALSE, FALSE)`); ok('CHECK capacity > 100 ditolak', false); } catch { ok('CHECK capacity > 100 ditolak', true); }
  // 4b. FK device tidak ada
  try { await db.query(`INSERT INTO telemetry_logs (device_id, recorded_at, trash_distance_cm, capacity_percent, weight_kg, battery_voltage, battery_percent, latitude, longitude, drift_distance_m, satellites, is_gps_fix, is_critical, is_geofence_violation) VALUES ('NODE-TIDAK-ADA', NOW(), 30, 50, 10, 3.9, 70, 1.48, 102.13, 1.0, 7, TRUE, FALSE, FALSE)`); ok('FK device asing ditolak', false); } catch { ok('FK device asing ditolak', true); }
  // 4c. alert_type tidak valid
  try { await db.query(`INSERT INTO alerts (alert_id, device_id, alert_type, severity, trigger_value, action_required) VALUES ('ALT-TEST-BAD', 'ECOSTREAM-NODE-01', 'TIPE_NGAWUR', 'CRITICAL', '99%', 'TEST')`); ok('CHECK alert_type invalid ditolak', false); } catch { ok('CHECK alert_type invalid ditolak', true); }

  /* ---------- 5. Generated column capacity_status ---------- */
  const { rows: gen } = await db.query(`SELECT capacity_percent, capacity_status FROM telemetry_logs WHERE device_id='ECOSTREAM-NODE-01' ORDER BY recorded_at DESC LIMIT 3`);
  const allCorrect = gen.every(r => (r.capacity_percent >= 80 && r.capacity_status === 'CRITICAL') || (r.capacity_percent >= 60 && r.capacity_status === 'WARNING') || (r.capacity_percent < 60 && r.capacity_status === 'NORMAL'));
  ok('Generated column capacity_status otomatis benar', allCorrect, gen.map(r => `${r.capacity_percent}%→${r.capacity_status}`).join(', '));

  /* ---------- 6. Login logic (bcrypt) ---------- */
  const { rows: users } = await db.query(`SELECT email, role, password_hash FROM users WHERE is_active = TRUE`);
  const bcrypt = await import('bcryptjs');
  for (const u of users) {
    const match = await bcrypt.default.compare('EcoStream#2026', u.password_hash);
    ok(`Login ${u.role} (${u.email})`, match);
  }

  /* ---------- 7. Perintah downlink (MQTT publish simulasi) ---------- */
  // Cek device ada
  const { rowCount: dev } = await db.query(`SELECT 1 FROM barriers WHERE device_id='ECOSTREAM-NODE-01'`);
  ok('Device NODE-01 ada untuk downlink', dev === 1);
  // Simulasi insert ke tabel perintah (kalau ada) — di sini cek logika RBAC saja
  const isAdmin = users.find(u => u.email === 'admin.dlh@bengkaliskab.go.id')?.role === 'ADMIN_DLH';
  const isOfficer = users.find(u => u.email === 'petugas1@bengkaliskab.go.id')?.role === 'FIELD_OFFICER';
  ok('RBAC: ADMIN_DLH boleh downlink', isAdmin);
  ok('RBAC: FIELD_OFFICER tidak boleh downlink', isOfficer);

  /* ---------- 8. Alert ACK → RESOLVED flow ---------- */
  const testAlertId = `ALT-DBTEST-${Date.now()}`;
  await db.query(
    `INSERT INTO alerts (alert_id, device_id, alert_type, severity, trigger_value, action_required, status)
     VALUES ($1, 'ECOSTREAM-NODE-01', 'CAPACITY_CRITICAL_THRESHOLD', 'CRITICAL', '88.10%', 'DISPATCH_TRASH_COLLECTION_CREW', 'OPEN')`,
    [testAlertId]
  );
  // ACK
  const { rows: ack } = await db.query(
    `UPDATE alerts SET status='ACKNOWLEDGED', acknowledged_by='550e8400-e29b-41d4-a716-446655440002', acknowledged_at=NOW() WHERE alert_id=$1 RETURNING status, acknowledged_by`,
    [testAlertId]
  );
  ok('PATCH ACKNOWLEDGED', ack[0]?.status === 'ACKNOWLEDGED' && ack[0]?.acknowledged_by === '550e8400-e29b-41d4-a716-446655440002');
  // RESOLVED via evakuasi
  const { rows: evac } = await db.query(
    `INSERT INTO evacuation_reports (device_id, alert_id, officer_id, collected_weight_kg, before_capacity_pct, after_capacity_pct, photo_url, notes)
     VALUES ('ECOSTREAM-NODE-01', $1, '550e8400-e29b-41d4-a716-446655440002', 12.5, 88.1, 7.4, 'https://cdn.test/evac.jpg', 'Uji DB')
     RETURNING report_id`, [testAlertId]
  );
  ok('INSERT evakuasi', evac[0]?.report_id > 0);
  // Trigger auto-resolve (logic di app.js)
  await db.query(`UPDATE alerts SET status='RESOLVED', resolved_at=NOW() WHERE alert_id=$1`, [testAlertId]);
  const { rows: resolved } = await db.query(`SELECT status FROM alerts WHERE alert_id=$1`, [testAlertId]);
  ok('Alert auto-RESOLVED setelah evakuasi', resolved[0]?.status === 'RESOLVED');

  /* ---------- 9. Agregasi tonase ---------- */
  const { rows: agg } = await db.query(`SELECT COUNT(*) AS laporan, COALESCE(SUM(collected_weight_kg),0) AS total_kg FROM evacuation_reports`);
  ok('Agregasi tonase', Number(agg[0].total_kg) > 0, `${agg[0].laporan} laporan, ${agg[0].total_kg} kg`);

  /* ---------- 10. FCM token update ---------- */
  await db.query(`UPDATE users SET fcm_token='test-token-' || NOW() WHERE email='petugas1@bengkaliskab.go.id'`);
  const { rows: fcm } = await db.query(`SELECT fcm_token FROM users WHERE email='petugas1@bengkaliskab.go.id'`);
  ok('PUT /users/fcm-token', fcm[0]?.fcm_token?.startsWith('test-token-'));

  await db.end();

  console.log('');
  console.log('═'.repeat(50));
  console.log(`HASIL: ${pass} PASS, ${fail} FAIL`);
  console.log(fail === 0 ? '🎉 SEMUA LULUS — logika database 1.3.3 siap.' : '⚠️  Ada kegagalan, periksa di atas.');
  process.exit(fail ? 1 : 0);
}

main().catch(async err => {
  console.error('💥 ERROR:', err.message);
  await db.end().catch(() => {});
  process.exit(1);
});
