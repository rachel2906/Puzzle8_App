from flask import jsonify

import config

RESULT_KEYS = (
    "algorithm", "actions", "path", "total_steps", "total_cost", "path_costs", "expanded_nodes", "explored_count",
    "discovered_nodes", "max_frontier_size", "execution_time_ms", "trace",
    "trace_truncated", "initial_state", "goal_state", "depth_limit", "outcome",
)


def payload(success, message, error=None, **data):
    body = {"success": success, "message": message, "error": error}
    for k in RESULT_KEYS:
        body[k] = data.get(k)
    for k, v in data.items():
        body.setdefault(k, v)
    return body


def error_json(status, error, message, **extra):
    return jsonify({"success": False, "error": error, "message": message, **extra}), status


def unsolvable_message(algo, a, b):
    return (f"Không thể chuyển từ Trạng thái đầu sang Trạng thái đích: số nghịch thế ({a} và {b}) "
            f"khác tính chẵn lẻ, nên {algo} không được chạy. Hãy hoán đổi thêm một cặp ô số "
            "(không phải ô trống) hoặc dùng Random.")


def fmt_int(n):
    return f"{n:,}".replace(",", ".")


def result_payload(out):
    algo = out["algorithm"]
    if not out["solvable"]:
        msg = unsolvable_message(algo, out["initial_inversions"], out["goal_inversions"])
        return payload(False, msg, "unsolvable", algorithm=algo, initial_state=out["initial"],
                       goal_state=out["goal"], initial_inversions=out["initial_inversions"],
                       goal_inversions=out["goal_inversions"]), 422
    fields = {k: out.get(k) for k in RESULT_KEYS if k in out}
    fields.update(initial_state=out["initial"], goal_state=out["goal"])
    if not out["found"]:
        outcome = out.get("outcome")
        limit = out.get("depth_limit")
        if outcome == "cutoff":
            msg = (f"{algo}: cutoff. Không tìm thấy Goal trong giới hạn độ sâu {limit}. "
                   "Hãy tăng giới hạn độ sâu rồi chạy lại.")
            return payload(False, msg, "cutoff", **fields), 422
        if outcome == "failure":
            return payload(False, f"{algo}: failure. Đã duyệt hết mọi nhánh mà không có lời giải.",
                           "not_found", **fields), 422
        if outcome == "budget":
            msg = (f"{algo} dừng vì đã gọi đệ quy quá {fmt_int(config.DLS_NODE_BUDGET)} lần mà chưa thấy Goal "
                   f"(giới hạn độ sâu {limit}). DLS không có tập Explored nên số node tăng rất nhanh theo độ sâu. "
                   "Hãy thử giới hạn nhỏ hơn hoặc chọn Goal gần Initial hơn.")
            return payload(False, msg, "budget_exceeded", **fields), 422
        return payload(False, f"{algo} đã duyệt hết Frontier mà không tìm thấy Goal.", "not_found", **fields), 422
    if out["total_steps"] == 0:
        msg = f"{algo}: Trạng thái đầu trùng Trạng thái đích, lời giải có 0 bước."
    else:
        msg = f"{algo} tìm thấy lời giải gồm {fmt_int(out['total_steps'])} bước."
    return payload(True, msg, None, **fields), 200
