@echo off
cd /d "%~dp0"
where py >nul 2>&1
if errorlevel 1 goto python
py -3 serve_demo.py %*
goto end
:python
python serve_demo.py %*
:end
pause
