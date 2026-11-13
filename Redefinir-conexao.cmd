@echo off
cd /d "%~dp0"
if exist "..\projeto-gemini\.venv\Scripts\python.exe" (
 "..\projeto-gemini\.venv\Scripts\python.exe" -B server\connection.py --reset
) else if exist ".venv\Scripts\python.exe" (
 ".venv\Scripts\python.exe" -B server\connection.py --reset
) else (
 python -B server\connection.py --reset
)
