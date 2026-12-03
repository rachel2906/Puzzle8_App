import config
from puzzle.model import Node

from .common import Tracer, build_result, children_node

CUTOFF = "cutoff"
FAILURE = "failure"
BUDGET = "budget"


class Dem:
    """Bộ đếm có __len__ để dùng chung Tracer (DLS không có tập explored/discovered)."""

    def __init__(self):
        self.n = 0

    def __len__(self):
        return self.n


def DLS(problem, include_trace=False, trace_limit=300, depth_limit=config.DLS_DEFAULT_LIMIT,
        node_budget=config.DLS_NODE_BUDGET):
    tracer = Tracer(include_trace, trace_limit, pop_from_end=True)
    root = Node(problem.initial_state)

    stack = [root]          # call stack của đệ quy: node gốc ... node đang xét
    visited = Dem()         # số lần gọi Recursive_DLS (= số node được sinh ra)
    expanded = 0
    max_stack = 1

    tracer.record("init", None, [], stack, visited, visited, False)

    def recursive_dls(node, limit):
        nonlocal expanded, max_stack
        visited.n += 1
        if visited.n > node_budget:
            return BUDGET
        tracer.pop(node)

        if problem.is_goal(node.state):
            tracer.record("goal", node, [], stack, visited, visited, True, force=True)
            return node
        if limit == 0:
            tracer.record("cutoff", node, [], stack, visited, visited, False)
            return CUTOFF

        expanded += 1
        children = []
        if tracer.enabled and tracer.popped <= tracer.limit:
            for action in problem.actions(node.state):
                state = problem.result(node.state, action)
                tracer.child(children, state, action, "next",
                             node.path_cost + problem.step_cost(node.state, action))
        tracer.record("expand", node, children, stack, visited, visited, False)

        cutoff_occurred = False
        for action in problem.actions(node.state):
            child = children_node(problem, node, action)
            stack.append(child)
            max_stack = max(max_stack, len(stack))
            result = recursive_dls(child, limit - 1)
            stack.pop()
            if result == CUTOFF:
                cutoff_occurred = True
            elif result != FAILURE:
                return result          # Node (tìm thấy Goal) hoặc BUDGET
        return CUTOFF if cutoff_occurred else FAILURE

    res = recursive_dls(root, depth_limit)

    if isinstance(res, Node):
        out = build_result(tracer, res, expanded, visited, max_stack)
        out["outcome"] = "goal"
    else:
        out = build_result(tracer, None, expanded, visited, max_stack)
        out["outcome"] = res
    out["depth_limit"] = depth_limit
    return out
