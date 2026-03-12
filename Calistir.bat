@echo off
cd /d "%~dp0"
echo Magaza sitesi baslatiliyor...
echo Tarayicida ac: http://localhost:3000
echo Kapatmak icin bu pencereyi kapatin.
echo.
node server.js
pause
