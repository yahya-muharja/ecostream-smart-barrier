-- =============================================================================
-- EcoStream — Verifikasi Implementasi Database (WBS 1.3.2)
-- Jalankan: psql -h localhost -p 5433 -U postgres -d ecostream -v ON_ERROR_STOP=1 -f verify_db.sql
-- Keluaran NOTICE PASS/FAIL menjadi bukti uji yang disalin ke laporan.
-- =============================================================================
\set ON_ERROR_STOP on
SET client_min_messages = notice;

\echo '=== 1. OBJEK SKEMA (harus 5 tabel + 1 view) ==='
SELECT table_name, table_type
FROM information_schema.tables
WHERE table_schema = 'public'
ORDER BY table_type, table_name;

\echo '=== 2. JUMLAH BARIS ==='
SELECT 'users' AS tabel, COUNT(*) FROM users
UNION ALL SELECT 'barriers', COUNT(*) FROM barriers
UNION ALL SELECT 'telemetry_logs', COUNT(*) FROM telemetry_logs
UNION ALL SELECT 'alerts', COUNT(*) FROM alerts
UNION ALL SELECT 'evacuation_reports', COUNT(*) FROM evacuation_reports;

\echo '=== 3. VIEW v_barrier_latest_status (konsumsi GET /api/barriers) ==='
SELECT device_id, capacity_percent, capacity_status, connection_status, open_alert_count
FROM v_barrier_latest_status
ORDER BY device_id;

\echo '=== 4. UJI IDEMPOTENSI MQTT QoS 1 (PK komposit) ==='
SELECT COUNT(*) AS baris_sebelum FROM telemetry_logs;
INSERT INTO telemetry_logs (device_id, recorded_at, trash_distance_cm, capacity_percent,
                            weight_kg, battery_voltage, battery_percent, latitude, longitude,
                            drift_distance_m, satellites, is_gps_fix, is_critical, is_geofence_violation)
SELECT device_id, recorded_at, trash_distance_cm, capacity_percent, weight_kg, battery_voltage,
       battery_percent, latitude, longitude, drift_distance_m, satellites, is_gps_fix,
       is_critical, is_geofence_violation
FROM telemetry_logs ORDER BY recorded_at DESC LIMIT 1
ON CONFLICT (device_id, recorded_at) DO NOTHING;
SELECT COUNT(*) AS baris_sesudah FROM telemetry_logs;

\echo '=== 5. UJI NEGATIF CONSTRAINT ==='
DO $$
BEGIN
    BEGIN
        INSERT INTO telemetry_logs (device_id, recorded_at, trash_distance_cm, capacity_percent,
            weight_kg, battery_voltage, battery_percent, latitude, longitude,
            drift_distance_m, satellites, is_gps_fix, is_critical, is_geofence_violation)
        VALUES ('ECOSTREAM-NODE-01', NOW(), 30, 150, 10, 3.9, 70, 1.48, 102.13, 1.0, 7, TRUE, TRUE, FALSE);
        RAISE NOTICE 'FAIL: capacity_percent=150 diterima';
    EXCEPTION WHEN check_violation THEN
        RAISE NOTICE 'PASS: CHECK menolak capacity_percent=150';
    END;

    BEGIN
        INSERT INTO telemetry_logs (device_id, recorded_at, trash_distance_cm, capacity_percent,
            weight_kg, battery_voltage, battery_percent, latitude, longitude,
            drift_distance_m, satellites, is_gps_fix, is_critical, is_geofence_violation)
        VALUES ('NODE-TIDAK-ADA', NOW(), 30, 50, 10, 3.9, 70, 1.48, 102.13, 1.0, 7, TRUE, FALSE, FALSE);
        RAISE NOTICE 'FAIL: FK device_id tidak dikenal diterima';
    EXCEPTION WHEN foreign_key_violation THEN
        RAISE NOTICE 'PASS: FK menolak device_id tidak terdaftar';
    END;

    BEGIN
        INSERT INTO alerts (alert_id, device_id, alert_type, severity, trigger_value, action_required)
        VALUES ('ALT-UJI-NEGATIF', 'ECOSTREAM-NODE-01', 'TIPE_NGAWUR', 'CRITICAL', '99%', 'TEST');
        RAISE NOTICE 'FAIL: alert_type tidak valid diterima';
    EXCEPTION WHEN check_violation THEN
        RAISE NOTICE 'PASS: CHECK menolak alert_type tidak valid';
    END;

    BEGIN
        INSERT INTO telemetry_logs (device_id, recorded_at, trash_distance_cm, capacity_percent,
            weight_kg, battery_voltage, battery_percent, latitude, longitude,
            drift_distance_m, satellites, is_gps_fix, is_critical, is_geofence_violation)
        VALUES ('ECOSTREAM-NODE-01', NOW() + INTERVAL '1 minute', 30, 50, 10, 3.9, 70, 1.48, 102.13, 1.0, 7, TRUE, FALSE, FALSE);
        RAISE NOTICE 'PASS: baris uji valid diterima (dibatalkan oleh ROLLBACK)';
        RAISE EXCEPTION USING MESSAGE = 'rollback-uji';
    EXCEPTION WHEN OTHERS THEN
        IF SQLERRM <> 'rollback-uji' THEN RAISE; END IF;
    END;
END $$;

\echo '=== 6. UJI GENERATED COLUMN capacity_status ==='
SELECT capacity_percent, capacity_status
FROM telemetry_logs
WHERE device_id = 'ECOSTREAM-NODE-01'
ORDER BY recorded_at DESC LIMIT 3;

\echo '=== 7. AGREGASI TONASE (konsumsi GET /api/evacuations) ==='
SELECT COUNT(*) AS laporan, COALESCE(SUM(collected_weight_kg), 0) AS total_kg
FROM evacuation_reports;

\echo '=== VERIFIKASI SELESAI ==='
