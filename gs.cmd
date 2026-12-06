@echo off
rem Glitch Script launcher. Uses the Node.js that came with the installer, or the one on your PATH.
setlocal
if exist "%~dp0node.exe" ( "%~dp0node.exe" "%~dp0glitch.js" %* & exit /b %errorlevel% )
where node >nul 2>nul
if errorlevel 1 ( echo Glitch Script needs Node.js, and I could not find it. Install it from nodejs.org, or use the full Glitch Script installer. & exit /b 9 )
node "%~dp0glitch.js" %*
exit /b %errorlevel%
