from puzzle.model import Node

from .common import Tracer, build_result, children_node
from .frontier import Cuoi_hang_doi, Dau_hang_doi, Hang_doi, hang_doi_rong


def BFS(problem, include_trace=False, trace_limit=300):
    tracer = Tracer(include_trace, trace_limit, pop_from_end=False)
    node = Node(problem.initial_state)

    frontier = Hang_doi()
    Cuoi_hang_doi(frontier, node)
    explored = set()
    discovered = {node.state}
    expanded = 0
    max_frontier = 1

    tracer.record("init", None, [], frontier, explored, discovered, False)

    if problem.is_goal(node.state):
        tracer.pop(node)
        tracer.record("goal", node, [], frontier, explored, discovered, True, force=True)
        return build_result(tracer, node, expanded, discovered, max_frontier)

    while not hang_doi_rong(frontier):
        node = Dau_hang_doi(frontier)
        tracer.pop(node)
        explored.add(node.state)
        expanded += 1
        children = []

        for action in problem.actions(node.state):
            child = children_node(problem, node, action)

            if child.state in discovered:
                status = "explored" if child.state in explored else "in_frontier"
                tracer.child(children, child.state, action, status, child.path_cost)
                continue

            if problem.is_goal(child.state):
                discovered.add(child.state)
                tracer.child(children, child.state, action, "goal", child.path_cost)
                tracer.record("expand", node, children, frontier, explored, discovered, True, force=True)
                return build_result(tracer, child, expanded, discovered, max_frontier)

            discovered.add(child.state)
            Cuoi_hang_doi(frontier, child)
            max_frontier = max(max_frontier, len(frontier))
            tracer.child(children, child.state, action, "pushed", child.path_cost)

        tracer.record("expand", node, children, frontier, explored, discovered, False)

    return build_result(tracer, None, expanded, discovered, max_frontier)
