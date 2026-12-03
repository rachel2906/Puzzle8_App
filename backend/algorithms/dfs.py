from puzzle.model import Node

from .common import Tracer, build_result, children_node
from .frontier import Cuoi_hang_doi, Cuoi_ngan_xep, Ngan_xep, hang_doi_rong


def DFS(problem, include_trace=False, trace_limit=300):
    tracer = Tracer(include_trace, trace_limit, pop_from_end=True)
    node = Node(problem.initial_state)

    frontier = Ngan_xep()
    Cuoi_hang_doi(frontier, node)
    explored = set()
    discovered = {node.state}
    expanded = 0
    max_frontier = 1

    tracer.record("init", None, [], frontier, explored, discovered, False)

    while not hang_doi_rong(frontier):
        node = Cuoi_ngan_xep(frontier)
        tracer.pop(node)
        explored.add(node.state)

        if problem.is_goal(node.state):
            tracer.record("goal", node, [], frontier, explored, discovered, True, force=True)
            return build_result(tracer, node, expanded, discovered, max_frontier)

        expanded += 1
        children = []

        for action in problem.actions(node.state):
            child = children_node(problem, node, action)

            if child.state in discovered:
                status = "explored" if child.state in explored else "in_frontier"
                tracer.child(children, child.state, action, status, child.path_cost)
                continue

            discovered.add(child.state)
            Cuoi_hang_doi(frontier, child)
            max_frontier = max(max_frontier, len(frontier))
            tracer.child(children, child.state, action, "pushed", child.path_cost)

        tracer.record("expand", node, children, frontier, explored, discovered, False)

    return build_result(tracer, None, expanded, discovered, max_frontier)
