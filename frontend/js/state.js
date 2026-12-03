const PALETTE = [
  ["#38bdf8", "#2563eb", "56, 189, 248"],
  ["#f472b6", "#a21caf", "244, 114, 182"],
  ["#fbbf24", "#d97706", "251, 191, 36"],
  ["#34d399", "#059669", "52, 211, 153"],
  ["#a78bfa", "#6d28d9", "167, 139, 250"],
  ["#fb7185", "#e11d48", "251, 113, 133"],
];

export const FRONTIER_INFO = {
  queue: {
    icon: "i-queue", name: "Queue (FIFO)", title: "Frontier · Queue", seg: "Queue", op: "popleft()",
    where: "đầu hàng đợi", desc: "hàng đợi FIFO", tag: "QUEUE · FIFO", chip: "Queue · popleft()",
    first: "ĐẦU", last: "CUỐI", push: "Push vào cuối Queue",
  },
  stack: {
    icon: "i-stack", name: "Stack (LIFO)", title: "Frontier · Stack", seg: "Stack", op: "pop()",
    where: "đỉnh stack", desc: "ngăn xếp LIFO", tag: "STACK · LIFO", chip: "Stack · pop()",
    first: "ĐỈNH", last: "ĐÁY", push: "Push lên đỉnh Stack",
  },
  priority: {
    icon: "i-priority", name: "Priority Queue (PATH_COST)", title: "Frontier · Priority Queue", seg: "Priority", op: "DEQUEUE()",
    where: "hàng đợi ưu tiên (PATH_COST nhỏ nhất)", desc: "hàng đợi ưu tiên theo PATH_COST", tag: "PRIORITY · g", chip: "Priority · g nhỏ nhất",
    first: "g NHỎ NHẤT", last: "g LỚN NHẤT", push: "ENQUEUE theo g",
  },
  recursion: {
    icon: "i-stack", name: "Call stack (đệ quy)", title: "Call stack · Đệ quy", seg: "Call stack", op: "Recursive_DLS()",
    where: "đỉnh call stack", desc: "call stack của lời gọi đệ quy", tag: "RECURSION · LIMIT", chip: "Đệ quy · limit",
    first: "ĐỈNH", last: "ĐÁY", push: "Gọi đệ quy",
    exploredLabel: "Đã duyệt", maxLabel: "Độ sâu stack lớn nhất",
  },
};

export const frontierInfo = (meta) => FRONTIER_INFO[meta?.frontier] || FRONTIER_INFO.queue;

export const S = {
  algorithms: [],
  algo: null,
  defaults: { initial: [], goal: [] },
  traceLimit: 300,
  costRule: "",
  initial: [],
  goal: [],
  results: {},
  compareReady: false,
  failed: {},
  depthLimit: 10,
  depthRange: { min: 0, max: 50 },
  busy: false,
};

const listeners = {};

export function on(name, fn) {
  (listeners[name] = listeners[name] || []).push(fn);
}

export function emit(name, data) {
  (listeners[name] || []).forEach((fn) => fn(data));
}

export function algoMeta(id = S.algo) {
  return S.algorithms.find((a) => a.id === id) || null;
}

export function algoColors(id) {
  const idx = Math.max(0, S.algorithms.findIndex((a) => a.id === id));
  return PALETTE[idx % PALETTE.length];
}

export function paint(elm, id) {
  const [c1, c2, rgb] = algoColors(id);
  elm.style.setProperty("--algo", c1);
  elm.style.setProperty("--algo-2", c2);
  elm.style.setProperty("--algo-rgb", rgb);
}

export function setAlgo(id) {
  if (!algoMeta(id) || S.algo === id) return;
  S.algo = id;
  emit("algo-changed", id);
}

export function usesParam(meta, name) {
  return !!meta && Array.isArray(meta.params) && meta.params.includes(name);
}

export function clearResult(id) {
  delete S.results[id];
  delete S.failed[id];
  S.compareReady = false;
  emit("results-changed");
}

export function clearResults() {
  S.results = {};
  S.failed = {};
  S.compareReady = false;
  emit("results-changed");
}
