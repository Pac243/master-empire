@echo off
chcp 65001 >nul
title Installation — Master Empire (Windows)

set "APP_URL=https://master-empire.vercel.app"
set "INSTALL_DIR=%LOCALAPPDATA%\MasterEmpire"
set "ICON_SRC=%~dp0master-empire.ico"
set "ICON_DST=%INSTALL_DIR%\master-empire.ico"

echo.
echo ============================================
echo   Installation de Master Empire pour Windows
echo ============================================
echo.

if not exist "%INSTALL_DIR%" mkdir "%INSTALL_DIR%"
copy /Y "%ICON_SRC%" "%ICON_DST%" >nul

set "BROWSER="
if exist "%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" set "BROWSER=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not defined BROWSER if exist "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" set "BROWSER=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not defined BROWSER if exist "%ProgramFiles%\Google\Chrome\Application\chrome.exe" set "BROWSER=%ProgramFiles%\Google\Chrome\Application\chrome.exe"
if not defined BROWSER if exist "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" set "BROWSER=%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe"

if not defined BROWSER (
  echo Edge et Chrome n'ont pas ete trouves automatiquement.
  echo Creation d'un raccourci Internet sur le Bureau...
  (
    echo [InternetShortcut]
    echo URL=%APP_URL%
    echo IconFile=%ICON_DST%
    echo IconIndex=0
  ) > "%USERPROFILE%\Desktop\Master Empire.url"
  echo.
  echo Installation terminee ! Double-cliquez sur "Master Empire" sur votre Bureau.
  pause
  exit /b 0
)

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$WshShell = New-Object -ComObject WScript.Shell;" ^
  "$desktop = [Environment]::GetFolderPath('Desktop');" ^
  "$startMenu = [Environment]::GetFolderPath('Programs');" ^
  "foreach ($dir in @($desktop, $startMenu)) {" ^
  "  $sc = $WshShell.CreateShortcut((Join-Path $dir 'Master Empire.lnk'));" ^
  "  $sc.TargetPath = '%BROWSER%';" ^
  "  $sc.Arguments = '--app=%APP_URL%';" ^
  "  $sc.IconLocation = '%ICON_DST%,0';" ^
  "  $sc.Description = 'Master Empire — Formations et Services';" ^
  "  $sc.Save();" ^
  "}"

echo.
echo [OK] Master Empire a ete installe avec succes !
echo      - Raccourci cree sur le Bureau
echo      - Raccourci ajoute au Menu Demarrer
echo.
pause
