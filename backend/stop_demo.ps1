# stop_demo.ps1 — matikan REST API dan MQTT worker.
# PostgreSQL tidak dihentikan (dipakai bersama); lihat db\README.md bila perlu.
$ErrorActionPreference = 'Continue'

Get-CimInstance Win32_Process -Filter "Name='node.exe'" -ErrorAction SilentlyContinue |
  Where-Object { $_.CommandLine -match 'server\.js|mqtt_worker\.js' } |
  ForEach-Object {
    Write-Host ("stop node PID {0}" -f $_.ProcessId)
    Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
  }

Write-Host 'API dan worker dihentikan.'
