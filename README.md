# EcoStream — Smart Trash Barrier IoT

Proyek Kelompok 1, D4 Rekayasa Perangkat Lunak, Politeknik Negeri Bengkalis.
Mata kuliah Manajemen Proyek Perangkat Lunak & Pemrograman Mobile II, T.A. 2026/2027.

## Anggota

| Nama | NIM | Peran |
|------|-----|-------|
| Yahya Muharja | 6304240060 | Project Manager / Hustler |
| Muthohhirin Hakimi | 6304240061 | UI-UX & Mobile (Kotlin) / Hipster |
| Ratmawati | 6304240074 | IoT & Backend / Hacker |

Dosen pengampu: Muhammad Ridho Nosa, S.T., M.Kom.

## Struktur repositori

```unknown
webgis/    Aplikasi WebGIS (React + Leaflet + Chart.js) — dashboard DLH
android/   Aplikasi Android petugas (Kotlin, Retrofit, MPAndroidChart)
```

Backend (Node.js REST API + MQTT worker), skema database, kontrak OpenAPI, mock ESP32,
dan laporan proyek berada di folder MPPL:

```unknown
D:\Semester V\Manajemen Proyek Perangkat Lunak\
├── WBS 1.2.2\schema.sql, seed.sql
├── WBS 1.2.5\openapi.yaml
├── WBS 1.3.1\mock_esp32.py
└── WBS 1.3.3\src\           <- REST API + MQTT worker
```

## Prasyarat

- Node.js 18+
- PostgreSQL 15 (port 5433)
- Android Studio (compileSdk 37, minSdk 24)
- Python 3.10+ (mock sensor, opsional)

## Menjalankan (4 terminal)

1. Database:

```powershell
& "C:\Users\Admin\pgsql15\pgsql\bin\postgres.exe" -D "C:\Users\Admin\pgsql15\pgdata" -p 5433
```

2. REST API:

```powershell
cd "D:\Semester V\Manajemen Proyek Perangkat Lunak\WBS 1.3.3"
node src/server.js
```

3. Worker MQTT (opsional, untuk data sensor live):

```powershell
cd "D:\Semester V\Manajemen Proyek Perangkat Lunak\WBS 1.3.3"
node src/mqtt_worker.js
```

4. WebGIS:

```powershell
cd webgis
npm install
npm start
```

WebGIS: <http://localhost:3001> · API: <http://localhost:3000/api>

### Android

Buka folder `android/` di Android Studio, jalankan `app` di emulator.
Emulator memakai `http://10.0.2.2:3000/api` (localhost mesin host).
Untuk HP fisik, ubah `BASE_URL` di `api/RetrofitClient.kt` ke IP laptop.

## Akun demo

| Email | Password | Peran |
|-------|----------|-------|
| admin.dlh@bengkaliskab.go.id | EcoStream#2026 | ADMIN_DLH |
| petugas1@bengkaliskab.go.id | EcoStream#2026 | FIELD_OFFICER |

## Reset data demo

```powershell
$env:PGPASSWORD = "postgres"
& "C:\Users\Admin\pgsql15\pgsql\bin\psql.exe" -h localhost -p 5433 -U postgres -d ecostream `
  -f "D:\Semester V\Manajemen Proyek Perangkat Lunak\WBS 1.3.2\seed.sql"
```

Seed menggeser jendela waktu ke sekarang (96 telemetri 24 jam terakhir, 1 alert OPEN),
sehingga grafik WebGIS dan menu evakuasi Android selalu punya data.

## Alur integrasi

```unknown
ESP32 / mock_esp32.py --MQTT--> broker.emqx.io --> mqtt_worker.js --> PostgreSQL
                                                                        ^
                                                                        |
                                                       REST API (:3000) -+--> WebGIS / Android
```
