# Daheimburger Öffnungszeiten-Kalender

Webseite zum Pflegen und Drucken der Terminliste des Daheimburger Dorfcafés,
gehostet über ein Flask-Backend.

## Ordnerstruktur

```
daheimburger_kalender/
├── run.py                  # Startpunkt der Anwendung
├── requirements.txt        # Python-Abhängigkeiten
├── app/
│   ├── __init__.py         # Flask-App-Factory
│   ├── routes.py           # Routen: Startseite + ICS-Proxy (/api/ics)
│   ├── templates/
│   │   └── index.html      # Die Webseite
│   └── static/
│       ├── css/styles.css
│       ├── js/app.js
│       └── img/daheimburger-logo.png
```

## Starten

```bash
python3 -m venv .venv               # einmalig
.venv/bin/pip install -r requirements.txt
.venv/bin/python run.py
```

Danach im Browser öffnen: http://localhost:5000

## ICS-Proxy

Google blockiert das direkte Laden der Kalenderadresse aus dem Browser (CORS).
Der Button „Laden“ nutzt deshalb den Server-Endpunkt `/api/ics?url=...`,
der die ICS-Datei serverseitig abruft und durchreicht.
