@echo off
setlocal
cd /d "%~dp0"

where node >nul 2>nul
if %errorlevel% equ 0 (
  start "Lucifer Weddings Local Server" node "%~dp0serve-local.js"
  goto open_browser
)

where py >nul 2>nul
if %errorlevel% equ 0 (
  start "Lucifer Weddings Local Server" py -3 -m http.server 8000 --bind 127.0.0.1
  goto open_browser
)

where python >nul 2>nul
if %errorlevel% equ 0 (
  start "Lucifer Weddings Local Server" python -m http.server 8000 --bind 127.0.0.1
  goto open_browser
)

echo Node.js or Python 3 is required to run the local website.
echo Install Node.js from https://nodejs.org/ or Python from https://www.python.org/downloads/.
pause
exit /b 1

:open_browser
timeout /t 2 /nobreak >nul
start "" http://127.0.0.1:8000/
echo Local server is running at http://127.0.0.1:8000/
echo Close the server window to stop it.
endlocal
