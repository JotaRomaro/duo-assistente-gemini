@echo off
setlocal
cd /d "%~dp0"
python "%~dp0comparar-apis.py" %*
set "RESULT=%ERRORLEVEL%"
echo.
if not "%RESULT%"=="0" echo O teste terminou com erro. Veja a mensagem acima.
pause
exit /b %RESULT%
