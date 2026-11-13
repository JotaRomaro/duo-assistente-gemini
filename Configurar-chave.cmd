@echo off
cd /d "%~dp0"
if exist "..\projeto-gemini\.venv\Scripts\python.exe" (
 "..\projeto-gemini\.venv\Scripts\python.exe" -B server\credentials.py --configure
) else if exist ".venv\Scripts\python.exe" (
 ".venv\Scripts\python.exe" -B server\credentials.py --configure
) else (
 python -B server\credentials.py --configure
)
