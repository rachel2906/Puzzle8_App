from puzzle.model import Node

from .common import Tracer, build_result, children_node
from .frontier import (
    COST_IN_FRONTIER, DEQUEUE, ENQUEUE, IN_FRONTIER, REPLACE, Hang_doi_uu_tien,
    kich_thuoc_uu_tien, sap_xep_uu_tien, uu_tien_rong,
)


def UCS(problem, include_trace=False, trace_limit=300):
    tracer = Tracer(include_trace, trace_limit, order=sap_xep_uu_tien, size=kich_thuoc_uu_tien)
    node = Node(problem.initial_state, path_cost=0)

    frontier = Hang_doi_uu_tien()
    ENQUEUE(frontier, node)
    explored = set()
    discovered = {node.state}
    expanded = 0
    max_frontier = 1

    tracer.record("init", None, [], frontier, explored, discovered, False)

    while not uu_tien_rong(frontier):
        node = DEQUEUE(frontier)
        tracer.pop(node)

        if problem.is_goal(node.state):
            tracer.record("goal", node, [], frontier, explored, discovered, True, force=True)
            return build_result(tracer, node, expanded, discovered, max_frontier)

        explored.add(node.state)
        expanded += 1
        children = []

        for action in problem.actions(node.state):
            child = children_node(problem, node, action)

            if child.state not in explored and not IN_FRONTIER(frontier, child.state):
                ENQUEUE(frontier, child)
                discovered.add(child.state)
                max_frontier = max(max_frontier, kich_thuoc_uu_tien(frontier))
                tracer.child(children, child.state, action, "pushed", child.path_cost)
            elif IN_FRONTIER(frontier, child.state) and COST_IN_FRONTIER(frontier, child.state) > child.path_cost:
                REPLACE(frontier, child)
                tracer.child(children, child.state, action, "replaced", child.path_cost)
            else:
                status = "explored" if child.state in explored else "in_frontier"
                tracer.child(children, child.state, action, status, child.path_cost)

        tracer.record("expand", node, children, frontier, explored, discovered, False)

    return build_result(tracer, None, expanded, discovered, max_frontier)
