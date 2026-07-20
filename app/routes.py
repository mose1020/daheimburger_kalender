import urllib.error
import urllib.request

from flask import Blueprint, Response, render_template, request

bp = Blueprint("main", __name__)

# Der Browser darf fremde Kalender-URLs nicht direkt laden (CORS),
# deshalb holt der Server die ICS-Datei und reicht sie durch.
ICS_TIMEOUT_SECONDS = 15
ICS_MAX_BYTES = 2 * 1024 * 1024


@bp.get("/")
def index():
    return render_template("index.html")


@bp.get("/api/ics")
def ics_proxy():
    url = request.args.get("url", "").strip()
    if not url.startswith(("http://", "https://")):
        return {"error": "Bitte eine gültige http(s)-Kalenderadresse angeben."}, 400

    req = urllib.request.Request(url, headers={"User-Agent": "daheimburger-kalender/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=ICS_TIMEOUT_SECONDS) as upstream:
            body = upstream.read(ICS_MAX_BYTES)
    except (urllib.error.URLError, TimeoutError):
        return {"error": "Die Kalenderadresse konnte nicht geladen werden."}, 502

    return Response(body, mimetype="text/calendar")
