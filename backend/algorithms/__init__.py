from .bfs import BFS
from .dfs import DFS
from .dls import DLS
from .ucs import UCS

ALGORITHMS = {
    "BFS": {
        "id": "BFS",
        "name": "Breadth-First Search (BFS)",
        "short": "BFS",
        "frontier": "queue",
        "goal_test": "generate",
        "optimal": True,
        "description": "Frontier là hàng đợi FIFO (popleft). Mở rộng theo từng tầng nên luôn tìm được lời giải ít bước nhất.",
        "lab": "Lab 1 · 24110091_BTTL_BFS_Buoi5.ipynb",
        "run": BFS,
    },
    "DFS": {
        "id": "DFS",
        "name": "Depth-First Search (DFS)",
        "short": "DFS",
        "frontier": "stack",
        "goal_test": "pop",
        "optimal": False,
        "description": "Frontier là ngăn xếp LIFO (pop). Đi sâu theo một nhánh trước rồi mới quay lui, lời giải có thể rất dài.",
        "lab": "Lab 2 · 24110091_HuynhVuMinhHien_BTTL_Vacuum.ipynb",
        "run": DFS,
    },
    "UCS": {
        "id": "UCS",
        "name": "Uniform-Cost Search (UCS)",
        "short": "UCS",
        "frontier": "priority",
        "goal_test": "pop",
        "optimal": True,
        "description": "Frontier là hàng đợi ưu tiên theo PATH_COST (g). Luôn lấy ra node có tổng chi phí nhỏ nhất nên tìm được lời giải rẻ nhất.",
        "lab": "Lab 3 · 24110091_HuynhVuMinhHien_BTTL_UCS_8Puzzle.ipynb",
        "run": UCS,
    },
    "DLS": {
        "id": "DLS",
        "name": "Depth-Limited Search (DLS)",
        "short": "DLS",
        "frontier": "recursion",
        "goal_test": "visit",
        "optimal": False,
        "params": ["depth_limit"],
        "description": "DFS đệ quy có giới hạn độ sâu (limit). Gặp Goal thì trả về lời giải, hết limit mà chưa thấy Goal thì trả về cutoff. Không có tập Explored nên có thể lặp lại trạng thái.",
        "lab": "Lab 4 · 24110091_HuynhVuMinhHien_BTTL_DLS_8Puzzle.ipynb",
        "run": DLS,
    },
}


def get_algorithm(key):
    if not isinstance(key, str):
        return None
    return ALGORITHMS.get(key.strip().upper())


def list_algorithms():
    return [{k: v for k, v in meta.items() if k != "run"} for meta in ALGORITHMS.values()]
