# Anleitung: Aus einer Webseite eine Windows-App (.exe) machen

Diese Anleitung dokumentiert **Schritt für Schritt**, was in diesem Projekt
(Daheimburger Öffnungszeiten-Kalender) notwendig war, um aus einer Webseite
eine eigenständige Windows-Anwendung (`DaheimburgerKalender.exe`) zu bauen.

Sie ist bewusst so geschrieben, dass man das Vorgehen **für jede beliebige
eigene Webseite nachmachen kann** — inklusive aller Python-Grundlagen
(virtuelle Umgebung, Abhängigkeiten, Projektstruktur).

---

## Inhaltsverzeichnis

1. [Das Grundprinzip — wie wird aus einer Webseite eine .exe?](#1-das-grundprinzip)
2. [Voraussetzungen](#2-voraussetzungen)
3. [Projektordner und -struktur anlegen](#3-projektordner-und--struktur-anlegen)
4. [Die virtuelle Umgebung (venv)](#4-die-virtuelle-umgebung-venv)
5. [Abhängigkeiten verwalten (requirements.txt)](#5-abhängigkeiten-verwalten-requirementstxt)
6. [Das Python-Backend mit Flask bauen](#6-das-python-backend-mit-flask-bauen)
7. [Konfiguration über eine .env-Datei](#7-konfiguration-über-eine-env-datei)
8. [Die Webseite selbst (Templates und statische Dateien)](#8-die-webseite-selbst-templates-und-statische-dateien)
9. [Der Desktop-Launcher (launcher.py)](#9-der-desktop-launcher-launcherpy)
10. [PyInstaller — die eigentliche .exe erzeugen](#10-pyinstaller--die-eigentliche-exe-erzeugen)
11. [Die Stolperfalle: Dateipfade in der .exe (sys._MEIPASS)](#11-die-stolperfalle-dateipfade-in-der-exe)
12. [Das Build-Skript build_windows.bat im Detail](#12-das-build-skript-build_windowsbat-im-detail)
13. [Sauberes Beenden der App](#13-sauberes-beenden-der-app)
14. [.gitignore — was nicht ins Repository gehört](#14-gitignore)
15. [Häufige Probleme und Lösungen](#15-häufige-probleme-und-lösungen)
16. [Checkliste: So überträgst du das auf deine eigene Webseite](#16-checkliste-für-die-eigene-webseite)
17. [Vorlage: Fertiger Prompt für KI-Agenten](#17-vorlage-fertiger-prompt-für-ki-agenten)

---

## 1. Das Grundprinzip

Eine „Webseite als .exe" funktioniert nach diesem Muster:

```
┌───────────────────────── DeineApp.exe ─────────────────────────┐
│                                                                │
│  1. Ein kleiner Python-Webserver (Flask) startet lokal         │
│     auf http://127.0.0.1:<zufälliger Port>                     │
│                                                                │
│  2. Der Standard-Browser des Benutzers wird automatisch        │
│     mit dieser Adresse geöffnet → dort läuft die Webseite      │
│                                                                │
│  3. Ein kleines Steuerfenster (tkinter) zeigt an, dass die     │
│     App läuft, und bietet einen „App beenden“-Button           │
│                                                                │
└────────────────────────────────────────────────────────────────┘
```

Die .exe enthält also **drei Bausteine**:

| Baustein | Aufgabe | Datei in diesem Projekt |
|---|---|---|
| Flask-Backend | Liefert die Webseite aus und stellt eine API bereit | `app/` |
| Launcher | Startet Server + Browser + Steuerfenster | `launcher.py` |
| PyInstaller | Packt Python, alle Bibliotheken und alle Dateien in **eine** .exe | `build_windows.bat` |

Der große Vorteil: Die Webseite selbst (HTML, CSS, JavaScript) bleibt eine
ganz normale Webseite. Man entwickelt sie wie gewohnt im Browser und packt
sie am Ende nur anders ein.

---

## 2. Voraussetzungen

### Auf dem Entwicklungsrechner (Windows, Linux oder WSL)

- **Python 3.10 oder neuer** — von <https://www.python.org/downloads/>
- Ein Texteditor / eine IDE (z. B. VS Code)
- Optional: Git für die Versionsverwaltung

### Wichtig bei der Python-Installation unter Windows

Beim Installieren unbedingt das Häkchen **„Add Python to PATH"** setzen!
Sonst findet Windows später den Befehl `python` nicht und das Build-Skript
schlägt fehl.

Prüfen, ob Python korrekt installiert ist (Eingabeaufforderung öffnen):

```bat
python --version
```

Es sollte etwas wie `Python 3.12.x` erscheinen.

### Wichtig: Die .exe muss auf Windows gebaut werden

PyInstaller erzeugt **keine Cross-Builds**: Eine Windows-.exe kann nur auf
einem Windows-System gebaut werden (eine Linux-Binary nur auf Linux usw.).
In diesem Projekt wurde deshalb unter WSL/Linux **entwickelt**, aber zum
Bauen der .exe wurde der Projektordner auf einen Windows-PC kopiert und dort
`build_windows.bat` ausgeführt.

---

## 3. Projektordner und -struktur anlegen

Eine bewährte Struktur für ein Flask-Projekt, das später als .exe verpackt
werden soll:

```
mein_projekt/
├── run.py                  # Startpunkt für die Entwicklung (Webserver-Modus)
├── launcher.py             # Startpunkt der Desktop-App (mit Steuerfenster)
├── build_windows.bat       # Build-Skript für die .exe
├── requirements.txt        # Liste der Python-Abhängigkeiten
├── .env.example            # Vorlage für die Konfiguration (im Git)
├── .env                    # echte Konfiguration (NICHT im Git)
├── .gitignore
└── app/                    # das eigentliche Python-Paket
    ├── __init__.py         # App-Factory: baut die Flask-App zusammen
    ├── routes.py           # alle URL-Routen (Seiten + API)
    ├── templates/
    │   └── index.html      # die Webseite (HTML)
    └── static/
        ├── css/            # Stylesheets
        ├── js/             # JavaScript
        └── img/            # Bilder
```

Die Trennung in **zwei Startpunkte** ist Absicht:

- `run.py` → zum Entwickeln: startet den Flask-Entwicklungsserver mit
  automatischem Neuladen bei Code-Änderungen.
- `launcher.py` → für die fertige App: startet einen „richtigen" Server im
  Hintergrund, öffnet den Browser und zeigt das Steuerfenster. **Diese Datei
  wird von PyInstaller verpackt.**

---

## 4. Die virtuelle Umgebung (venv)

### Warum überhaupt ein venv?

Ein *virtual environment* ist ein isolierter Python-Ordner nur für dieses
eine Projekt. Alle mit `pip` installierten Pakete landen darin — nicht in der
systemweiten Python-Installation. Vorteile:

- Verschiedene Projekte können verschiedene Paketversionen nutzen, ohne sich
  gegenseitig zu stören.
- Man weiß genau, welche Pakete das Projekt wirklich braucht.
- PyInstaller packt beim Bauen nur, was in dieser Umgebung installiert ist —
  ein sauberes venv hält die .exe klein.

### venv erstellen

Im Projektordner ausführen (einmalig):

```bash
# Linux / macOS / WSL
python3 -m venv .venv

# Windows (Eingabeaufforderung oder PowerShell)
python -m venv .venv
```

Das erzeugt den Ordner `.venv/` mit einer eigenen Python-Kopie.

### venv benutzen — zwei Möglichkeiten

**Möglichkeit A: Aktivieren** (verändert die aktuelle Terminal-Sitzung, so
dass `python` und `pip` auf das venv zeigen):

```bash
# Linux / macOS / WSL
source .venv/bin/activate

# Windows (Eingabeaufforderung)
.venv\Scripts\activate.bat

# Windows (PowerShell)
.venv\Scripts\Activate.ps1
```

Danach zeigt der Prompt `(.venv)` an. Verlassen mit `deactivate`.

**Möglichkeit B: Direkt ansprechen** (kein Aktivieren nötig — so macht es
auch das Build-Skript, weil es dann in jedem Fall das richtige Python trifft):

```bash
# Linux / macOS / WSL
.venv/bin/python run.py
.venv/bin/pip install flask

# Windows
.venv\Scripts\python.exe run.py
.venv\Scripts\pip.exe install flask
```

> **Merke:** Der Unterordner heißt unter Windows `Scripts`, unter
> Linux/macOS `bin`. Das ist die häufigste Verwechslung.

---

## 5. Abhängigkeiten verwalten (requirements.txt)

Alle Pakete, die das Projekt **zur Laufzeit** braucht, stehen in
`requirements.txt` — eine Zeile pro Paket, optional mit Mindestversion:

```
flask>=3.0
python-dotenv>=1.0
```

- **flask** — das Web-Framework (Server, Routen, Templates)
- **python-dotenv** — lädt die Konfiguration aus der `.env`-Datei

Installieren (im aktivierten venv oder mit direktem Pfad):

```bash
pip install -r requirements.txt
```

> **PyInstaller steht absichtlich NICHT in der requirements.txt**, denn es
> wird nur zum *Bauen* gebraucht, nicht zum *Ausführen*. Das Build-Skript
> installiert es separat (siehe Abschnitt 12).

Wer nachsehen will, welche Pakete (inkl. automatisch mitinstallierter
Unterabhängigkeiten) im venv liegen:

```bash
pip freeze
```

---

## 6. Das Python-Backend mit Flask bauen

### 6.1 Die App-Factory (`app/__init__.py`)

Statt die Flask-App auf Modulebene zu erzeugen, benutzt das Projekt eine
**Factory-Funktion** `create_app()`. Das ist das empfohlene Flask-Muster:
`run.py` und `launcher.py` können sich damit dieselbe App bauen, jeweils mit
eigener Konfiguration.

```python
import os
import sys

from dotenv import load_dotenv
from flask import Flask

load_dotenv()  # liest die .env-Datei und setzt daraus Umgebungsvariablen

# Standardwert, damit die gepackte .exe auch OHNE .env-Datei läuft.
DEFAULT_ICS_URL = (
    "https://calendar.google.com/calendar/ical/"
    "info%40daheimburger.de/public/basic.ics"
)


def _resource_dir(relative):
    """Pfad zu mitgelieferten Dateien – funktioniert auch als PyInstaller-.exe."""
    if getattr(sys, "frozen", False):
        base = sys._MEIPASS  # von PyInstaller entpacktes Verzeichnis
    else:
        base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    return os.path.join(base, relative)


def create_app():
    app = Flask(
        __name__,
        template_folder=_resource_dir("app/templates"),
        static_folder=_resource_dir("app/static"),
    )
    app.config["CALENDAR_ICS_URL"] = os.environ.get("CALENDAR_ICS_URL", DEFAULT_ICS_URL)

    from .routes import bp
    app.register_blueprint(bp)

    return app
```

Zwei Dinge sind hier entscheidend für die spätere .exe:

1. **`_resource_dir()`** — löst das Pfad-Problem in der .exe
   (ausführlich erklärt in [Abschnitt 11](#11-die-stolperfalle-dateipfade-in-der-exe)).
2. **Der Standardwert** für die Konfiguration — die `.env` wird **nicht** in
   die .exe eingepackt. Damit die App trotzdem ohne Einrichtung läuft, steht
   ein sinnvoller Default direkt im Code; über eine Umgebungsvariable oder
   eine `.env` neben der .exe bleibt er überschreibbar.

### 6.2 Die Routen (`app/routes.py`)

Die Routen werden in einem **Blueprint** gesammelt und in der Factory
registriert. In diesem Projekt gibt es vier:

| Route | Methode | Zweck |
|---|---|---|
| `/` | GET | Liefert die Webseite (`index.html`) aus |
| `/api/ics` | GET | Proxy: holt die ICS-Kalenderdatei serverseitig |
| `/api/ping` | GET | Lebenszeichen für die Browser-Seite |
| `/api/shutdown` | POST | Beendet die Desktop-App aus dem Browser heraus |

Grundgerüst:

```python
from flask import Blueprint, current_app, render_template

bp = Blueprint("main", __name__)

@bp.get("/")
def index():
    return render_template("index.html")
```

**Warum ein serverseitiger Proxy (`/api/ics`)?** Der Browser darf aus
Sicherheitsgründen (CORS) keine Daten direkt von fremden Servern wie
`calendar.google.com` laden. Der eigene Flask-Server darf das aber — er holt
die Datei und reicht sie an den Browser durch. Dieses Muster braucht man
immer, wenn die Webseite Daten von einem fremden Server anzeigen soll:

```python
import urllib.request
from flask import Response, current_app

@bp.get("/api/ics")
def ics_proxy():
    url = current_app.config["CALENDAR_ICS_URL"]
    req = urllib.request.Request(url, headers={"User-Agent": "meine-app/1.0"})
    with urllib.request.urlopen(req, timeout=15) as upstream:
        body = upstream.read(4 * 1024 * 1024)  # Größenlimit als Schutz
    return Response(body, mimetype="text/calendar")
```

(Im echten Code kommen noch Fehlerbehandlung und Prüfungen dazu — siehe
`app/routes.py`.)

### 6.3 Der Entwicklungs-Startpunkt (`run.py`)

```python
from app import create_app

app = create_app()

if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5000, debug=True)
```

Zum Entwickeln startet man damit den Flask-Entwicklungsserver:

```bash
.venv/bin/python run.py        # Linux/WSL
.venv\Scripts\python.exe run.py  # Windows
```

Dann im Browser öffnen: <http://localhost:5000>

`debug=True` sorgt für automatisches Neuladen bei Code-Änderungen und
ausführliche Fehlermeldungen — **nur für die Entwicklung**, niemals in der
verpackten App (deshalb nutzt `launcher.py` einen anderen Server-Start).

---

## 7. Konfiguration über eine .env-Datei

Einstellungen, die sich je nach Einsatzort unterscheiden (URLs, Schlüssel,
Pfade), gehören nicht fest in den Code, sondern in eine `.env`-Datei:

```
CALENDAR_ICS_URL=https://calendar.google.com/calendar/ical/info%40daheimburger.de/public/basic.ics
```

Das Paket `python-dotenv` liest diese Datei beim Start (`load_dotenv()`) und
macht die Werte als Umgebungsvariablen verfügbar (`os.environ.get(...)`).

Konventionen:

- `.env` steht in der `.gitignore` und landet **nie** im Repository
  (dort könnten Geheimnisse stehen).
- `.env.example` ist die **Vorlage** mit allen Schlüsseln (und harmlosen
  Beispielwerten) und liegt im Repository. Einrichtung: `cp .env.example .env`.
- Für jede Einstellung gibt es im Code einen **Standardwert**, damit die
  .exe auch ganz ohne `.env` funktioniert.

---

## 8. Die Webseite selbst (Templates und statische Dateien)

Flask erwartet standardmäßig:

- **`templates/`** — HTML-Dateien, die mit `render_template("index.html")`
  ausgeliefert werden. Darin funktioniert die Jinja2-Template-Sprache
  (`{{ variable }}`, `{% if %}` …).
- **`static/`** — alles, was der Browser direkt lädt: CSS, JavaScript,
  Bilder. Im HTML wird darauf mit `url_for` verwiesen:

```html
<link rel="stylesheet" href="{{ url_for('static', filename='css/styles.css') }}">
<script src="{{ url_for('static', filename='js/app.js') }}"></script>
<img src="{{ url_for('static', filename='img/logo.png') }}">
```

**Wichtig für die .exe:** Externe Bibliotheken (hier z. B. der Datumswähler
*flatpickr*) werden **nicht** von einem CDN geladen, sondern als Dateien
in `static/` gelegt. Die App soll ja auch **offline** funktionieren, wenn
sie als Desktop-Programm läuft — bzw. nicht davon abhängen, dass ein
fremder Server erreichbar ist.

Die eigentliche Logik der Seite (Termine parsen, Liste rendern, Druck-Layout)
lebt in `static/js/app.js` und läuft komplett im Browser — das Backend
liefert nur die Rohdaten.

---

## 9. Der Desktop-Launcher (launcher.py)

Der Launcher ist das Herzstück der Desktop-App. Er muss vier Dinge tun:

1. Den Flask-Server **im Hintergrund** starten (in einem Thread)
2. Einen **freien Port** finden (damit nichts kollidiert)
3. Den **Browser öffnen**
4. Ein **Steuerfenster** mit „App beenden"-Button anzeigen

### 9.1 Warum nicht einfach `app.run()`?

Der Flask-Entwicklungsserver (`app.run()`) blockiert den aufrufenden Thread
und lässt sich nicht sauber von außen stoppen. Stattdessen nutzt der
Launcher `werkzeug.serving.make_server` — das ist derselbe Server-Unterbau,
aber mit einer `shutdown()`-Methode:

```python
import threading
from werkzeug.serving import make_server

class ServerThread(threading.Thread):
    """Läuft im Hintergrund und lässt sich sauber wieder stoppen."""

    def __init__(self, app, host, port):
        super().__init__(daemon=True)
        self._server = make_server(host, port, app, threaded=True)

    def run(self):
        self._server.serve_forever()

    def shutdown(self):
        self._server.shutdown()
```

- `daemon=True` — der Thread hält das Programm beim Beenden nicht auf.
- `threaded=True` — der Server bearbeitet mehrere Anfragen parallel.

### 9.2 Einen freien Port finden

Fester Port 5000 wäre riskant (könnte belegt sein). Der Trick: an Port `0`
binden — das Betriebssystem vergibt dann automatisch einen freien Port:

```python
import socket

def _free_port():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]
```

Gebunden wird nur an `127.0.0.1` (localhost) — die App ist damit **nicht**
aus dem Netzwerk erreichbar, nur vom eigenen PC.

### 9.3 Das Steuerfenster mit tkinter

`tkinter` ist Pythons eingebaute GUI-Bibliothek — keine zusätzliche
Installation nötig (unter Windows automatisch dabei; unter Linux ggf.
`sudo apt install python3-tk`). Das Fenster zeigt den Status, die URL und
zwei Buttons:

```python
import tkinter as tk
import webbrowser

root = tk.Tk()
root.title("Meine App")
root.geometry("380x200")

tk.Label(root, text="Die App läuft.", font=("Segoe UI", 12, "bold")).pack(pady=20)
tk.Button(root, text="Im Browser öffnen", command=lambda: webbrowser.open(url)).pack()
tk.Button(root, text="App beenden", command=do_stop).pack()

root.protocol("WM_DELETE_WINDOW", do_stop)  # X-Button beendet ebenfalls
root.after(700, lambda: webbrowser.open(url))  # Browser kurz verzögert öffnen
root.mainloop()
```

Der komplette, kommentierte Ablauf steht in `launcher.py`. Kern der
`main()`-Funktion:

```python
def main():
    host = "127.0.0.1"
    port = _free_port()
    url = f"http://{host}:{port}/"

    app = create_app()

    server = ServerThread(app, host, port)
    server.start()

    # ... tkinter-Fenster aufbauen (siehe oben) ...
    root.mainloop()
```

Warum das Steuerfenster wichtig ist: Ohne sichtbares Fenster wüsste der
Benutzer nicht, dass im Hintergrund noch ein Programm läuft — und hätte
keine offensichtliche Möglichkeit, es zu beenden (der Browser-Tab zu
schließen beendet den Server **nicht**!).

---

## 10. PyInstaller — die eigentliche .exe erzeugen

### 10.1 Was PyInstaller macht

PyInstaller analysiert das Startskript (`launcher.py`), sammelt alle
importierten Module, den Python-Interpreter selbst und alle angegebenen
Datendateien ein — und packt alles in eine ausführbare Datei. Der
Endbenutzer braucht **kein Python installiert** zu haben.

Installation (nur im venv des Entwicklungsrechners):

```bash
pip install pyinstaller
```

### 10.2 Der Build-Befehl dieses Projekts

```bat
pyinstaller --noconfirm --onefile --windowed ^
    --name DaheimburgerKalender ^
    --add-data "app\templates;app\templates" ^
    --add-data "app\static;app\static" ^
    launcher.py
```

Jede Option erklärt:

| Option | Bedeutung |
|---|---|
| `--onefile` | Alles in **einer einzigen** .exe-Datei (statt eines Ordners voller DLLs). Zum Weitergeben ideal. Nachteil: etwas langsamerer Start, weil sich die .exe beim Start in ein Temp-Verzeichnis entpackt. |
| `--windowed` | **Kein** schwarzes Konsolenfenster im Hintergrund. Pflicht für GUI-Apps — sonst öffnet sich neben dem tkinter-Fenster immer eine leere Eingabeaufforderung. |
| `--name …` | Name der erzeugten Datei (`dist\DaheimburgerKalender.exe`). Ohne diese Option hieße sie `launcher.exe`. |
| `--add-data "QUELLE;ZIEL"` | Packt zusätzliche **Nicht-Python-Dateien** mit ein. PyInstaller findet nur Python-Importe automatisch — HTML, CSS, JS und Bilder muss man explizit angeben! |
| `--noconfirm` | Überschreibt alte Build-Ergebnisse ohne Rückfrage (praktisch für wiederholtes Bauen). |
| `launcher.py` | Das Startskript — dessen `if __name__ == "__main__":`-Block läuft beim Doppelklick auf die .exe. |

> **Achtung, Betriebssystem-Unterschied bei `--add-data`:**
> Unter **Windows** trennt ein **Semikolon** Quelle und Ziel
> (`"app\templates;app\templates"`), unter **Linux/macOS** ein
> **Doppelpunkt** (`"app/templates:app/templates"`). Das ist eine der
> häufigsten Fehlerquellen.

### 10.3 Was beim Bauen entsteht

```
build/                       # Zwischenergebnisse (kann man löschen)
dist/
└── DaheimburgerKalender.exe # DAS Ergebnis — diese eine Datei weitergeben
DaheimburgerKalender.spec    # von PyInstaller erzeugte Build-Beschreibung
```

Alle drei stehen in der `.gitignore` — sie werden bei jedem Build neu
erzeugt und gehören nicht ins Repository.

---

## 11. Die Stolperfalle: Dateipfade in der .exe

**Das wichtigste Kapitel — hier scheitern die meisten Versuche.**

### Das Problem

Im Entwicklungsmodus liegen `app/templates/` und `app/static/` als echte
Ordner auf der Festplatte, und Flask findet sie relativ zum Quellcode.

Eine `--onefile`-.exe entpackt sich beim Start aber in ein **temporäres
Verzeichnis** (z. B. `C:\Users\...\AppData\Local\Temp\_MEI123456\`). Die mit
`--add-data` eingepackten Dateien liegen dann **dort** — nicht neben der
.exe. Sucht der Code die Templates am gewohnten Ort, findet er nichts und
die App stürzt mit `TemplateNotFound` ab.

### Die Lösung

PyInstaller setzt zur Laufzeit zwei Markierungen:

- `sys.frozen` ist `True`, wenn der Code als gepackte .exe läuft
- `sys._MEIPASS` enthält den Pfad zum entpackten Temp-Verzeichnis

Damit baut man eine Weiche, die in **beiden** Welten funktioniert:

```python
import os
import sys

def _resource_dir(relative):
    """Pfad zu mitgelieferten Dateien – funktioniert auch als PyInstaller-.exe."""
    if getattr(sys, "frozen", False):
        base = sys._MEIPASS       # .exe: entpacktes Temp-Verzeichnis
    else:                          # Entwicklung: Projektordner
        base = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    return os.path.join(base, relative)
```

Und übergibt Flask die Ordner **explizit**:

```python
app = Flask(
    __name__,
    template_folder=_resource_dir("app/templates"),
    static_folder=_resource_dir("app/static"),
)
```

Die Zielpfade hinter dem Semikolon in `--add-data "app\templates;app\templates"`
müssen zu den Pfaden passen, die `_resource_dir()` zusammensetzt — deshalb
heißt das Ziel hier ebenfalls `app\templates`.

**Diese Funktion braucht jede Datei, die zur Laufzeit gelesen wird** —
Templates, statische Dateien, mitgelieferte Datenbanken, Konfigurationsdateien
usw.

---

## 12. Das Build-Skript build_windows.bat im Detail

Damit der Build auf jedem Windows-PC per **Doppelklick** funktioniert,
fasst `build_windows.bat` alle Schritte zusammen. Hier das Skript mit
Erklärungen:

```bat
@echo off
setlocal
cd /d "%~dp0"
```

- `@echo off` — Befehle nicht einzeln anzeigen, nur ihre Ausgaben.
- `cd /d "%~dp0"` — ins Verzeichnis der .bat-Datei wechseln. Wichtig, weil
  bei einem Doppelklick das Arbeitsverzeichnis sonst irgendwo liegen kann.

```bat
echo [1/3] Virtuelle Umgebung vorbereiten...
if not exist ".venv\Scripts\python.exe" (
    python -m venv .venv
    if errorlevel 1 goto :error
)
```

- Legt das venv nur an, wenn es noch nicht existiert (macht das Skript
  **wiederholbar** — beim zweiten Ausführen geht es schneller).
- `if errorlevel 1 goto :error` — bei jedem Fehler zur Fehlermeldung
  springen statt still weiterzumachen.

```bat
echo [2/3] Abhaengigkeiten installieren...
".venv\Scripts\python.exe" -m pip install --upgrade pip >nul
".venv\Scripts\python.exe" -m pip install -r requirements.txt pyinstaller
if errorlevel 1 goto :error
```

- Ruft pip **über den vollen Pfad ins venv** auf — so ist garantiert, dass
  nicht versehentlich das System-Python benutzt wird (deshalb ist hier auch
  kein `activate` nötig).
- Installiert die Laufzeit-Abhängigkeiten **plus** PyInstaller.

```bat
echo [3/3] .exe bauen...
".venv\Scripts\pyinstaller.exe" --noconfirm --onefile --windowed ^
    --name DaheimburgerKalender ^
    --add-data "app\templates;app\templates" ^
    --add-data "app\static;app\static" ^
    launcher.py
if errorlevel 1 goto :error
```

- Das `^` am Zeilenende ist die Zeilenfortsetzung in Batch-Dateien (wie `\`
  in der Bash) — nur der Lesbarkeit wegen.

```bat
echo Fertig! Die App liegt hier: dist\DaheimburgerKalender.exe
pause
exit /b 0

:error
echo FEHLER beim Bauen. Bitte die Meldungen oben pruefen.
pause
exit /b 1
```

- `pause` — das Fenster bleibt offen, bis eine Taste gedrückt wird. Ohne
  das würde sich das Fenster beim Doppelklick sofort schließen und man
  könnte weder Erfolg noch Fehler lesen.

**Ablauf für den Anwender:** Projektordner auf den Windows-PC kopieren →
`build_windows.bat` doppelklicken → ein paar Minuten warten →
`dist\DaheimburgerKalender.exe` weitergeben. Fertig.

---

## 13. Sauberes Beenden der App

Eine Desktop-App muss sich zuverlässig beenden lassen — sonst bleiben
unsichtbare Server-Prozesse zurück. In diesem Projekt gibt es **drei Wege**,
die alle am selben Mechanismus enden:

```
„App beenden“-Button im Steuerfenster ─┐
Steuerfenster mit X schließen ─────────┼──▶ do_stop(): server.shutdown()
„App beenden“-Button auf der Webseite ─┘              + root.destroy()
```

Der Weg über die **Webseite** ist der interessanteste, weil der Browser den
tkinter-Prozess nicht direkt erreichen kann. Die Lösung läuft über die API:

1. Der Launcher legt beim Start ein `threading.Event` an und hinterlegt es
   in der Flask-Konfiguration:
   ```python
   stop_requested = threading.Event()
   app.config["REQUEST_SHUTDOWN"] = stop_requested.set
   ```
2. Die Route `POST /api/shutdown` ruft diese Funktion auf, wenn der Button
   auf der Webseite gedrückt wird.
3. Das tkinter-Fenster **pollt** das Event alle 200 ms und beendet sich,
   sobald es gesetzt ist:
   ```python
   def poll_shutdown():
       if stop_requested.is_set():
           do_stop()
           return
       root.after(200, poll_shutdown)
   root.after(200, poll_shutdown)
   ```

Zwei Feinheiten:

- Der Beenden-Button erscheint auf der Webseite **nur im Desktop-Modus**:
  Die Route `/` prüft, ob `REQUEST_SHUTDOWN` in der Konfiguration steht
  (das tut nur der Launcher, nicht `run.py`).
- Die Browser-Seite pingt regelmäßig `/api/ping` an. Antwortet der Server
  nicht mehr (weil die App über das Steuerfenster beendet wurde), schließt
  die Seite sich selbst — es bleibt kein „toter" Browser-Tab zurück.

---

## 14. .gitignore

Damit keine generierten oder privaten Dateien im Repository landen:

```gitignore
.venv/            # die virtuelle Umgebung (jeder erzeugt seine eigene)
__pycache__/      # von Python erzeugter Bytecode-Cache
*.pyc
.env              # private Konfiguration / Geheimnisse

# PyInstaller-Build-Artefakte (entstehen beim Ausführen von build_windows.bat)
build/
dist/
*.spec
```

Faustregel: Ins Git gehört nur, was man **nicht** automatisch neu erzeugen
kann — Quellcode, `requirements.txt`, `.env.example`, das Build-Skript.

---

## 15. Häufige Probleme und Lösungen

| Problem | Ursache | Lösung |
|---|---|---|
| `python` ist „kein interner oder externer Befehl" | Python nicht im PATH | Python neu installieren und „Add Python to PATH" anhaken |
| `TemplateNotFound: index.html` in der .exe | Templates nicht eingepackt oder falscher Pfad | `--add-data` prüfen **und** `_resource_dir()` / `sys._MEIPASS` verwenden (Abschnitt 11) |
| CSS/Bilder fehlen in der .exe | `static/` nicht eingepackt | Zweites `--add-data "app\static;app\static"` ergänzen |
| Schwarzes Konsolenfenster öffnet sich mit | `--windowed` vergessen | Option ergänzen und neu bauen |
| `--add-data` schlägt fehl / Dateien fehlen trotzdem | Falsches Trennzeichen | Windows: `;` — Linux/macOS: `:` |
| Windows SmartScreen warnt „unbekannter Herausgeber" | Die .exe ist nicht signiert (normal bei selbstgebauten Programmen) | „Weitere Informationen" → „Trotzdem ausführen". Dauerhafte Abhilfe nur per (kostenpflichtigem) Code-Signing-Zertifikat |
| Virenscanner schlägt an | PyInstaller-Onefile-Programme werden gelegentlich fälschlich gemeldet | Ausnahme definieren; alternativ ohne `--onefile` bauen (ergibt einen Ordner statt einer Datei) |
| .exe startet spürbar langsam | `--onefile` entpackt sich bei jedem Start ins Temp-Verzeichnis | Normal; wenn störend: ohne `--onefile` bauen |
| Port schon belegt | Fester Port kollidiert mit anderem Programm | Freien Port automatisch wählen lassen (Abschnitt 9.2) |
| Unter Linux: `No module named 'tkinter'` | tkinter ist unter Linux ein Extra-Paket | `sudo apt install python3-tk` |
| .exe unter Linux/WSL bauen schlägt fehl bzw. ergibt keine .exe | PyInstaller kann nicht cross-kompilieren | Auf einem echten Windows-System bauen |

---

## 16. Checkliste für die eigene Webseite

So überträgst du das Vorgehen auf ein neues Projekt:

1. **Projektordner anlegen** mit der Struktur aus Abschnitt 3
   (`app/`-Paket mit `templates/` und `static/`, `run.py`, `launcher.py`).
2. **venv erstellen**: `python -m venv .venv`
3. **requirements.txt** schreiben (`flask`, `python-dotenv`, ggf. mehr)
   und installieren: `pip install -r requirements.txt`
4. **Flask-Backend** bauen: App-Factory `create_app()` mit
   `_resource_dir()`-Weiche (Abschnitt 6 + 11), Routen als Blueprint.
   Daten von fremden Servern? → serverseitige Proxy-Route (CORS!).
5. **Webseite** in `templates/` + `static/` entwickeln; alle Bibliotheken
   lokal in `static/` ablegen, **nichts vom CDN** laden.
6. **Konfiguration** in `.env` + `.env.example`; im Code Standardwerte
   hinterlegen, damit die .exe ohne `.env` läuft.
7. Laufend **testen** mit `python run.py` im Browser.
8. **launcher.py** schreiben: `ServerThread` (make_server), freier Port,
   `webbrowser.open()`, tkinter-Steuerfenster, Shutdown-Mechanismus
   (Abschnitt 9 + 13).
9. **build_windows.bat** anpassen: `--name` und die `--add-data`-Zeilen
   auf das eigene Projekt umstellen (an eigene Datendateien denken!).
10. **.gitignore** ergänzen: `.venv/`, `__pycache__/`, `.env`, `build/`,
    `dist/`, `*.spec`.
11. Projektordner auf einen **Windows-PC** kopieren und
    `build_windows.bat` doppelklicken.
12. Die fertige `dist\<Name>.exe` **auf einem zweiten PC testen** — am
    besten auf einem ohne Python-Installation, denn genau dafür baut man
    die .exe ja.

---

## 17. Vorlage: Fertiger Prompt für KI-Agenten

Wer eine neue lokale Webseite nicht von Hand aufbauen, sondern von einem
KI-Agenten (z. B. Claude Code, Codex oder einem vergleichbaren Coding-
Assistenten) erstellen lassen möchte, kann den folgenden Prompt verwenden.

**So benutzt du die Vorlage:**

1. Die drei Platzhalter in `[ECKIGEN KLAMMERN]` am Anfang ausfüllen —
   je konkreter die Beschreibung, desto besser das Ergebnis.
2. Den kompletten Text kopieren und dem KI-Agenten als erste Nachricht
   geben (am besten in einem **leeren Projektordner** starten).
3. Der Agent baut damit genau die Architektur auf, die in dieser Anleitung
   beschrieben ist — inklusive venv, Launcher und Build-Skript für die .exe.
4. Nach Fertigstellung: erst lokal mit `python run.py` im Browser testen,
   dann auf einem Windows-PC `build_windows.bat` ausführen.

```text
Erstelle mir eine lokale Webanwendung als vollständiges, lauffähiges Projekt.

## Was die Anwendung tun soll

- Name des Projekts: [PROJEKTNAME, z. B. "vereins_kalender"]
- Zweck / Funktionsumfang: [BESCHREIBUNG, z. B. "Eine Seite, die Termine aus
  einem öffentlichen Google-Kalender anzeigt, filtern lässt und ein
  druckfreundliches Layout bietet."]
- Externe Datenquellen (falls vorhanden): [z. B. "ICS-Feed unter https://…"
  — oder "keine"]

## Technische Vorgaben (bitte exakt einhalten)

**Architektur:** Python-Backend mit Flask, das eine Webseite auf localhost
ausliefert. Die Anwendung soll später mit PyInstaller zu einer einzelnen
Windows-.exe verpackt werden können. Baue deshalb von Anfang an folgende
Struktur:

    projektordner/
    ├── run.py                  # Startpunkt für die Entwicklung (Debug-Server, Port 5000)
    ├── launcher.py             # Startpunkt der Desktop-App (siehe unten)
    ├── build_windows.bat       # Build-Skript für die .exe (siehe unten)
    ├── requirements.txt        # flask, python-dotenv (+ was das Projekt braucht)
    ├── .env.example            # Vorlage für alle Konfigurationswerte
    ├── .gitignore              # .venv/, __pycache__/, *.pyc, .env, build/, dist/, *.spec
    └── app/
        ├── __init__.py         # App-Factory create_app()
        ├── routes.py           # Routen als Flask-Blueprint
        ├── templates/index.html
        └── static/  (css/, js/, img/)

**App-Factory (`app/__init__.py`):**
- Eine Funktion `create_app()`, die die Flask-App baut und zurückgibt.
- `template_folder` und `static_folder` müssen über eine Hilfsfunktion
  `_resource_dir(relative)` gesetzt werden, die per
  `getattr(sys, "frozen", False)` erkennt, ob der Code als PyInstaller-.exe
  läuft, und dann `sys._MEIPASS` als Basisverzeichnis verwendet — sonst den
  Projektordner. Das ist zwingend, sonst findet die .exe ihre Templates nicht.
- Konfiguration per `python-dotenv` aus einer .env laden; für JEDEN Wert
  einen sinnvollen Standard im Code hinterlegen, damit die App auch ganz
  ohne .env startet.

**Routen (`app/routes.py`, als Blueprint):**
- `GET /` liefert die Seite über render_template aus.
- Falls die Seite Daten von fremden Servern braucht: eine serverseitige
  Proxy-Route (z. B. `GET /api/daten`) mit Timeout und Größenlimit, weil der
  Browser fremde Server wegen CORS nicht direkt abrufen darf.
- `GET /api/ping` gibt {"status": "ok"} zurück (Lebenszeichen für die Seite).
- `POST /api/shutdown` ruft die in app.config["REQUEST_SHUTDOWN"] hinterlegte
  Funktion auf, falls vorhanden — sonst Fehler 400. Der "App beenden"-Button
  auf der Webseite darf nur erscheinen, wenn dieser Desktop-Modus aktiv ist.

**Frontend (`templates/` + `static/`):**
- Sämtliches CSS und JavaScript lokal in static/ ablegen und per url_for
  einbinden. KEINE CDN-Links — die App muss offline funktionieren.
- Die Seite soll regelmäßig /api/ping aufrufen und sich selbst schließen
  bzw. einen Hinweis anzeigen, wenn der Server nicht mehr antwortet.

**Desktop-Launcher (`launcher.py`):**
- Startet den Flask-Server NICHT mit app.run(), sondern mit
  werkzeug.serving.make_server in einem daemon-Thread mit einer sauberen
  shutdown()-Methode.
- Wählt automatisch einen freien Port (an 127.0.0.1, Port 0 binden) und
  bindet nur an 127.0.0.1 — nicht ins Netzwerk.
- Öffnet nach kurzer Verzögerung den Standard-Browser mit der URL.
- Zeigt ein kleines tkinter-Steuerfenster (Titel, Status, URL) mit den
  Buttons "Im Browser öffnen" und "App beenden"; das X des Fensters beendet
  ebenfalls. Zusätzlich ein threading.Event anlegen, dessen set-Funktion als
  app.config["REQUEST_SHUTDOWN"] hinterlegt wird, und das Event im
  tkinter-Loop alle 200 ms pollen, damit auch der Button auf der Webseite
  die App beendet.

**Build-Skript (`build_windows.bat`):**
- Per Doppelklick ausführbar: wechselt mit cd /d "%~dp0" ins eigene
  Verzeichnis, legt (falls nötig) mit python -m venv .venv eine virtuelle
  Umgebung an, installiert requirements.txt plus pyinstaller über den vollen
  Pfad .venv\Scripts\python.exe, und baut dann mit:
  pyinstaller --noconfirm --onefile --windowed --name [PROJEKTNAME]
  --add-data "app\templates;app\templates" --add-data "app\static;app\static"
  launcher.py
- Fehlerbehandlung mit errorlevel-Prüfungen und pause am Ende, damit
  Meldungen lesbar bleiben.

**Außerdem:**
- Ein README.md mit Einrichtung (venv, pip install, run.py) und
  Build-Anleitung.
- Am Ende bitte selbst prüfen: Startet run.py fehlerfrei? Stimmen alle
  --add-data-Pfade mit den in _resource_dir verwendeten Pfaden überein?

Arbeite das komplett aus und erkläre mir am Schluss kurz, wie ich die
Anwendung starte und die .exe baue.
```

**Hinweis:** Der Prompt beschreibt bewusst genau die Architektur aus dieser
Anleitung. Wenn der Agent an einer Stelle abweicht (z. B. `app.run()` im
Launcher verwendet oder CSS von einem CDN lädt), lohnt es sich, ihn mit
Verweis auf die entsprechende Vorgabe zu korrigieren — die Abschnitte 9 bis
12 dieser Anleitung erklären jeweils, warum die Vorgabe wichtig ist.

---

*Stand: Juli 2026 — bezieht sich auf den Projektstand mit `launcher.py`
und `build_windows.bat` im Repository (siehe README.md).*
