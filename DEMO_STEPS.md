# Urutan Demo EcoStream (UAS MPPL, 18 Des 2026)

Total ±6 menit. Semua perintah PowerShell. Jangan ada yang diketik ulang saat demo —
buka file ini di layar kedua dan salin.

## 0. Sebelum mulai (5 menit sebelum tampil)

```powershell
# DB
& "C:\Users\Admin\pgsql15\pgsql\bin\pg_ctl.exe" status -D "C:\Users\Admin\pgsql15\pgdata"
& "C:\Users\Admin\pgsql15\pgsql\bin\pg_ctl.exe" start -D "C:\Users\Admin\pgsql15\pgdata" -o "-p 5433" -l "C:\Users\Admin\pgsql15\postgres.log" -w

# Reset data demo (wajib: geser jendela 24 jam ke sekarang)
$env:PGPASSWORD = "postgres"
& "C:\Users\Admin\pgsql15\pgsql\bin\psql.exe" -h localhost -p 5433 -U postgres -d ecostream `
  -f "D:\Semester V\Manajemen Proyek Perangkat Lunak\WBS 1.3.2\seed.sql"

# REST API
cd "D:\Semester V\Manajemen Proyek Perangkat Lunak\WBS 1.3.3"; node src/server.js

# Worker MQTT (terminal terpisah)
cd "D:\Semester V\Manajemen Proyek Perangkat Lunak\WBS 1.3.3"; node src/mqtt_worker.js

# WebGIS (terminal terpisah)
cd "D:\Semester V\Projek EcoStream\webgis"; npm start
```

Cek cepat sebelum masuk: <http://localhost:3000/api/health> harus
`{"status":"OK","database":"CONNECTED","mqtt_broker":"CONNECTED",...}`.

Akun: `admin.dlh@bengkaliskab.go.id` / `EcoStream#2026` (ADMIN_DLH)
dan `petugas1@bengkaliskab.go.id` / `EcoStream#2026` (FIELD_OFFICER).

## 1. Database (45 detik) — Ratmawati

```powershell
$env:PGPASSWORD = "postgres"
& "C:\Users\Admin\pgsql15\pgsql\bin\psql.exe" -h localhost -p 5433 -U postgres -d ecostream `
  -f "D:\Semester V\Manajemen Proyek Perangkat Lunak\WBS 1.3.2\verify_db.sql"
```

Katakan: 5 tabel, 96 telemetri, constraint kapasitas 0–100, index time-series.

## 2. API (60 detik) — Ratmawati

Buka Postman → koleksi `EcoStream_Mobile2` → **Run**.
Tunjukkan: login 200 → tanpa token 401 → role salah 403 → evakuasi 201/202.

## 3. Sensor live (60 detik) — Ratmawati

```powershell
python "D:\Semester V\Manajemen Proyek Perangkat Lunak\WBS 1.3.1\mock_esp32.py" `
  --transport mqtt --broker broker.emqx.io --scenario cycle --interval 2 --count 4
```

Katakan: ESP32 asli → broker → worker → PostgreSQL. Grafik WebGIS bergerak.

## 4. WebGIS (90 detik) — Muthohhirin

1. Login `admin.dlh` → peta 3 marker (hijau/kuning/merah).
2. Klik marker **NODE-01** → detail + grafik kapasitas 24 jam.
3. Isi form evakuasi (berat 17,4 kg; sesudah 6,2 %) → **Kirim Evakuasi**.
4. Kembali ke peta → alert `ALT-20261203-001` hilang.

Catatan: pilih form pada NODE-01, alert OPEN yang dipakai adalah alert kapasitas,
bukan `DEVICE_OFFLINE_LWT`.

## 5. Android (90 detik) — Muthohhirin

Emulator → login `petugas1` → daftar barrier berwarna → NODE-01 → grafik →
kirim evakuasi → notifikasi sukses.

## 6. Arsitektur & manajemen (60 detik) — Yahya

Buka slide: diagram arsitektur, WBS, RAB Rp 1.180.000 vs aktual Rp 0
(VPS + domain = cost avoidance), progres 59 hari kerja.

## Titik rawan

| Gejala | Sebab | Tindakan |
|---|---|---|
| `health` → `mqtt_broker: DISCONNECTED` | broker publik lambat | tunggu 15 detik, worker auto-reconnect |
| `[worker] mqtt error: connack timeout` | broker publik padat | abaikan, reconnect otomatis tiap 2 detik (sudah terbukti) |
| Marker NODE-01 jadi OFFLINE setelah mock | LWT "offline" dari mock saat keluar | jalankan ulang `seed.sql` (blok 2b me-reset status) |
| Grafik kosong | seed lama | jalankan ulang `seed.sql` |
| Port 3000/3001 dipakai | proses lama | `Get-NetTCPConnection -LocalPort 3000 \| Select OwningProcess` lalu `Stop-Process` |
| Android gagal konek di HP fisik | BASE_URL masih `10.0.2.2` | ganti ke IP laptop di `api/RetrofitClient.kt` |

## Setelah demo

```powershell
& "C:\Users\Admin\pgsql15\pgsql\bin\psql.exe" -h localhost -p 5433 -U postgres -d ecostream `
  -f "D:\Semester V\Manajemen Proyek Perangkat Lunak\WBS 1.3.2\seed.sql"
```

Seed bersifat reset: telemetri 26 jam terakhir, 1 alert OPEN, status koneksi baseline,
dan alert sisa uji live dihapus.
