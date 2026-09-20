# Останавливает запущенный экземпляр приложения.
# Нужно перед импортом данных: `npm run db:import` пишет в ту же базу, что и приложение,
# а открытая база может дать SQLITE_BUSY.
#
# Запуск: powershell -ExecutionPolicy Bypass -File scripts/stop-app.ps1
$procs = Get-CimInstance Win32_Process -Filter "name='electron.exe'" |
  Where-Object { $_.CommandLine -like '*MyWorkSpace-v2*' }

if (-not $procs) {
  Write-Output 'no matching electron processes'
} else {
  foreach ($p in $procs) {
    Write-Output ("stopping PID {0}" -f $p.ProcessId)
    Stop-Process -Id $p.ProcessId -Force -ErrorAction SilentlyContinue
  }
}

Start-Sleep -Seconds 2

Write-Output '--- remaining electron.exe ---'
$left = Get-CimInstance Win32_Process -Filter "name='electron.exe'" |
  Where-Object { $_.CommandLine -like '*MyWorkSpace-v2*' }
if (-not $left) {
  Write-Output 'none (app closed)'
} else {
  $left | Select-Object ProcessId | Format-Table -AutoSize
}
