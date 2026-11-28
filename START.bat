@echo off
cd /d "%~dp0"
where python >nul 2>nul
if errorlevel 1 (echo Python 3 is required. Install Python from python.org and try again. & pause & exit /b 1)
start "" cmd /c "timeout /t 2 >nul & start http://127.0.0.1:8000/portal.html"
python server.py
pause
