class InvalidStateError(ValueError):
    pass


def parse_state(raw, label="Trạng thái"):
    if isinstance(raw, str):
        try:
            raw = [int(p) for p in raw.replace(",", " ").split()]
        except ValueError:
            raise InvalidStateError(f"{label} chỉ được chứa các số nguyên từ 0 đến 8.")
    if not isinstance(raw, (list, tuple)):
        raise InvalidStateError(f"{label} phải là một danh sách gồm 9 số.")
    if len(raw) != 9:
        raise InvalidStateError(f"{label} phải có đúng 9 phần tử (hiện có {len(raw)}).")
    for v in raw:
        if isinstance(v, bool) or not isinstance(v, int):
            raise InvalidStateError(f"{label} chỉ được chứa các số nguyên từ 0 đến 8.")
    out = sorted({v for v in raw if v < 0 or v > 8})
    if out:
        raise InvalidStateError(f"{label} chứa số ngoài phạm vi 0–8: {', '.join(map(str, out))}.")
    seen, dup = set(), set()
    for v in raw:
        (dup if v in seen else seen).add(v)
    if dup:
        missing = sorted(set(range(9)) - seen)
        msg = f"{label} có số bị lặp: {', '.join(map(str, sorted(dup)))}"
        if missing:
            msg += f"; thiếu số: {', '.join(map(str, missing))}"
        raise InvalidStateError(msg + ".")
    return tuple(raw)


def inversion_count(state):
    t = [v for v in state if v != 0]
    return sum(1 for i in range(len(t)) for j in range(i + 1, len(t)) if t[i] > t[j])


def is_solvable(initial, goal):
    return inversion_count(initial) % 2 == inversion_count(goal) % 2


def parse_depth_limit(raw, low, high):
    if isinstance(raw, bool):
        raise InvalidStateError("Giới hạn độ sâu phải là số nguyên.")
    if isinstance(raw, str):
        try:
            raw = int(raw.strip())
        except ValueError:
            raise InvalidStateError("Giới hạn độ sâu phải là số nguyên.")
    if isinstance(raw, float) and raw.is_integer():
        raw = int(raw)
    if not isinstance(raw, int):
        raise InvalidStateError("Giới hạn độ sâu phải là số nguyên.")
    if raw < low or raw > high:
        raise InvalidStateError(f"Giới hạn độ sâu phải nằm trong khoảng {low} đến {high}.")
    return raw
