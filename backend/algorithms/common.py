import time
from collections import deque
from itertools import islice

from puzzle.model import Node

FRONT_PREVIEW = 10
BACK_PREVIEW = 4
EXPLORED_PREVIEW = 8


def children_node(problem, parent, action):
    state_moi = problem.result(parent.state, action)
    chi_phi = parent.path_cost + problem.step_cost(parent.state, action)
    return Node(state=state_moi, parent=parent, action=action, path_cost=chi_phi)


def solution_path(node):
    path = []
    while node is not None:
        path.append(node.state)
        node = node.parent
    path.reverse()
    return path


def solution(node):
    actions = []
    while node.parent is not None:
        actions.append(node.action)
        node = node.parent
    actions.reverse()
    return actions


def _node_info(n):
    return {"state": list(n.state), "depth": n.depth, "action": n.action, "cost": n.path_cost}


class Tracer:
    def __init__(self, enabled, limit, pop_from_end=False, order=None, size=None):
        self.enabled = enabled
        self.limit = limit
        self.pop_from_end = pop_from_end
        self.order = order
        self.size = size or len
        self.events = []
        self.truncated = False
        self.popped = 0
        self.last_recorded = 0
        self.recent = deque(maxlen=EXPLORED_PREVIEW)
        self.started = time.perf_counter()

    def _order(self, frontier):
        if self.order:
            return iter(self.order(frontier))
        return reversed(frontier) if self.pop_from_end else iter(frontier)

    def _preview(self, frontier):
        size = self.size(frontier)
        front = [_node_info(n) for n in islice(self._order(frontier), FRONT_PREVIEW)]
        back = []
        if size > FRONT_PREVIEW:
            start = max(FRONT_PREVIEW, size - BACK_PREVIEW)
            back = [_node_info(n) for n in islice(self._order(frontier), start, size)]
        return front, back

    def pop(self, node):
        self.popped += 1
        if self.enabled:
            self.recent.appendleft(node.state)

    def record(self, kind, node, children, frontier, explored, discovered, goal_found, force=False):
        if not self.enabled:
            return
        if node is not None and self.popped > self.limit and not force:
            self.truncated = True
            return
        if force and self.popped > self.limit:
            self.truncated = True
        front, back = self._preview(frontier)
        self.events.append({
            "kind": kind,
            "step": self.popped,
            "node": None if node is None else {
                "state": list(node.state),
                "depth": node.depth,
                "action": node.action,
                "cost": node.path_cost,
                "parent": list(node.parent.state) if node.parent else None,
            },
            "children": children,
            "frontier_size": self.size(frontier),
            "frontier_front": front,
            "frontier_back": back,
            "explored_count": len(explored),
            "explored_recent": [list(s) for s in self.recent],
            "discovered_count": len(discovered),
            "skipped_before": max(0, self.popped - self.last_recorded - 1) if node is not None else 0,
            "goal_found": goal_found,
        })
        if node is not None:
            self.last_recorded = self.popped

    def child(self, children, state, action, status, cost=None):
        if self.enabled:
            children.append({"state": list(state), "action": action, "status": status, "cost": cost})


def build_result(tracer, goal_node, expanded, discovered, max_frontier):
    elapsed = round((time.perf_counter() - tracer.started) * 1000, 3)
    base = {
        "expanded_nodes": expanded,
        "explored_count": tracer.popped,
        "discovered_nodes": len(discovered),
        "max_frontier_size": max_frontier,
        "execution_time_ms": elapsed,
        "trace": tracer.events if tracer.enabled else None,
        "trace_truncated": tracer.truncated,
    }
    if goal_node is None:
        base.update({"found": False, "actions": [], "path": [], "total_steps": None, "total_cost": None, "path_costs": []})
        return base
    actions = solution(goal_node)
    costs = []
    n = goal_node
    while n is not None:
        costs.append(n.path_cost)
        n = n.parent
    costs.reverse()
    base.update({
        "path_costs": costs,
        "found": True,
        "actions": actions,
        "path": [list(s) for s in solution_path(goal_node)],
        "total_steps": len(actions),
        "total_cost": goal_node.path_cost,
    })
    return base
