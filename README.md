# Daheimburger Öffnungszeiten-Kalender

Webseite zum Anzeigen und Drucken der Terminliste des Daheimburger Dorfcafés.
Die Termine kommen automatisch aus dem öffentlichen Google-Kalender; die
Kalenderadresse steht serverseitig in der `.env`.

## Ordnerstruktur

```
daheimburger_kalender/
├── run.py                  # Startpunkt (Webserver-Modus)
├── launcher.py             # Startpunkt der Desktop-App (mit Steuerfenster)
├── build_windows.bat       # Baut die Windows-.exe
├── requirements.txt        # Python-Abhängigkeiten
├── .env.example            # Vorlage für die Konfiguration
├── .env                    # eigene Konfiguration (nicht im Git)
├── app/
│   ├── __init__.py         # Flask-App-Factory, lädt die .env
│   ├── routes.py           # Routen: Startseite, ICS-Proxy, /api/shutdown
│   ├── templates/
│   │   └── index.html      # Die Webseite
│   └── static/
│       ├── css/            # styles.css + flatpickr
│       ├── js/             # app.js + flatpickr
│       └── img/            # Logo + Reservierungs-QR-Code
```

## Einrichten & Starten

```bash
python3 -m venv .venv                        # einmalig
.venv/bin/pip install -r requirements.txt    # einmalig
cp .env.example .env                          # einmalig, dann ggf. anpassen
.venv/bin/python run.py
```

Danach im Browser öffnen: http://localhost:5000

## Konfiguration (.env)

Die einzige Einstellung ist die Adresse des öffentlichen Google-Kalenders:

```
CALENDAR_ICS_URL=https://calendar.google.com/calendar/ical/info%40daheimburger.de/public/basic.ics
```

Die Datei `.env` liegt bewusst **nicht** im Git-Repository. Als Vorlage dient
`.env.example`. Nach einer Änderung an der `.env` den Server einmal neu starten.
Ohne `.env` wird automatisch der Daheimburger-Kalender verwendet (der Standard
ist in `app/__init__.py` hinterlegt) — die Windows-App läuft damit ohne weitere
Einrichtung.

## Windows-App (.exe) bauen

Aus der App lässt sich eine eigenständige `DaheimburgerKalender.exe` erzeugen,
die den Server startet, den Browser öffnet und ein kleines Steuerfenster zeigt.

Auf einem **Windows-PC mit installiertem Python 3.10+** (bei der Installation
„Add Python to PATH" anhaken):

1. Den Projektordner auf den Windows-PC kopieren.
2. `build_windows.bat` doppelklicken.

Das Skript legt eine virtuelle Umgebung an, installiert die Abhängigkeiten samt
PyInstaller und baut die Datei nach `dist\DaheimburgerKalender.exe`. Zum
Weitergeben genügt diese eine Datei.

**Beenden** lässt sich die App auf zwei Wegen: über den Button „App beenden" im
Steuerfenster (oder das Fenster schließen) sowie über den Button „App beenden"
unten auf der Browser-Seite.

Beteiligte Dateien: `launcher.py` (Starter mit Steuerfenster) und
`build_windows.bat` (Build-Skript).

Eine ausführliche Schritt-für-Schritt-Anleitung, wie der komplette Aufbau
(Python-Backend, venv, Launcher, PyInstaller) funktioniert und wie man das
für eine eigene Webseite nachmacht, steht in **[ANLEITUNG_EXE.md](ANLEITUNG_EXE.md)**.

## Wie die Kalenderdaten geladen werden

Beim Öffnen der Seite ruft der Browser den Endpunkt `/api/ics` auf. Der Server
holt damit die ICS-Datei aus dem in der `.env` hinterlegten Google-Kalender und
reicht sie durch (der direkte Abruf aus dem Browser scheitert an CORS). Über den
Button „Kalender synchronisieren" lassen sich die Termine jederzeit neu laden;
manuell hinzugefügte, angepasste und gelöschte Termine bleiben dabei erhalten.

Solche Änderungen gelten allerdings nur für die laufende Sitzung: Beim nächsten
Start der App wird wieder der aktuelle Stand des Google-Kalenders geladen.
