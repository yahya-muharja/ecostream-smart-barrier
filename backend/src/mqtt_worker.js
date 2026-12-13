import 'dotenv/config';
import mqtt from 'mqtt';
import { query } from './db.js';

const url = process.env.MQTT_URL || 'mqtt://broker.emqx.io:1883';

const client = mqtt.connect(url, {
  clientId: `ecostream-worker-${process.pid}-${Date.now()}`,
  connectTimeout: 8000,
  reconnectPeriod: 2000,
});

client.on('connect', () => {
  console.log(`[worker] terhubung ke ${url}`);
  client.subscribe('ecostream/device/+/telemetry', { qos: 1 });
  client.subscribe('ecostream/device/+/alert', { qos: 2 });
  client.subscribe('ecostream/device/+/status', { qos: 1 });
  console.log('[worker] subscribe: telemetry(q1), alert(q2), status(q1)');
});
client.on('error', err => console.error('[worker] mqtt error:', err.message));

async function onTelemetry(deviceId, p) {
  const m = p.metrics || {};
  const g = p.gps || {};
  const f = p.flags || {};
  const res = await query(
    `INSERT INTO telemetry_logs
       (device_id, recorded_at, trash_distance_cm, capacity_percent, weight_kg, battery_voltage,
        battery_percent, latitude, longitude, drift_distance_m, satellites, is_gps_fix,
        is_critical, is_geofence_violation)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)
     ON CONFLICT (device_id, recorded_at) DO NOTHING`,
    [deviceId, p.timestamp || new Date().toISOString(), m.trash_distance_cm, m.capacity_percent,
     m.weight_kg, m.battery_voltage, m.battery_percent, g.latitude, g.longitude,
     g.drift_distance_m, g.satellites, g.is_fix, f.is_critical, f.is_geofence_violation]
  );
  await query(
    `UPDATE barriers SET last_seen_at = NOW(), connection_status = 'ONLINE' WHERE device_id = $1`,
    [deviceId]
  );
  console.log(`[telemetry] ${deviceId} cap=${m.capacity_percent}% insert=${res.rowCount}`);
}

async function onAlert(deviceId, p) {
  const loc = p.location || {};
  const res = await query(
    `INSERT INTO alerts
       (alert_id, device_id, triggered_at, alert_type, severity, trigger_value, action_required,
        alert_latitude, alert_longitude, status)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,'OPEN')
     ON CONFLICT (alert_id) DO NOTHING`,
    [p.alert_id, deviceId, p.timestamp || new Date().toISOString(), p.alert_type, p.severity,
     p.trigger_value, p.action_required, loc.latitude ?? null, loc.longitude ?? null]
  );
  console.log(`[alert] ${p.alert_id} ${p.alert_type} insert=${res.rowCount}`);
  if (res.rowCount) await notifyOfficers(p, loc);
}

async function notifyOfficers(alert, loc) {
  const { rows } = await query(
    `SELECT fcm_token FROM users WHERE role = 'FIELD_OFFICER' AND is_active = TRUE AND fcm_token IS NOT NULL`
  );
  // FCM nyata butuh service account Firebase. Tanpa kredensial, payload dicatat sebagai bukti alur.
  console.log(`[fcm] target=${rows.length} device token | payload=${JSON.stringify({
    alert_id: alert.alert_id, alert_type: alert.alert_type, trigger_value: alert.trigger_value,
    latitude: loc.latitude, longitude: loc.longitude,
  })}`);
}

async function onStatus(deviceId, p) {
  await query(
    `UPDATE barriers SET connection_status = $2, last_seen_at = NOW() WHERE device_id = $1`,
    [deviceId, p.status === 'ONLINE' ? 'ONLINE' : 'OFFLINE']
  );
  console.log(`[status] ${deviceId} -> ${p.status}`);
  if (p.status !== 'ONLINE') {
    const shortId = `ALT-LWT-${deviceId.slice(-8)}-${Math.floor(Date.now() / 1000) % 1e6}`;
    await query(
      `INSERT INTO alerts (alert_id, device_id, alert_type, severity, trigger_value, action_required, status)
       VALUES ($1,$2,'DEVICE_OFFLINE_LWT','HIGH',$3,'INSPECT_DEVICE_CONNECTION','OPEN')
       ON CONFLICT (alert_id) DO NOTHING`,
      [shortId, deviceId, p.reason || 'UNEXPECTED_DISCONNECT']
    );
  }
}

client.on('message', async (topic, buf) => {
  const parts = topic.split('/');
  const deviceId = parts[2];
  const kind = parts[3];
  let payload;
  try { payload = JSON.parse(buf.toString('utf8')); }
  catch { return console.warn(`[skip] payload bukan JSON: ${topic}`); }
  try {
    if (kind === 'telemetry') await onTelemetry(deviceId, payload);
    else if (kind === 'alert') await onAlert(deviceId, payload);
    else if (kind === 'status') await onStatus(deviceId, payload);
  } catch (err) {
    if (err.code === '23503') console.warn(`[skip] device ${deviceId} tidak terdaftar di barriers`);
    else console.error(`[error] ${topic}: ${err.message}`);
  }
});
