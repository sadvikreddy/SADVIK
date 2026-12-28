@echo off
cd /d "%~dp0"
title Lakshmi Weddings app
start "" /min cmd /c "timeout /t 2 >nul & start http://localhost:3000"
node server.js
pause
