@echo off
title Build Master Empire Windows (.exe)
echo Installation des dependances Electron...
call npm install
echo Generation de Master-Empire-Setup-1.0.0.exe...
call npm run build:win
echo.
echo Termine ! Le fichier .exe se trouve dans le dossier dist-win\
pause
