import os

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
FRONTEND_DIR = os.path.abspath(os.path.join(BASE_DIR, "..", "frontend"))

HOST = os.environ.get("HOST", "0.0.0.0")
PORT = int(os.environ.get("PORT", "5000"))
DEBUG = os.environ.get("FLASK_DEBUG") == "1"

TRACE_LIMIT = 300

# DLS (Depth-Limited Search)
DLS_DEFAULT_LIMIT = 10
DLS_MIN_LIMIT = 0
DLS_MAX_LIMIT = 50
# DLS gốc là tree search (không có tập explored) nên số node tăng theo cấp số nhân.
# Giới hạn số lần gọi đệ quy để server không bị treo.
DLS_NODE_BUDGET = 1_000_000
