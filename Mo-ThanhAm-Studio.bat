@echo off
title ThanhAm Studio
cd /d "%~dp0"
set "PATH=C:\Program Files\nodejs;%PATH%"
echo Dang khoi dong ThanhAm Studio...
start "" http://localhost:5173/
npm run dev -- --port 5173
pause
