import config
from algorithms import get_algorithm
from puzzle.model import Problem, chi_phi, hanhdong, result
from puzzle.validation import InvalidStateError, inversion_count, is_solvable, parse_state


def normalize_algorithm(key):
    meta = get_algorithm(key)
    if meta is None:
        raise InvalidStateError("Thuật toán không tồn tại trong danh sách.")
    return meta


def solve(algorithm, initial_raw, goal_raw, include_trace=False, trace_limit=300, depth_limit=None):
    meta = normalize_algorithm(algorithm)
    initial = parse_state(initial_raw, "Trạng thái đầu")
    goal = parse_state(goal_raw, "Trạng thái đích")
    base = {"algorithm": meta["id"], "initial": list(initial), "goal": list(goal)}
    if not is_solvable(initial, goal):
        base.update({
            "solvable": False,
            "initial_inversions": inversion_count(initial),
            "goal_inversions": inversion_count(goal),
        })
        return base
    problem = Problem(initial, goal, hanhdong, result, chi_phi)
    extra = {}
    if "depth_limit" in meta.get("params", ()):
        extra["depth_limit"] = config.DLS_DEFAULT_LIMIT if depth_limit is None else depth_limit
    out = meta["run"](problem, include_trace=include_trace, trace_limit=trace_limit, **extra)
    out.update(base)
    out["solvable"] = True
    return out
