# Daheimburger Öffnungszeiten-Kalender

Webseite zum Anzeigen und Drucken der Terminliste des Daheimburger Dorfcafés.
Die Termine kommen automatisch aus dem öffentlichen Google-Kalender; die
Kalenderadresse steht serverseitig in der `.env`.

## Ordnerstruktur

```
daheimburger_kalender/
├── run.py                  # Startpunkt der Anwendung
├── requirements.txt        # Python-Abhängigkeiten
├── .env.example            # Vorlage für die Konfiguration
├── .env                    # eigene Konfiguration (nicht im Git)
├── app/
│   ├── __init__.py         # Flask-App-Factory, lädt die .env
│   ├── routes.py           # Routen: Startseite + ICS-Proxy (/api/ics)
│   ├── templates/
│   │   └── index.html      # Die Webseite
│   └── static/
│       ├── css/styles.css
│       ├── js/app.js
│       └── img/daheimburger-logo.png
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

## Wie die Kalenderdaten geladen werden

Beim Öffnen der Seite ruft der Browser den Endpunkt `/api/ics` auf. Der Server
holt damit die ICS-Datei aus dem in der `.env` hinterlegten Google-Kalender und
reicht sie durch (der direkte Abruf aus dem Browser scheitert an CORS). Über den
Button „Kalender aktualisieren" lassen sich die Termine jederzeit neu laden.
