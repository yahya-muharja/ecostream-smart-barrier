# EcoStream — Smart Trash Barrier IoT

Barrier sampah pintar bertenaga surya untuk memantau kapasitas dan posisi perangkap
sampah di kanal Kabupaten Bengkalis. Proyek Kelompok 1, D4 Rekayasa Perangkat Lunak,
Politeknik Negeri Bengkalis — T.A. 2026/2027.

## Anggota

| Nama | NIM | Peran |
|------|-----|-------|
| Yahya Muharja | 6304240060 | Project Manager / Hustler |
| Muthohhirin Hakimi | 6304240061 | UI-UX & Mobile (Kotlin) / Hipster |
| Ratmawati | 6304240074 | IoT & Backend / Hacker |

Dosen pengampu: Muhammad Ridho Nosa, S.T., M.Kom.

## Struktur repositori

```unknown
.
├── backend/     REST API Express + MQTT worker (ingest telemetri)
├── db/          Skema, seed, dan query verifikasi PostgreSQL
├── webgis/      Dashboard WebGIS (React + Leaflet + Chart.js)
└── android/     Aplikasi petugas (Kotlin, Retrofit, MPAndroidChart)
```

## Prasyarat

- Node.js 18+
- PostgreSQL 13+ (diuji 15.14), port default proyek `5433`
- Android Studio (compileSdk 37, minSdk 24) untuk aplikasi Android
- Python 3.10+ hanya untuk simulator sensor (opsional)

## Menjalankan

Tiga langkah, semuanya dari root repo.

### 1. Database

```powershell
createdb -h localhost -p 5433 -U postgres ecostream
psql -h localhost -p 5433 -U postgres -d ecostream -f db/ecostream_migration.sql
psql -h localhost -p 5433 -U postgres -d ecostream -f db/seed.sql
```

Detail, termasuk cara menyalakan PostgreSQL portable: [`db/README.md`](db/README.md).

### 2. Backend (REST API + MQTT worker)

```powershell
cd backend
Copy-Item .env.example .env
npm install
node src/server.js     # terminal 1
node src/mqtt_worker.js # terminal 2, untuk data sensor live
```

Atau sekali jalan: `powershell -ExecutionPolicy Bypass -File .\start_demo.ps1`.

- API: <http://localhost:3000/api>
- Health: <http://localhost:3000/api/health>

### 3. WebGIS

```powershell
cd webgis
Copy-Item .env.example .env
npm install --legacy-peer-deps
npm start
```

Buka <http://localhost:3001>. `--legacy-peer-deps` diperlukan karena template CRA
memakai `react@19` sementara `@testing-library/react` masih `react@18`.

Untuk demo tanpa dev server: `npm run build` lalu `node serve-build.js` (port 3002).

### 4. Android

Buka folder `android/` di Android Studio, jalankan konfigurasi `app` di emulator.
`local.properties` dibuat otomatis oleh Android Studio.

- Emulator: API diakses lewat `http://10.0.2.2:3000/api` (sudah default).
- HP fisik via USB (tanpa WiFi/firewall): build dengan URL localhost lalu teruskan port:
  ```powershell
  cd android
  .\gradlew.bat :app:assembleDebug -PecoApiUrl=http://127.0.0.1:3000/api/
  adb reverse tcp:3000 tcp:3000
  adb install -r app\build\outputs\apk\debug\app-debug.apk
  ```
- HP fisik via WiFi yang sama dengan laptop: build dengan `-PecoApiUrl=http://<IP-WiFi-laptop>:3000/api/`
  (cek IP lewat `ipconfig`), pastikan port 3000 tidak diblokir firewall.

## Akun demo

| Email | Password | Peran |
|---|---|---|
| admin.dlh@bengkaliskab.go.id | EcoStream#2026 | ADMIN_DLH |
| petugas1@bengkaliskab.go.id | EcoStream#2026 | FIELD_OFFICER |

## Endpoint utama

| Metode | Path | Fungsi |
|---|---|---|
| POST | `/api/auth/login` | Login, mengembalikan JWT |
| GET | `/api/barriers` | Daftar barrier + status terakhir |
| GET | `/api/barriers/:id` | Detail satu barrier |
| GET | `/api/barriers/:id/telemetry?range=24h` | Telemetri (`1h`, `24h`, `7d`, `30d`) |
| GET | `/api/alerts?status=OPEN` | Daftar alert |
| PATCH | `/api/alerts/:id` | Ubah status alert |
| POST | `/api/evacuations` | Lapor evakuasi, alert terkait jadi `RESOLVED` |
| GET | `/api/evacuations` | Riwayat evakuasi + total berat |
| POST | `/api/barriers/:id/cmd` | Kirim perintah MQTT ke perangkat |

Koleksi Postman: `backend/postman/EcoStream_Mobile2.postman_collection.json`.

## Alur integrasi

```unknown
ESP32 / mock sensor --MQTT--> broker.emqx.io --> mqtt_worker.js --> PostgreSQL
                                                                       ^
                                                                       |
                                                       REST API (:3000) +--> WebGIS / Android
```

Ambang kapasitas: `< 60%` NORMAL, `60–79%` WARNING, `>= 80%` CRITICAL.
Geofence default 25 m (Haversine). Interval kirim sensor 15 menit.

## Alur kontribusi

```powershell
git checkout main
git pull --rebase origin main
git checkout -b feat/nama-fitur
# ... kerja ...
git add -A
git commit -m "feat(webgis): tambah filter status"
git push -u origin feat/nama-fitur
```

Buka Pull Request, minta review, lalu **Squash and merge**. Jangan push langsung ke `main`.

Pemilik folder: `android/` → Muthohhirin; `backend/` dan `db/` → Ratmawati;
`webgis/src/api`, `webgis/src/contexts`, dan README → Yahya.

## Sebelum demo

```powershell
psql -h localhost -p 5433 -U postgres -d ecostream -f db/seed.sql
```

Seed menggeser jendela waktu ke sekarang (96 telemetri, 1 alert `OPEN`), jadi grafik
dan menu evakuasi selalu punya data.

## Masalah umum

| Gejala | Sebab | Solusi |
|---|---|---|
| `ECONNREFUSED 5433` | PostgreSQL belum jalan | nyalakan server, lihat `db/README.md` |
| `/api/health` → `database: DISCONNECTED` | `DATABASE_URL` salah | periksa `backend/.env` |
| `/api/health` → `mqtt_broker: DISCONNECTED` | broker publik lambat | tunggu, worker reconnect otomatis |
| Grafik kosong di WebGIS | data seed kedaluwarsa | jalankan `db/seed.sql` |
| WebGIS dari HP tidak konek | API di `localhost` | akses lewat IP laptop, buka port 3000 |
| `npm start` gagal `ERESOLVE` | konflik peer React | pakai `npm install --legacy-peer-deps` |
| Login 429 | rate limit 50 percobaan / 5 menit | tunggu 5 menit |
