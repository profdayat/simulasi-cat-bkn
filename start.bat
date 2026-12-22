@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if %errorlevel% neq 0 (
  echo [ERROR] Node.js tidak ditemukan di PATH.
  pause
  exit /b 1
)

if "%PORT%"=="" set PORT=3100
set URL=http://127.0.0.1:%PORT%/

echo =====================================================
echo   Simulasi CAT BKN Lokal - SKD CPNS (SQLite)
echo   Server : %URL%
echo   Tekan Ctrl+C untuk menghentikan server.
echo =====================================================

start "" cmd /c "timeout /t 2 /nobreak >nul && start %URL%"
node --no-warnings src/server.js
