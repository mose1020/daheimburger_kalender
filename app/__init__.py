import os
import sys

from dotenv import load_dotenv
from flask import Flask

load_dotenv()

# Fällt zurück auf den öffentlichen Daheimburger-Kalender, damit die
# gepackte .exe auch ohne .env läuft. Über .env / Umgebungsvariable
# CALENDAR_ICS_URL überschreibbar.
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
