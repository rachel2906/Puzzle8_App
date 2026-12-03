MOVES = {
    "Up": -3,
    "Down": 3,
    "Left": -1,
    "Right": 1,
}

STANDARD_GOAL = (1, 2, 3, 4, 5, 6, 7, 8, 0)
DEFAULT_INITIAL = (2, 8, 3, 1, 6, 4, 7, 0, 5)
DEFAULT_GOAL = (1, 2, 3, 8, 0, 4, 7, 6, 5)


class Node:
    __slots__ = ("state", "parent", "action", "depth", "path_cost")

    def __init__(self, state, parent=None, action=None, path_cost=0):
        self.state = state
        self.parent = parent
        self.action = action
        self.depth = 0 if parent is None else parent.depth + 1
        self.path_cost = path_cost


class Problem:
    def __init__(self, initial_state, goal_condition, actions, result, step_cost=None):
        self.initial_state = initial_state
        self.goal_condition = goal_condition
        self.actions = actions
        self.result = result
        self.step_cost = step_cost or (lambda state, action: 1)

    def is_goal(self, state):
        return state == self.goal_condition


def hanhdong(state):
    i = state.index(0)
    acts = []
    if i >= 3:
        acts.append("Up")
    if i < 6:
        acts.append("Down")
    if i % 3 > 0:
        acts.append("Left")
    if i % 3 < 2:
        acts.append("Right")
    return acts


def result(state, action):
    i = state.index(0)
    j = i + MOVES[action]
    s = list(state)
    s[i], s[j] = s[j], s[i]
    return tuple(s)


def chi_phi(state, action):
    if action == "Up" or action == "Down":
        return 1
    return 2


def in_state(state):
    for r in range(3):
        print(*state[r * 3: r * 3 + 3])
    print()
