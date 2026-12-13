# start_demo.ps1 — nyalakan REST API + MQTT worker untuk demo.
# Pakai: powershell -ExecutionPolicy Bypass -File .\start_demo.ps1
# Prasyarat: PostgreSQL sudah jalan di port 5433 dan database sudah di-seed.
$ErrorActionPreference = 'Continue'
$root = $PSScriptRoot
$apiPort = 3000

Write-Host '[1] Hentikan API/worker lama'
Get-CimInstance Win32_Process -Filter "Name='node.exe'" -ErrorAction SilentlyContinue |
  Where-Object { $_.CommandLine -match 'server\.js|mqtt_worker\.js' } |
  ForEach-Object {
    Write-Host (" stop PID {0}" -f $_.ProcessId)
    Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
  }
Start-Sleep -Seconds 1

Write-Host '[2] Cek PostgreSQL port 5433'
$listening = Get-NetTCPConnection -LocalPort 5433 -State Listen -ErrorAction SilentlyContinue
if (-not $listening) {
  Write-Host ' PostgreSQL belum jalan. Jalankan dulu (sesuaikan folder data):' -ForegroundColor Red
  Write-Host '   pg_ctl start -D <folder-pgdata> -o "-p 5433"'
  Write-Host ' Atau lihat db\README.md.'
  exit 1
}
Write-Host ' PostgreSQL OK' -ForegroundColor Green

if (-not (Test-Path (Join-Path $root '.env'))) {
  Copy-Item (Join-Path $root '.env.example') (Join-Path $root '.env')
  Write-Host ' .env dibuat dari .env.example'
}

Write-Host '[3] Nyalakan REST API'
Start-Process node -ArgumentList 'src/server.js' -WorkingDirectory $root `
  -RedirectStandardOutput (Join-Path $root 'api_stdout.log') `
  -RedirectStandardError (Join-Path $root 'api_stderr.log') -WindowStyle Hidden

$health = $null
for ($i = 0; $i -lt 20; $i++) {
  Start-Sleep -Milliseconds 800
  try {
    $health = Invoke-RestMethod "http://localhost:$apiPort/api/health" -TimeoutSec 3
    break
  } catch { }
}
if (-not $health) {
  Write-Host ' API gagal start. 20 baris terakhir api_stderr.log:' -ForegroundColor Red
  Get-Content (Join-Path $root 'api_stderr.log') -Tail 20 -ErrorAction SilentlyContinue
  exit 1
}
Write-Host (" API OK: database={0} mqtt={1}" -f $health.database, $health.mqtt_broker) -ForegroundColor Green

Write-Host '[4] Nyalakan MQTT worker'
Start-Process node -ArgumentList 'src/mqtt_worker.js' -WorkingDirectory $root `
  -RedirectStandardOutput (Join-Path $root 'worker_stdout.log') `
  -RedirectStandardError (Join-Path $root 'worker_stderr.log') -WindowStyle Hidden
Start-Sleep -Seconds 3
Get-Content (Join-Path $root 'worker_stdout.log') -Tail 5 -ErrorAction SilentlyContinue

Write-Host ''
Write-Host '[5] SIAP' -ForegroundColor Green
Write-Host " REST API : http://localhost:$apiPort/api"
Write-Host " Health   : http://localhost:$apiPort/api/health"
Write-Host ' Postman  : backend\postman\EcoStream_Mobile2.postman_collection.json'
Write-Host ''
Write-Host ' Matikan: powershell -ExecutionPolicy Bypass -File .\stop_demo.ps1'
