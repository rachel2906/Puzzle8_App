import heapq
from collections import deque


def Hang_doi():
    return deque()


def Ngan_xep():
    return []


def Cuoi_hang_doi(frontier, node):
    frontier.append(node)


def Dau_hang_doi(hangdoi):
    if hang_doi_rong(hangdoi):
        return None
    return hangdoi.popleft()


def Cuoi_ngan_xep(ngan_xep):
    if hang_doi_rong(ngan_xep):
        return None
    return ngan_xep.pop()


def hang_doi_rong(frontier):
    return len(frontier) == 0


def Hang_doi_uu_tien():
    return {"heap": [], "nodes": {}, "dem": 0}


def ENQUEUE(frontier, node):
    frontier["dem"] += 1
    frontier["nodes"][node.state] = (node, frontier["dem"])
    heapq.heappush(frontier["heap"], (node.path_cost, frontier["dem"], node))


def DEQUEUE(frontier):
    while frontier["heap"]:
        cost, dem, node = heapq.heappop(frontier["heap"])
        muc = frontier["nodes"].get(node.state)
        if muc is not None and muc[0] is node:
            del frontier["nodes"][node.state]
            return node
    return None


def IN_FRONTIER(frontier, state):
    return state in frontier["nodes"]


def COST_IN_FRONTIER(frontier, state):
    return frontier["nodes"][state][0].path_cost


def REPLACE(frontier, child):
    ENQUEUE(frontier, child)


def uu_tien_rong(frontier):
    return len(frontier["nodes"]) == 0


def kich_thuoc_uu_tien(frontier):
    return len(frontier["nodes"])


def sap_xep_uu_tien(frontier):
    return [n for n, d in sorted(frontier["nodes"].values(), key=lambda m: (m[0].path_cost, m[1]))]
