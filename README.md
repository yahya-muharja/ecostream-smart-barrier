# EcoStream — Smart Trash Barrier IoT

Barrier sampah pintar bertenaga surya untuk memantau kapasitas dan posisi perangkap
sampah di kanal Kabupaten Bengkalis secara real-time. Sistem terdiri dari node IoT
(ESP32 + sensor), backend REST API + MQTT worker, dashboard WebGIS untuk DLH, dan
aplikasi Android untuk petugas lapangan.

Proyek Kelompok 1, D4 Rekayasa Perangkat Lunak, Politeknik Negeri Bengkalis —
T.A. 2026/2027, mata kuliah Manajemen Proyek Perangkat Lunak (MPPL).

> **Status:** selesai sebagai prototipe fungsional end-to-end (UAS MPPL, 18 Des 2026).
> Backend berjalan lokal di laptop (`localhost`) untuk demo; deployment ke
> VPS/domain ber-HTTPS adalah langkah produksi berikutnya.

## Daftar isi

- [Tim](#tim)
- [Gambaran sistem](#gambaran-sistem)
- [Fitur](#fitur)
- [Teknologi](#teknologi)
- [Arsitektur dan alur data](#arsitektur-dan-alur-data)
- [Struktur folder](#struktur-folder)
- [Prasyarat](#prasyarat)
- [Menjalankan secara lokal](#menjalankan-secara-lokal)
- [Akun demo](#akun-demo)
- [Endpoint API](#endpoint-api)
- [Design system dan tema](#design-system-dan-tema)
- [Pengujian](#pengujian)
- [Panduan demo](#panduan-demo)
- [Masalah umum](#masalah-umum)
- [Kontribusi](#kontribusi)

## Tim

| Nama | NIM | Peran | Email | Nomor HP/WA |
|------|-----|-------|-------|-------------|
| Yahya Muharja | 6304240060 | Project Manager / Hustler | ymid426@gmail.com | 0895601650343 |
| Muthohhirin Hakimi | 6304240061 | UI/UX & Mobile Kotlin / Hipster | mthnkimi@gmail.com | 081365887417 |
| Ratmawati | 6304240074 | IoT & Backend / Hacker | ratmawati310805@gmail.com | 082283520141 |

Dosen pengampu: Muhammad Ridho Nosa, S.T., M.Kom.

## Gambaran sistem

Perangkat dipasang melintang di kanal sebagai perangkap sampah berbentuk **V-shape
(45°–60°)**. Setiap node mengukur:

| Komponen | Fungsi |
|----------|--------|
| ESP32-WROOM-32 | Mikrokontroler utama node |
| JSN-SR04T V3.0 (jarak 20–600 cm) | Mengukur jarak permukaan sampah → kapasitas kantong (%) |
| Load Cell 20 kg + HX711 | Mengukur massa sampah terperangkap (kg) |
| GPS NEO-6M | Posisi node; drift > 25 m dari titik awal memicu alert geofence (Haversine) |
| Panel surya 10 Wp + TP4056 + 2×18650 | Daya otonom node |
| Box ABS IP65 (200×120×75 mm) | Pelindung elektronik |

Data dikirim via MQTT setiap **15 menit** ke backend, disimpan di PostgreSQL, lalu
ditampilkan di WebGIS (peta + grafik) dan aplikasi Android petugas. Status kapasitas:
`< 60%` **NORMAL**, `60–79%` **WARNING**, `>= 80%` **CRITICAL** (alert dibuat
otomatis, petugas mengevakuasi dari tepi darat sesuai prosedur K3).

## Fitur

### WebGIS (React) — untuk staf DLH

- Login dengan JWT; peta Leaflet + **marker clustering** (badge jumlah unit) dengan
  daftar unit di sisi kanan sebagai alternatif akses keyboard/screen-reader
- KPI: node aktif (LWT), jumlah node kritis, alert OPEN, total sampah terevakuasi
- Detail node + grafik tren telemetri (Chart.js)
- **Pusat Peringatan**: daftar alert dengan aksi acknowledge (form evakuasi sengaja
  hanya ada di mobile)
- **Laporan Evakuasi**: riwayat evakuasi + total berat, dengan foto bukti
- Skeleton loading, tabel→kartu di layar kecil, target sentuh ≥ 44px
- **Light & dark mode** mengikuti mode sistem (`prefers-color-scheme`)

### Android (Kotlin) — untuk petugas lapangan

- Splash → Login → 4 tab bawah: **Beranda, Alert, Evakuasi, Profil**
- Beranda: banner prioritas evakuasi, statistik, daftar unit berwarna per status
- Detail: metrik kapasitas/massa/baterai/drift GPS, grafik MPAndroidChart dengan
  garis ambang WARNING 60% & CRITICAL 80%, peta mini osmdroid + lingkaran geofence 25 m
- Form bukti evakuasi K3: foto dari **kamera atau galeri** diunggah sungguhan ke backend
- Profil Petugas (nama, email, peran dari sesi login) + tombol **Keluar**
- Light & dark mode Material mengikuti mode sistem

### Backend & IoT

- REST API Express (11+ endpoint): auth JWT, RBAC (`ADMIN_DLH`, `FIELD_OFFICER`),
  rate limit, health check, upload foto bukti (multer)
- MQTT worker: subscribe telemetri/alert/status (LWT) → PostgreSQL + pembuatan alert
  otomatis saat kapasitas ≥ 80% atau drift ≥ 25 m
- Simulator `backend/mock_esp32.py` — pengganti hardware untuk demo tanpa perangkat fisik

## Teknologi

| Lapisan | Teknologi |
|---------|-----------|
| WebGIS | React 19, react-scripts (CRA) 5, React Router 7, Leaflet 1.9 + markercluster, Chart.js 4, Axios |
| Android | Kotlin, XML Views + ViewBinding (bukan Compose), Material Components 1.14, Retrofit 2.11, osmdroid 6.1, MPAndroidChart 3.1, Navigation Component |
| Backend | Node.js, Express 4.19, `pg` 8, `mqtt` 5, `jsonwebtoken` 9, `bcryptjs`, `helmet`, `multer` |
| Database | PostgreSQL 13+ (diuji 15.14), port proyek `5433` |
| MQTT | Broker publik `broker.emqx.io:1883` (demo); Mosquitto lokal direncanakan pasca-UAS |
| Simulator | Python 3 + `paho-mqtt` (hanya mode MQTT) |

Versi persis ada di `webgis/package.json`, `backend/package.json`, dan
`android/gradle/libs.versions.toml`.

## Arsitektur dan alur data

```
ESP32 / mock_esp32.py --MQTT--> broker.emqx.io --> backend/src/mqtt_worker.js --> PostgreSQL
                                                                              ^
                                                                      backend/src/server.js (:3000)
                                                                              |
                                                              WebGIS (browser) + Android (HP petugas)
```

Alur lengkap:

1. Node mengirim telemetri (kapasitas, massa, baterai, posisi) tiap 15 menit ke
   topik `ecostream/device/<device_id>/telemetry`.
2. Worker menyimpan telemetri dan mengevaluasi ambang: ≥ 80% atau drift ≥ 25 m
   membuat alert baru; pesan `status` (termasuk LWT) memperbarui status online node.
3. WebGIS dan Android membaca data lewat REST API ber-JWT (Bearer token).
4. Petugas mengirim laporan evakuasi (+ foto) dari Android → alert terkait berubah
   menjadi `RESOLVED`; admin DLH dapat mengirim perintah ke perangkat lewat
   `POST /api/barriers/:device_id/cmd` (topik `ecostream/device/<device_id>/cmd`).

Topik MQTT yang dipakai: `.../telemetry`, `.../alert`, `.../status` (LWT retained),
`.../cmd`.

## Struktur folder

```
ecostream-smart-barrier/
├── README.md                  # dokumentasi ini
├── DEMO_STEPS.md              # urutan naskah demo UAS (±6 menit)
├── .gitignore                 # node_modules, build, .env, log, upload runtime
│
├── backend/                   # REST API + MQTT worker (Node.js/Express)
│   ├── src/
│   │   ├── server.js          # entrypoint API (port 3000)
│   │   ├── app.js             # semua route, auth JWT + RBAC, rate limit, upload foto
│   │   ├── db.js              # pool koneksi PostgreSQL
│   │   ├── mqtt_client.js     # client MQTT bersama
│   │   └── mqtt_worker.js     # ingest telemetri → DB + pembuatan alert otomatis
│   ├── postman/               # koleksi Postman + bukti hasil run terakhir
│   ├── mock_esp32.py          # simulator node ESP32 (telemetri/alert/LWT/cmd)
│   ├── start_demo.ps1         # nyalakan API + worker sekaligus (sekaligus stop_demo.ps1)
│   ├── test_api.mjs           # smoke test API: npm test
│   ├── test_db_only.mjs       # smoke test koneksi DB saja
│   ├── package.json
│   └── .env.example           # contoh konfigurasi (salin menjadi .env)
│
├── db/                        # skema dan data PostgreSQL
│   ├── ecostream_migration.sql# skema 5 tabel (users, barriers, telemetry, alerts, evacuations)
│   ├── seed.sql               # data demo: geser jendela 26 jam, 96 telemetri, 1 alert OPEN
│   ├── verify_db.sql          # query verifikasi hasil instalasi (6 pemeriksaan)
│   └── README.md              # cara menjalankan PostgreSQL portable lokal
│
├── webgis/                    # dashboard React (Create React App)
│   ├── public/                # logo EcoStream, favicon, manifest PWA, index.html
│   ├── src/
│   │   ├── api/               # axios.js (API base dari host halaman, port 3000) + endpoints.js
│   │   ├── components/        # AppShell (layout+sidebar), MapView (peta+clustering),
│   │   │                      #   TelemetryChart, StatusBadge, Logo
│   │   ├── contexts/          # AuthContext — sesi login WebGIS
│   │   ├── hooks/             # hook bersama
│   │   ├── pages/             # LoginPage, MapPage, DetailPage, AlertsPage,
│   │   │                      #   ReportsPage (laporan evakuasi), AboutPage (profil tim)
│   │   ├── App.jsx            # routing React Router + proteksi halaman
│   │   ├── index.css          # design system: token --eco-* (light + dark scheme)
│   │   └── index.js           # entrypoint
│   ├── serve-build.js         # server statis untuk hasil build (port 3002)
│   ├── package.json
│   └── .env.example           # PORT=3001, BROWSER=none
│
└── android/                   # aplikasi petugas (Kotlin, XML Views)
    ├── app/
    │   ├── build.gradle.kts           # applicationId, BuildConfig API_BASE_URL (-PecoApiUrl)
    │   └── src/main/
    │       ├── AndroidManifest.xml    # permission internet/kamera, FileProvider foto
    │       ├── java/id/polbeng/ecostream/
    │       │   ├── api/               # ApiService (Retrofit) + RetrofitClient
    │       │   ├── model/Models.kt    # User, Barrier, Telemetry, Alert, Evacuation, …
    │       │   ├── repo/EcoRepository.kt
    │       │   ├── util/TokenManager.kt   # simpan token JWT + JSON user (SharedPreferences)
    │       │   └── ui/
    │       │       ├── login/         # LoginActivity + ViewModel
    │       │       ├── barrier/       # BarrierListActivity, Beranda, Detail + form evakuasi
    │       │       ├── alert/         # daftar peringatan + acknowledge
    │       │       └── about/         # Profil Petugas + tombol Keluar + profil developer
    │       └── res/
    │           ├── layout/            # XML layout semua layar (ViewBinding)
    │           ├── values/            # colors.xml + themes.xml tema terang (token eco_*)
    │           ├── values-night/      # override token eco_* + tema gelap DayNight
    │           ├── color/             # selector tint bottom navigation
    │           ├── drawable*/          # ikon launcher adaptif per-density + background UI
    │           ├── mipmap-*/          # ikon launcher legacy per-density
    │           ├── menu/ navigation/ xml/
    │           └── font/              # Poppins TTF (bundel lokal)
    ├── gradle/libs.versions.toml      # katalog versi dependency
    └── build.gradle.kts
```

## Prasyarat

- **Node.js 18+** (backend & WebGIS)
- **PostgreSQL 13+** — proyek memakai port `5433`; cara menjalankan PostgreSQL
  portable Windows ada di [`db/README.md`](db/README.md)
- **Android Studio** dengan SDK (compileSdk 37, minSdk 24 = Android 7.0+),
  atau cukup terminal + JDK 17 untuk build via Gradle
- **Python 3.10+** hanya untuk simulator sensor (opsional):
  `pip install paho-mqtt`
- **PowerShell** (Windows) — semua perintah di README ini untuk PowerShell

## Menjalankan secara lokal

Empat langkah berikut dijalankan dari root repo; backend dan WebGIS perlu
terminal terpisah. Semua perintah PowerShell.

### 1. Database

```powershell
createdb -h localhost -p 5433 -U postgres ecostream
psql -h localhost -p 5433 -U postgres -d ecostream -f db/ecostream_migration.sql
psql -h localhost -p 5433 -U postgres -d ecostream -f db/seed.sql
```

`seed.sql` bersifat reset: menggeser jendela data 26 jam ke sekarang (96 telemetri
dari 3 node + 1 alert `OPEN`). Jalankan lagi sebelum demo bila grafik kosong.
Detail PostgreSQL portable: [`db/README.md`](db/README.md).

### 2. Backend (REST API + MQTT worker)

```powershell
cd backend
Copy-Item .env.example .env   # lalu sesuaikan DATABASE_URL & JWT_SECRET (min. 32 karakter)
npm install
node src/server.js            # terminal 1 — REST API
node src/mqtt_worker.js       # terminal 2 — ingest MQTT live
```

Sekali jalan (API + worker): `powershell -ExecutionPolicy Bypass -File .\start_demo.ps1`
(matikan dengan `stop_demo.ps1`).

- API: <http://localhost:3000/api>
- Health: <http://localhost:3000/api/health> — harus `database: CONNECTED`
  dan `mqtt_broker: CONNECTED`

Variabel di `backend/.env`: `DATABASE_URL`, `MQTT_URL`
(default broker publik `mqtt://broker.emqx.io:1883`), `JWT_SECRET`, `PORT` (3000).

**Simulator sensor** (terminal 3, pengganti hardware saat demo):

```powershell
cd backend
python mock_esp32.py --selftest
python mock_esp32.py --transport mqtt --broker broker.emqx.io --scenario cycle --interval 2 --count 4
```

Skenario: `cycle` (berputar naik/turun), `critical` (kapasitas ≥ 80% untuk memicu
alert), `stdout` (NDJSON tanpa broker).

### 3. WebGIS

```powershell
cd webgis
Copy-Item .env.example .env   # PORT=3001 agar tidak bentrok dengan backend
npm install --legacy-peer-deps
npm start
```

Buka <http://localhost:3001>. `--legacy-peer-deps` diperlukan karena template CRA
memakai `react@19` sementara `@testing-library/react` masih `react@18`.

Tanpa dev server: `npm run build` lalu `node serve-build.js` (port 3002).
WebGIS mengambil API dari host halamannya sendiri + port 3000
(`window.location.hostname:3000`), jadi membuka WebGIS dari IP lain pun tetap
menunjuk backend yang benar selama port 3000 bisa dijangkau.

### 4. Android

Buka folder `android/` di Android Studio lalu jalankan konfigurasi `app`, atau
build dari terminal. URL API dipilih saat build lewat properti Gradle `ecoApiUrl`
(`API_BASE_URL` di `BuildConfig`):

| Skenario | Build | Keterangan |
|----------|-------|------------|
| Emulator (default) | `./gradlew :app:assembleDebug` | `http://10.0.2.2:3000/api/` — alias emulator ke localhost laptop |
| HP fisik via USB | `-PecoApiUrl=http://127.0.0.1:3000/api/` + `adb reverse` | Tanpa WiFi; reverse perlu diulang tiap colok ulang |
| HP fisik via WiFi | `-PecoApiUrl=http://<IP-WiFi-laptop>:3000/api/` | Satu WiFi dengan laptop; port 3000 harus lolos firewall |

```powershell
cd android
.\gradlew.bat :app:assembleDebug -PecoApiUrl=http://127.0.0.1:3000/api/
adb reverse tcp:3000 tcp:3000
adb install -r app\build\outputs\apk\debug\app-debug.apk
```

> **`adb` tidak dikenali?** Folder `platform-tools` SDK biasanya belum masuk PATH
> PowerShell. Pakai path lengkap sesaat:
> `& "C:\Users\Admin\AppData\Local\Android\Sdk\platform-tools\adb.exe" devices`,
> atau tambahkan permanen:
> `$env:Path += ";C:\Users\Admin\AppData\Local\Android\Sdk\platform-tools"`
> (sesi ini) / `[Environment]::SetEnvironmentVariable("Path", $env:Path + ";C:\Users\Admin\AppData\Local\Android\Sdk\platform-tools", "User")` (semua terminal baru).

Kenapa URL tidak bisa `localhost` di HP? `127.0.0.1` di HP menunjuk ke HP itu
sendiri — makanya dipakai `adb reverse` (USB) atau IP laptop (WiFi). Di produksi,
URL diganti alamat server HTTPS dan tidak butuh laptop sama sekali.

## Akun demo

| Email | Password | Peran |
|-------|----------|-------|
| admin.dlh@bengkaliskab.go.id | `EcoStream#2026` | ADMIN_DLH |
| petugas1@bengkaliskab.go.id | `EcoStream#2026` | FIELD_OFFICER |

Login mengembalikan JWT (Bearer) yang disimpan WebGIS/Android; endpoint sensitif
menolak tanpa token (401) atau dengan peran yang salah (403).

## Endpoint API

Base: `http://<host>:3000`. Semua endpoint kecuali `/api/health` dan
`/api/auth/login` memerlukan header `Authorization: Bearer <JWT>`.

| Metode | Path | Fungsi |
|--------|------|--------|
| GET | `/api/health` | Status server, database, broker MQTT |
| POST | `/api/auth/login` | Login → JWT + data user |
| GET | `/api/barriers` | Daftar barrier + status terakhir |
| GET | `/api/barriers/:device_id` | Detail satu barrier |
| GET | `/api/barriers/:device_id/telemetry?range=24h` | Telemetri (`1h`, `24h`, `7d`, `30d`) |
| POST | `/api/barriers/:device_id/cmd` | Kirim perintah MQTT ke perangkat |
| GET | `/api/alerts?status=OPEN` | Daftar alert (`OPEN`, `ACKNOWLEDGED`, `RESOLVED`) |
| PATCH | `/api/alerts/:alert_id` | Ubah status alert (acknowledge dsb.) |
| GET | `/api/evacuations` | Riwayat evakuasi + total berat |
| POST | `/api/evacuations` | Lapor evakuasi; alert terkait otomatis `RESOLVED` |
| POST | `/api/uploads` | Unggah foto bukti evakuasi (multipart) |
| POST | `/api/users/fcm-token` | Daftarkan token FCM perangkat petugas |

Koleksi siap pakai: `backend/postman/EcoStream_Mobile2.postman_collection.json`
(13 request, sudah terverifikasi run penuh).

## Design system dan tema

Brand EcoStream v2.0 — teal `#0D9488`, navy `#1E3A5F`, hijau `#10B981`,
amber `#F59E0B`, merah `#EF4444`, latar `#F8FAFC`; tipografi **Poppins** di kedua
platform. Warna dipakai lewat *semantic tokens*, bukan hex lepas:

- WebGIS: CSS variables `--eco-primary`, `--eco-bg`, `--eco-surface`,
  `--eco-heading`, `--eco-text*`, `--eco-border*`, `--eco-status-*`,
  `--eco-*-container`, dst. di `:root` (`webgis/src/index.css`)
- Android: token `@color/eco_*` di `values/colors.xml` (terang) dan
  `values-night/colors.xml` (gelap), tema `Theme.EcoStream` DayNight

Keduanya mendukung **light & dark mode mengikuti sistem**: WebGIS lewat
`prefers-color-scheme`, Android lewat konfigurasi night sistem. Token yang sama
berlaku di kedua mode — yang berubah hanya nilainya (mis. permukaan terang
`#FFFFFF` → gelap `#1E293B`), sehingga kontras tetap terjaga. Sisa hex yang
disengaja: gradasi brand (hero login, banner prioritas), warna canvas Chart.js,
dan ikon launcher.

## Pengujian

```powershell
cd backend
npm test                    # smoke test API (test_api.mjs)
```

- `db/verify_db.sql` — 6 pemeriksaan skema & data setelah instalasi/seed
- Koleksi Postman di `backend/postman/` untuk pengujian manual semua endpoint
- Simulator: `python backend/mock_esp32.py --selftest`

## Panduan demo

Urutan tampil ±6 menit ada di [`DEMO_STEPS.md`](DEMO_STEPS.md). Path di file itu
sudah disamakan dengan struktur repo (`db/seed.sql`, `backend/src/server.js`,
`backend/mock_esp32.py`).

**Deployment (WBS 1.5.1, Rp0):** artefak siap pakai di `backend/Dockerfile`,
`backend/render.yaml`, `backend/.env.example`, `webgis/vercel.json`. WebGIS statis
diterbitkan ke branch `gh-pages` (aktifkan di Settings → Pages). Langkah deploy
lengkap ada di laporan WBS 1.5.1.

Sebelum demo, reset data:

```powershell
psql -h localhost -p 5433 -U postgres -d ecostream -f db/seed.sql
```

## Masalah umum

| Gejala | Sebab | Solusi |
|--------|-------|--------|
| `adb` tidak dikenali | `platform-tools` belum di PATH | pakai path lengkap SDK atau tambahkan ke PATH (lihat langkah Android) |
| `ECONNREFUSED 5433` | PostgreSQL belum jalan | nyalakan server, lihat `db/README.md` |
| `/api/health` → `database: DISCONNECTED` | `DATABASE_URL` salah | periksa `backend/.env` |
| `/api/health` → `mqtt_broker: DISCONNECTED` | broker publik lambat | tunggu; worker reconnect otomatis |
| `401 Token JWT tidak valid` di semua layar Android | token tersimpan kedaluwarsa/berbeda secret | Keluar dari Profil lalu login ulang |
| Daftar kosong di HP fisik | URL API masih `10.0.2.2` (emulator) | build ulang dengan `127.0.0.1` + `adb reverse`, atau IP WiFi laptop |
| Grafik kosong | data seed kedaluwarsa | jalankan `db/seed.sql` |
| `npm start` gagal `ERESOLVE` | konflik peer React | pakai `npm install --legacy-peer-deps` |
| Login `429` | rate limit 50 percobaan / 5 menit | tunggu 5 menit |
| Port 3000/3001 sudah dipakai | proses lama masih jalan | temukan PID (`Get-NetTCPConnection -LocalPort 3000`) lalu `Stop-Process` |

## Kontribusi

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
`webgis/src/api`, `webgis/src/contexts`, dan dokumentasi → Yahya.

## Catatan

Repositori privat proyek TA/UAS. Backend saat ini hanya untuk demo lokal —
sebelum dipakai operasional perlu deployment HTTPS (VPS), broker MQTT pribadi,
dan rotasi `JWT_SECRET` produksi.
