import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from algorithms import ALGORITHMS
from puzzle.model import in_state
import config
from puzzle.validation import InvalidStateError, parse_depth_limit
from solver import solve


def chay(key, initial, goal, limit):
    out = solve(key, initial, goal, depth_limit=limit)
    print("Thuật toán", key)
    if not out["solvable"]:
        print("Không thể giải: hai trạng thái khác tính chẵn lẻ số nghịch thế.\n")
        return
    if not out["found"]:
        if out.get("outcome") == "cutoff":
            print(f"cutoff: không tìm thấy lời giải trong giới hạn độ sâu {out['depth_limit']}\n")
        elif out.get("outcome") == "budget":
            print(f"Dừng vì gọi đệ quy quá {config.DLS_NODE_BUDGET:,} lần (limit = {out['depth_limit']})\n")
        else:
            print("Không tìm thấy lời giải\n")
        return
    acts = out["actions"]
    shown = acts if len(acts) <= 30 else acts[:20] + [f"... ({len(acts) - 30} hành động) ..."] + acts[-10:]
    print("Hành động:", shown)
    print("Số bước:", out["total_steps"], "| Tổng chi phí:", out["total_cost"])
    print("Node mở rộng:", out["expanded_nodes"], "| Trạng thái khám phá:", out["discovered_nodes"],
          "| Frontier lớn nhất:", out["max_frontier_size"], "| Thời gian:", out["execution_time_ms"], "ms")
    if out["total_steps"] <= 30:
        print("Đường đi:")
        for i, st in enumerate(out["path"]):
            print(f"State {i}:")
            in_state(st)
    print()


if __name__ == "__main__":
    S = input("Nhập vào trạng thái đầu: ")
    G = input("Nhập vào trạng thái đích: ")
    try:
        L = parse_depth_limit(input(f"Nhập giới hạn độ sâu cho DLS (limit, mặc định {config.DLS_DEFAULT_LIMIT}): ").strip()
                              or config.DLS_DEFAULT_LIMIT, config.DLS_MIN_LIMIT, config.DLS_MAX_LIMIT)
        for key in ALGORITHMS:
            chay(key, S, G, L)
    except InvalidStateError as e:
        print(e)
