-- =============================================================================
-- EcoStream — Seed Data Implementasi (WBS 1.3.2)
-- Target : PostgreSQL 15+ (TimescaleDB opsional, blok kondisional di schema.sql)
-- Sifat  : Idempoten (aman dijalankan berulang; ON CONFLICT DO NOTHING)
-- Isi   : 3 aktor, 3 titik barrier Kanal Bengkalis, 96 telemetri 24 jam (NODE-01),
--         telemetri awal NODE-02/03, 3 alert, 1 laporan evakuasi.
-- Akun demo: admin.dlh@bengkaliskab.go.id / EcoStream#2026 (ADMIN_DLH)
--            petugas1@bengkaliskab.go.id / EcoStream#2026 (FIELD_OFFICER)
-- Catatan: hash bcrypt di bawah hanya untuk lingkungan demo/lokal, bukan produksi.
-- =============================================================================

-- 1. AKTOR --------------------------------------------------------------------
INSERT INTO users (user_id, full_name, email, password_hash, role, phone_number, is_active)
VALUES
    ('550e8400-e29b-41d4-a716-446655440001', 'Rudi Hartono', 'admin.dlh@bengkaliskab.go.id',
     '$2b$10$MqmoEbxnfdWSw5PDxz.xXutuS1DlXI.twiTmGF67dqhgyLxgO0h7q', 'ADMIN_DLH', '081275001122', TRUE),
    ('550e8400-e29b-41d4-a716-446655440002', 'Ahmad Fauzi', 'petugas1@bengkaliskab.go.id',
     '$2b$10$MqmoEbxnfdWSw5PDxz.xXutuS1DlXI.twiTmGF67dqhgyLxgO0h7q', 'FIELD_OFFICER', '081275003344', TRUE),
    ('550e8400-e29b-41d4-a716-446655440003', 'Siti Aminah', 'petugas2@bengkaliskab.go.id',
     '$2b$10$MqmoEbxnfdWSw5PDxz.xXutuS1DlXI.twiTmGF67dqhgyLxgO0h7q', 'FIELD_OFFICER', '081275005566', TRUE)
ON CONFLICT (user_id) DO NOTHING;

-- 2. TITIK BARRIER (Kanal Bengkalis) -----------------------------------------
INSERT INTO barriers (device_id, location_name, river_segment, lat_home, lon_home,
                      geofence_radius_m, empty_distance_cm, full_distance_cm, max_load_kg,
                      connection_status, last_seen_at, installed_at)
VALUES
    ('ECOSTREAM-NODE-01', 'Kanal Parit Bangkong - Titik 01', 'Parit Bangkong',
     1.482750, 102.138400, 25.00, 100.00, 20.00, 20.00, 'ONLINE', NOW() - INTERVAL '2 minutes', NOW() - INTERVAL '30 days'),
    ('ECOSTREAM-NODE-02', 'Kanal Parit Bangkong - Titik 02', 'Parit Bangkong',
     1.484100, 102.140200, 25.00, 100.00, 20.00, 20.00, 'ONLINE', NOW() - INTERVAL '9 minutes', NOW() - INTERVAL '21 days'),
    ('ECOSTREAM-NODE-03', 'Sungai Alam - Titik 01', 'Sungai Alam',
     1.475200, 102.129800, 25.00, 100.00, 20.00, 20.00, 'OFFLINE', NOW() - INTERVAL '3 hours', NOW() - INTERVAL '12 days')
ON CONFLICT (device_id) DO NOTHING;

-- 2b. Reset status koneksi ke baseline (seed = reset, bukan akumulasi)
-- Tanpa ini, LWT "offline" dari uji mock_esp32 menempel di barrier.
UPDATE barriers
   SET connection_status = 'ONLINE', last_seen_at = NOW() - INTERVAL '2 minutes'
 WHERE device_id IN ('ECOSTREAM-NODE-01', 'ECOSTREAM-NODE-02');
UPDATE barriers
   SET connection_status = 'OFFLINE', last_seen_at = NOW() - INTERVAL '3 hours'
 WHERE device_id = 'ECOSTREAM-NODE-03';

-- 3. TELEMETRI 24 JAM NODE-01 (96 siklus x 15 menit, tren naik 30% -> 85%) ----
-- Seed bersifat "reset jendela": baris telemetri 26 jam terakhir untuk 3 node seed
-- dihapus lebih dulu agar timestamp NOW() tidak menumpuk baris baru saat dijalankan ulang.
BEGIN;

DELETE FROM telemetry_logs
WHERE device_id IN ('ECOSTREAM-NODE-01', 'ECOSTREAM-NODE-02', 'ECOSTREAM-NODE-03')
  AND recorded_at >= date_trunc('minute', NOW()) - INTERVAL '26 hours';

INSERT INTO telemetry_logs (device_id, recorded_at, trash_distance_cm, capacity_percent,
                            weight_kg, battery_voltage, battery_percent, latitude, longitude,
                            drift_distance_m, satellites, is_gps_fix, is_critical, is_geofence_violation)
SELECT
    'ECOSTREAM-NODE-01',
    date_trunc('minute', NOW()) - ((95 - i) * INTERVAL '15 minutes'),
    ROUND(100.0 - (30.0 + 55.0 * i / 95.0) * 0.80, 2),
    ROUND(30.0 + 55.0 * i / 95.0, 2),
    ROUND((30.0 + 55.0 * i / 95.0) * 0.20, 2),
    ROUND(3.95 - 0.0005 * i, 2),
    ROUND((3.95 - 0.0005 * i - 3.30) / 0.90 * 100)::SMALLINT,
    1.482750 + (i % 5) * 0.000010,
    102.138400 + (i % 5) * 0.000010,
    ROUND(1.20 + (i % 7) * 0.10, 2),
    (7 + i % 3)::SMALLINT,
    TRUE,
    (30.0 + 55.0 * i / 95.0) >= 80.0,
    FALSE
FROM generate_series(0, 95) AS i
ON CONFLICT (device_id, recorded_at) DO NOTHING;

-- Telemetri awal NODE-02 (CRITICAL) & NODE-03 (OFFLINE, data terakhir 3 jam lalu)
INSERT INTO telemetry_logs (device_id, recorded_at, trash_distance_cm, capacity_percent,
                            weight_kg, battery_voltage, battery_percent, latitude, longitude,
                            drift_distance_m, satellites, is_gps_fix, is_critical, is_geofence_violation)
VALUES
    ('ECOSTREAM-NODE-02', date_trunc('minute', NOW()) - INTERVAL '9 minutes', 35.04, 81.20, 16.24, 3.88, 64, 1.484100, 102.140200, 1.80, 8, TRUE, TRUE, FALSE),
    ('ECOSTREAM-NODE-03', date_trunc('minute', NOW()) - INTERVAL '3 hours', 62.40, 47.00, 9.40, 3.71, 46, 1.475200, 102.129800, 27.40, 5, TRUE, FALSE, TRUE)
ON CONFLICT (device_id, recorded_at) DO NOTHING;

-- 3b. Hapus alert di luar seed (sisa uji live: LWT / mock) agar demo bersih.
-- evacuation_reports.alert_id ON DELETE SET NULL, jadi laporan evakuasi tetap aman.
DELETE FROM alerts
 WHERE device_id IN ('ECOSTREAM-NODE-01', 'ECOSTREAM-NODE-02', 'ECOSTREAM-NODE-03')
   AND alert_id NOT IN ('ALT-20261203-001', 'ALT-20261202-001', 'ALT-20261203-002');

-- 4. ALERT --------------------------------------------------------------------
INSERT INTO alerts (alert_id, device_id, triggered_at, alert_type, severity, trigger_value,
                    action_required, alert_latitude, alert_longitude, status,
                    acknowledged_by, acknowledged_at, resolved_at)
VALUES
    ('ALT-20261203-001', 'ECOSTREAM-NODE-01', NOW() - INTERVAL '15 minutes',
     'CAPACITY_CRITICAL_THRESHOLD', 'CRITICAL', '84.65%', 'DISPATCH_TRASH_COLLECTION_CREW',
     1.482750, 102.138400, 'OPEN', NULL, NULL, NULL),
    ('ALT-20261202-001', 'ECOSTREAM-NODE-02', NOW() - INTERVAL '1 day',
     'CAPACITY_CRITICAL_THRESHOLD', 'CRITICAL', '81.20%', 'DISPATCH_TRASH_COLLECTION_CREW',
     1.484100, 102.140200, 'RESOLVED',
     '550e8400-e29b-41d4-a716-446655440002', NOW() - INTERVAL '23 hours', NOW() - INTERVAL '22 hours'),
    ('ALT-20261203-002', 'ECOSTREAM-NODE-03', NOW() - INTERVAL '3 hours',
     'GEOFENCE_VIOLATION', 'HIGH', '27.40 m', 'INSPECT_ANCHOR_AND_RECOVER_DEVICE',
     1.475200, 102.129800, 'ACKNOWLEDGED',
     '550e8400-e29b-41d4-a716-446655440003', NOW() - INTERVAL '2 hours', NULL)
ON CONFLICT (alert_id) DO UPDATE SET
    triggered_at    = EXCLUDED.triggered_at,
    status          = EXCLUDED.status,
    acknowledged_by = EXCLUDED.acknowledged_by,
    acknowledged_at = EXCLUDED.acknowledged_at,
    resolved_at     = EXCLUDED.resolved_at;

-- 5. LAPORAN EVAKUASI (pasangan alert RESOLVED NODE-02) -----------------------
INSERT INTO evacuation_reports (device_id, alert_id, officer_id, collected_weight_kg,
                                before_capacity_pct, after_capacity_pct, photo_url, notes, evacuated_at)
SELECT 'ECOSTREAM-NODE-02', 'ALT-20261202-001', '550e8400-e29b-41d4-a716-446655440002',
       16.24, 81.20, 6.50, 'https://cdn.ecostream-bengkalis.id/evac/evac_node02_demo.jpg',
       'Evakuasi darat K3 dari tepi kanal; kantong V-Shape dikosongkan, sensor diuji normal.',
       NOW() - INTERVAL '22 hours'
WHERE NOT EXISTS (
    SELECT 1 FROM evacuation_reports WHERE alert_id = 'ALT-20261202-001'
);

COMMIT;
