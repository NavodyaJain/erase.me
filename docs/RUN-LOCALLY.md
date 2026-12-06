# Run Erase.me locally (Windows, PowerShell)

Needs Docker Desktop (running), Node 22.12 or newer, pnpm and Python 3.12 or newer. `make` is not needed.

## First time only
Folder: `D:\erase-me`
```powershell
cd D:\erase-me
if (-not (Test-Path .env)) { Copy-Item .env.example .env }   # never overwrites your .env
pnpm install
cd services\ai
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -e ".[dev]"
```
Sign-in needs `GOOGLE_CLIENT_ID` and `GOOGLE_CLIENT_SECRET` in `.env`; connecting an inbox also needs `TOKEN_MASTER_KEY`.
Keep `ALLOW_REAL_SEND=false`: sends are then test sends. To send for real from your own account, see ADR 0020 (`REAL_SEND_ALLOWLIST`).

## Terminal 1: database and cache
```powershell
cd D:\erase-me
docker compose up -d --wait
pnpm --filter @erase/api db:migrate
```
Success: both containers `Healthy`, then `Migrations applied.`
Stop: `docker compose stop` (keeps your data). This terminal is then free.

## Terminal 2: API (port 4000)
```powershell
cd D:\erase-me
pnpm --filter @erase/api build
pnpm --filter @erase/api start
```
Success: `catalog synced`, then `Server listening at http://[ip]:4000` (the log hides the address). Stop: `Ctrl+C`.
Run both lines again after changing API code.
(`pnpm --filter @erase/api dev` reloads on change, but after Google it lands on the developer page, not the web app.)

## Terminal 3: AI service (port 8000)
```powershell
cd D:\erase-me\services\ai
.\.venv\Scripts\python.exe -m uvicorn app.main:app --port 8000
```
Success: `Uvicorn running on http://127.0.0.1:8000`. Stop: `Ctrl+C`.
It only answers a health check for now.

## Terminal 4: web (port 3000)
```powershell
cd D:\erase-me
pnpm --filter @erase/web dev
```
Success: `Ready`; open <http://localhost:3000>. Stop: `Ctrl+C`.
`next dev` writes an `apps/web/AGENTS.md` file on its own; leave it uncommitted or delete it.

## Check everything is running
```powershell
cd D:\erase-me
docker compose ps --format "table {{.Service}}\t{{.Status}}"
$checks = [ordered]@{
  'API'      = 'http://localhost:4000/healthz'
  'API + DB' = 'http://localhost:4000/readyz'
  'AI'       = 'http://localhost:8000/healthz'
  'Web'      = 'http://localhost:3000'
}
foreach ($c in $checks.GetEnumerator()) {
  try { $r = Invoke-WebRequest $c.Value -UseBasicParsing -TimeoutSec 60; "OK    $($c.Key) ($($r.StatusCode))" }
  catch { "DOWN  $($c.Key)" }
}
```
Success: `postgres` and `redis` are `healthy`, and four `OK` lines. The first web check can take a while.

## Stop everything
```powershell
cd D:\erase-me
Get-NetTCPConnection -State Listen -LocalPort 3000,4000,8000 -ErrorAction SilentlyContinue |
  Select-Object -ExpandProperty OwningProcess -Unique |
  Where-Object { (Get-Process -Id $_ -ErrorAction SilentlyContinue).ProcessName -in 'node','python' } |
  ForEach-Object { taskkill /PID $_ /T /F }
docker compose stop
```
This stops any Node or Python program on ports 3000, 4000 and 8000. Your data stays.
Do not use `docker compose down -v` unless you want to erase the local database.

If PowerShell refuses to run `pnpm` ("running scripts is disabled"), type `pnpm.cmd` instead.
