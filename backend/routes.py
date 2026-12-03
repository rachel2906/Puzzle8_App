from flask import Blueprint, jsonify, request

import config
from algorithms import ALGORITHMS, list_algorithms
from puzzle.model import DEFAULT_GOAL, DEFAULT_INITIAL, STANDARD_GOAL
from puzzle.validation import InvalidStateError, inversion_count, is_solvable, parse_depth_limit, parse_state
from responses import error_json, payload, result_payload, unsolvable_message
from solver import normalize_algorithm, solve

api = Blueprint("api", __name__, url_prefix="/api")


def read_json():
    data = request.get_json(silent=True)
    if data is None:
        raise ValueError("Dữ liệu gửi lên phải là JSON hợp lệ.")
    if not isinstance(data, dict):
        raise ValueError("Dữ liệu JSON phải là một object.")
    return data


def trace_limit_from(data):
    v = data.get("trace_limit", config.TRACE_LIMIT)
    if isinstance(v, bool) or not isinstance(v, int):
        v = config.TRACE_LIMIT
    return max(1, min(config.TRACE_LIMIT, v))


def depth_limit_from(data):
    raw = data.get("depth_limit")
    if raw is None:
        return config.DLS_DEFAULT_LIMIT
    return parse_depth_limit(raw, config.DLS_MIN_LIMIT, config.DLS_MAX_LIMIT)


@api.get("/health")
def health():
    return jsonify({"success": True, "status": "ok", "message": "Backend đang hoạt động."})


@api.get("/config")
def app_config():
    return jsonify({
        "success": True,
        "algorithms": list_algorithms(),
        "default_initial": list(DEFAULT_INITIAL),
        "default_goal": list(DEFAULT_GOAL),
        "standard_goal": list(STANDARD_GOAL),
        "trace_limit": config.TRACE_LIMIT,
        "depth_limit": {
            "default": config.DLS_DEFAULT_LIMIT,
            "min": config.DLS_MIN_LIMIT,
            "max": config.DLS_MAX_LIMIT,
        },
        "cost_rule": "Up/Down = 1, Left/Right = 2",
    })


@api.post("/solve")
def api_solve():
    try:
        data = read_json()
    except ValueError as e:
        return jsonify(payload(False, str(e), "invalid_request")), 400
    if "initial_state" not in data or "goal_state" not in data:
        return jsonify(payload(False, "Thiếu initial_state hoặc goal_state.", "invalid_request")), 400
    try:
        meta = normalize_algorithm(data.get("algorithm", "BFS"))
    except InvalidStateError as e:
        return jsonify(payload(False, str(e), "invalid_algorithm")), 400
    try:
        out = solve(meta["id"], data["initial_state"], data["goal_state"],
                    bool(data.get("include_trace", False)), trace_limit_from(data),
                    depth_limit_from(data))
    except InvalidStateError as e:
        return jsonify(payload(False, str(e), "invalid_state", algorithm=meta["id"])), 400
    body, status = result_payload(out)
    return jsonify(body), status


@api.post("/compare")
def api_compare():
    try:
        data = read_json()
    except ValueError as e:
        return error_json(400, "invalid_request", str(e))
    if "initial_state" not in data or "goal_state" not in data:
        return error_json(400, "invalid_request", "Thiếu initial_state hoặc goal_state.")
    try:
        initial = parse_state(data["initial_state"], "Trạng thái đầu")
        goal = parse_state(data["goal_state"], "Trạng thái đích")
        depth_limit = depth_limit_from(data)
    except InvalidStateError as e:
        return error_json(400, "invalid_state", str(e))
    if not is_solvable(initial, goal):
        msg = unsolvable_message("thuật toán", inversion_count(initial), inversion_count(goal))
        return error_json(422, "unsolvable", msg, initial_state=list(initial), goal_state=list(goal), results=None)
    include_trace = bool(data.get("include_trace", True))
    limit = trace_limit_from(data)
    results = {}
    for key in ALGORITHMS:
        body, _ = result_payload(solve(key, initial, goal, include_trace, limit, depth_limit))
        results[key] = body
    return jsonify({
        "success": all(r["success"] for r in results.values()),
        "error": None,
        "message": "Đã chạy các thuật toán trên cùng Trạng thái đầu và Trạng thái đích.",
        "initial_state": list(initial),
        "goal_state": list(goal),
        "results": results,
    })
