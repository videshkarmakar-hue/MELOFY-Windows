@echo off
title MELOFY WINDOWS - GITHUB AUTO PUSH AGENT

cd /d "%~dp0"

powershell.exe -NoProfile -ExecutionPolicy Bypass -File "%~dp0auto-push.ps1"

pause
