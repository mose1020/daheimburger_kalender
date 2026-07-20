import urllib.error
import urllib.request

from flask import Blueprint, Response, current_app, render_template

bp = Blueprint("main", __name__)

# Der Browser darf den Google-Kalender nicht direkt laden (CORS),
# deshalb holt der Server die ICS-Datei und reicht sie durch.
# Die Kalenderadresse steht in der .env (CALENDAR_ICS_URL).
ICS_TIMEOUT_SECONDS = 15
ICS_MAX_BYTES = 4 * 1024 * 1024


@bp.get("/")
def index():
    return render_template("index.html")


@bp.get("/api/ics")
def ics_proxy():
    url = current_app.config.get("CALENDAR_ICS_URL", "").strip()
    if not url.startswith(("http://", "https://")):
        return {"error": "Es ist keine gültige Kalenderadresse konfiguriert (CALENDAR_ICS_URL)."}, 500

    req = urllib.request.Request(url, headers={"User-Agent": "daheimburger-kalender/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=ICS_TIMEOUT_SECONDS) as upstream:
            body = upstream.read(ICS_MAX_BYTES)
    except (urllib.error.URLError, TimeoutError):
        return {"error": "Der Kalender konnte nicht geladen werden."}, 502

    return Response(body, mimetype="text/calendar")
