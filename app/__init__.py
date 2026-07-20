import os

from dotenv import load_dotenv
from flask import Flask

load_dotenv()


def create_app():
    app = Flask(__name__)
    app.config["CALENDAR_ICS_URL"] = os.environ.get("CALENDAR_ICS_URL", "")

    from .routes import bp
    app.register_blueprint(bp)

    return app
