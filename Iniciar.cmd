@echo off
cd /d "%~dp0"
if exist "..\projeto-gemini\.venv\Scripts\python.exe" (
  "..\projeto-gemini\.venv\Scripts\python.exe" -c "import google.genai" >nul 2>&1
  if not errorlevel 1 (
    "..\projeto-gemini\.venv\Scripts\python.exe" -B server\server.py
    goto fim
  )
)
if not exist ".venv\Scripts\python.exe" (
  python -m venv .venv
  if errorlevel 1 goto fim
)
.venv\Scripts\python.exe -m pip install -r requirements.txt --disable-pip-version-check
if errorlevel 1 goto fim
.venv\Scripts\python.exe -B server\server.py
:fim
pause
