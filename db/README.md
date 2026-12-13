# Database EcoStream

PostgreSQL 13+ (diuji 15.14). Semua perintah dijalankan dari **root repo**, path relatif.

## 1. Siapkan server PostgreSQL

Kalau PostgreSQL terpasang sebagai service Windows, cukup pastikan port-nya jalan:

```powershell
Get-NetTCPConnection -LocalPort 5433 -State Listen
```

Kalau memakai binary portable, jalankan dari folder `bin` PostgreSQL:

```powershell
.\pg_ctl.exe start -D "C:\path\ke\pgdata" -o "-p 5433" -l "C:\path\ke\postgres.log" -w
```

Port `5433` dipakai proyek ini agar tidak bentrok dengan instalasi lain. Kalau server
Anda di `5432`, ganti angka port pada perintah di bawah dan di `backend/.env`
(`DATABASE_URL`).

## 2. Buat database dan terapkan skema

```powershell
createdb -h localhost -p 5433 -U postgres ecostream
psql -h localhost -p 5433 -U postgres -d ecostream -f db/ecostream_migration.sql
```

## 3. Isi data demo

```powershell
psql -h localhost -p 5433 -U postgres -d ecostream -f db/seed.sql
```

`seed.sql` bersifat **reset jendela**, bukan akumulasi:

- menghapus telemetri 26 jam terakhir lalu menulis 96 baris (24 jam, interval 15 menit),
- mengembalikan status koneksi barrier ke baseline,
- menghapus alert sisa uji live, lalu menulis 1 alert `OPEN` di `ECOSTREAM-NODE-01`.

Aman dijalankan berulang. Jalankan sebelum demo supaya grafik dan menu evakuasi
selalu punya data.

## 4. Verifikasi

```powershell
psql -h localhost -p 5433 -U postgres -d ecostream -f db/verify_db.sql
```

Enam pemeriksaan harus `PASS`: tabel lengkap, jumlah baris, constraint kapasitas,
enum status, foreign key, dan index.

## 5. Reset cepat

```powershell
psql -h localhost -p 5433 -U postgres -d ecostream -f db/seed.sql
```

## Akun demo

| Email | Password | Peran |
|---|---|---|
| admin.dlh@bengkaliskab.go.id | EcoStream#2026 | ADMIN_DLH |
| petugas1@bengkaliskab.go.id | EcoStream#2026 | FIELD_OFFICER |

Hash password sudah ada di `seed.sql` (bcrypt). Ganti sebelum dipakai di luar demo.
