@echo off
rem Drop combat log files on this, or just run it for the last two days of logs.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0ReadCombatLog.ps1" %*
pause
