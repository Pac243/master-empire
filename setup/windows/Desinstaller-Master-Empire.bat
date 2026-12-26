@echo off
chcp 65001 >nul
title Desinstallation — Master Empire

echo Suppression des raccourcis Master Empire...
if exist "%USERPROFILE%\Desktop\Master Empire.lnk" del /F /Q "%USERPROFILE%\Desktop\Master Empire.lnk"
if exist "%USERPROFILE%\Desktop\Master Empire.url" del /F /Q "%USERPROFILE%\Desktop\Master Empire.url"
if exist "%APPDATA%\Microsoft\Windows\Start Menu\Programs\Master Empire.lnk" del /F /Q "%APPDATA%\Microsoft\Windows\Start Menu\Programs\Master Empire.lnk"
if exist "%LOCALAPPDATA%\MasterEmpire" rmdir /S /Q "%LOCALAPPDATA%\MasterEmpire"

echo.
echo [OK] Master Empire a ete desinstalle.
pause
