@echo off
setlocal
cd /d "%~dp0"
set "DUO_PY=.venv\Scripts\python.exe"
call :pronto "%DUO_PY%"
if not errorlevel 1 goto iniciar
call :pronto "..\projeto-gemini\.venv\Scripts\python.exe"
if not errorlevel 1 (
  set "DUO_PY=..\projeto-gemini\.venv\Scripts\python.exe"
  goto iniciar
)
if exist "%DUO_PY%" goto instalar
py -3 -c "import sys; sys.exit(sys.version_info < (3,10))" >nul 2>&1
if not errorlevel 1 (
  py -3 -m venv .venv
) else (
  python -c "import sys; sys.exit(sys.version_info < (3,10))" >nul 2>&1
  if errorlevel 1 goto sem_python
  python -m venv .venv
)
if errorlevel 1 goto falha
:instalar
"%DUO_PY%" -m pip install -r requirements.txt --disable-pip-version-check
if errorlevel 1 goto falha
:iniciar
if "%DUO_TEST_GROQ%"=="1" (
  "%DUO_PY%" -c "import groq" >nul 2>&1
  if errorlevel 1 (
    "%DUO_PY%" -m pip install groq --disable-pip-version-check
    if errorlevel 1 goto falha
  )
)
"%DUO_PY%" -B server\server.py
if errorlevel 1 goto falha
exit /b 0
:pronto
if not exist "%~1" exit /b 1
"%~1" -c "from importlib.metadata import version; from pathlib import Path; from google import genai; import sys; sys.exit(sys.version_info < (3,10) or version('google-genai') != Path('requirements.txt').read_text().strip().split('==')[1])" >nul 2>&1
exit /b %errorlevel%
:sem_python
echo Instale o Python 3.10 ou superior com o iniciador py ou o comando python no PATH.
goto falha
:falha
echo Nao foi possivel iniciar o Duo Assistente. Confira a mensagem acima.
pause
exit /b 1
