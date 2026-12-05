@echo off
cd /d "%~dp0"
if not exist node_modules\tiktok-live-connector call npm ci --no-audit --no-fund
start "" http://127.0.0.1:8810/
node server.mjs
pause
