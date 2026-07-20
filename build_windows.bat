@echo off
REM ============================================================
REM  Baut die Windows-.exe fuer den Daheimburger Kalender.
REM
REM  Voraussetzung: Python 3.10+ ist installiert und im PATH
REM  (bei der Python-Installation "Add Python to PATH" anhaken).
REM
REM  Bedienung: einfach diese Datei doppelklicken.
REM  Ergebnis:  dist\DaheimburgerKalender.exe
REM ============================================================
setlocal
cd /d "%~dp0"

echo.
echo [1/3] Virtuelle Umgebung vorbereiten...
if not exist ".venv\Scripts\python.exe" (
    python -m venv .venv
    if errorlevel 1 goto :error
)

echo [2/3] Abhaengigkeiten installieren...
".venv\Scripts\python.exe" -m pip install --upgrade pip >nul
".venv\Scripts\python.exe" -m pip install -r requirements.txt pyinstaller
if errorlevel 1 goto :error

echo [3/3] .exe bauen (das kann ein paar Minuten dauern)...
".venv\Scripts\pyinstaller.exe" --noconfirm --onefile --windowed ^
    --name DaheimburgerKalender ^
    --add-data "app\templates;app\templates" ^
    --add-data "app\static;app\static" ^
    launcher.py
if errorlevel 1 goto :error

echo.
echo ============================================================
echo  Fertig! Die App liegt hier:
echo     dist\DaheimburgerKalender.exe
echo  Zum Weitergeben genuegt diese eine Datei.
echo ============================================================
echo.
pause
exit /b 0

:error
echo.
echo FEHLER beim Bauen. Bitte die Meldungen oben pruefen.
echo Haeufige Ursache: Python ist nicht installiert oder nicht im PATH.
echo.
pause
exit /b 1
