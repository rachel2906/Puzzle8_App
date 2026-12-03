import os
import socket
import subprocess
import sys
import threading
import webbrowser

ROOT = os.path.dirname(os.path.abspath(__file__))
BACKEND = os.path.join(ROOT, "backend")
REQUIREMENTS = os.path.join(BACKEND, "requirements.txt")


def ensure_packages():
    try:
        import flask
    except ImportError:
        print("Đang cài thư viện cần thiết (chỉ cần một lần)...")
        subprocess.check_call([sys.executable, "-m", "pip", "install", "-r", REQUIREMENTS])


def free_port(start=5000, tries=50):
    for port in range(start, start + tries):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            try:
                s.bind(("0.0.0.0", port))
                return port
            except OSError:
                continue
    return start


def open_browser(port):
    webbrowser.open(f"http://127.0.0.1:{port}")


def main():
    ensure_packages()
    port = free_port(int(os.environ.get("PORT", "5000")))
    os.environ["PORT"] = str(port)
    sys.path.insert(0, BACKEND)
    import app as server
    threading.Timer(1.5, open_browser, args=(port,)).start()
    server.main()


if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        pass
    except Exception as e:
        print("\nKhông khởi động được ứng dụng:", e)
        input("Nhấn Enter để đóng cửa sổ...")
