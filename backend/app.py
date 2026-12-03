import logging
import os
import socket
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from flask import Flask, abort, request, send_from_directory
from werkzeug.exceptions import HTTPException

import config
from responses import error_json
from routes import api

app = Flask(__name__, static_folder=None)
app.json.ensure_ascii = False
app.json.sort_keys = False
app.register_blueprint(api)
log = logging.getLogger("puzzle8")


@app.get("/")
def index():
    return send_from_directory(config.FRONTEND_DIR, "index.html")


@app.get("/service-worker.js")
def service_worker():
    resp = send_from_directory(config.FRONTEND_DIR, "service-worker.js", mimetype="application/javascript")
    resp.headers["Cache-Control"] = "no-cache"
    return resp


@app.get("/manifest.json")
def manifest():
    return send_from_directory(config.FRONTEND_DIR, "manifest.json", mimetype="application/manifest+json")


@app.route("/<path:filename>", methods=["GET", "POST"])
def frontend_files(filename):
    if filename.startswith("api/"):
        try:
            endpoint, _ = app.url_map.bind("").match("/" + filename, method="POST")
        except HTTPException:
            abort(404)
        abort(404 if endpoint == "frontend_files" else 405)
    if request.method != "GET":
        abort(405)
    if filename.endswith(".js"):
        return send_from_directory(config.FRONTEND_DIR, filename, mimetype="text/javascript")
    return send_from_directory(config.FRONTEND_DIR, filename)


@app.errorhandler(HTTPException)
def handle_http_error(e):
    if request.path.startswith("/api/"):
        code = e.code or 500
        msg = {404: "Không tìm thấy API.", 405: "Phương thức HTTP không được hỗ trợ."}.get(
            code, "Yêu cầu không hợp lệ." if code < 500 else "Lỗi máy chủ.")
        return error_json(code, "http_error", msg)
    return e


@app.errorhandler(Exception)
def handle_unexpected(e):
    log.exception("Unhandled error")
    if request.path.startswith("/api/"):
        return error_json(500, "server_error", "Đã có lỗi không mong muốn ở máy chủ. Vui lòng thử lại.")
    return "Đã có lỗi không mong muốn ở máy chủ.", 500


def lan_ip():
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as s:
            s.connect(("10.255.255.255", 1))
            return s.getsockname()[0]
    except OSError:
        return None


def main():
    print("\n  8-Puzzle Search")
    print(f"  - Trên máy này:               http://127.0.0.1:{config.PORT}")
    ip = lan_ip()
    if ip and config.HOST == "0.0.0.0":
        print(f"  - Từ điện thoại (cùng Wi-Fi): http://{ip}:{config.PORT}")
    print("  Nhấn Ctrl+C để dừng.\n")
    if not config.DEBUG:
        try:
            from waitress import serve
        except ImportError:
            serve = None
        if serve:
            serve(app, host=config.HOST, port=config.PORT, threads=8)
            return
    app.run(host=config.HOST, port=config.PORT, debug=config.DEBUG, threaded=True)


if __name__ == "__main__":
    main()
