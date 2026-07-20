"""Desktop-Starter für den Daheimburger Kalender.

Startet den Flask-Server lokal, öffnet den Browser und zeigt ein kleines
Steuerfenster mit einem "App beenden"-Button. Beendet werden kann die App
über dieses Fenster ODER über den Button in der Browser-Seite.
"""

import socket
import threading
import webbrowser

import tkinter as tk

from werkzeug.serving import make_server

from app import create_app


class ServerThread(threading.Thread):
    """Läuft im Hintergrund und lässt sich sauber wieder stoppen."""

    def __init__(self, app, host, port):
        super().__init__(daemon=True)
        self._server = make_server(host, port, app, threaded=True)

    def run(self):
        self._server.serve_forever()

    def shutdown(self):
        self._server.shutdown()


def _free_port():
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def main():
    host = "127.0.0.1"
    port = _free_port()
    url = f"http://{host}:{port}/"

    app = create_app()

    # Wird vom "App beenden"-Button in der Seite (Route /api/shutdown) gesetzt.
    stop_requested = threading.Event()
    app.config["REQUEST_SHUTDOWN"] = stop_requested.set

    server = ServerThread(app, host, port)
    server.start()

    root = tk.Tk()
    root.title("Daheimburger Kalender")
    root.geometry("380x200")
    root.resizable(False, False)

    stopping = {"done": False}

    def do_stop():
        if stopping["done"]:
            return
        stopping["done"] = True
        try:
            server.shutdown()
        except Exception:
            pass
        root.destroy()

    def open_browser():
        webbrowser.open(url)

    tk.Label(
        root,
        text="Daheimburger Öffnungszeiten-Kalender",
        font=("Segoe UI", 12, "bold"),
    ).pack(pady=(22, 6))
    tk.Label(root, text="Die App läuft. Der Browser wurde geöffnet.", font=("Segoe UI", 9)).pack()
    tk.Label(root, text=url, font=("Segoe UI", 9), fg="#7b2d26").pack(pady=(2, 16))

    buttons = tk.Frame(root)
    buttons.pack()
    tk.Button(buttons, text="Im Browser öffnen", width=18, command=open_browser).grid(row=0, column=0, padx=6)
    tk.Button(buttons, text="App beenden", width=18, command=do_stop).grid(row=0, column=1, padx=6)

    # Fenster schließen (X) beendet die App ebenfalls.
    root.protocol("WM_DELETE_WINDOW", do_stop)

    # Auf einen Beenden-Wunsch aus der Browser-Seite reagieren.
    def poll_shutdown():
        if stop_requested.is_set():
            do_stop()
            return
        root.after(200, poll_shutdown)

    root.after(200, poll_shutdown)
    root.after(700, open_browser)
    root.mainloop()


if __name__ == "__main__":
    main()
