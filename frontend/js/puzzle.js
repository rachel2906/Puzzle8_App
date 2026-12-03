import { Board } from "./board.js";
import { hideAlert, runAlgorithm, runCompare } from "./actions.js";
import { S, clearResult, clearResults } from "./state.js";
import { MOVES, $, applyAction, el, icon, inversions, same, toast, validActions } from "./utils.js";

const PRESETS = [
  { id: "textbook", name: "Sách giáo khoa · BFS 5 bước", initial: [2, 8, 3, 1, 6, 4, 7, 0, 5], goal: [1, 2, 3, 8, 0, 4, 7, 6, 5] },
  { id: "homework", name: "Bài tập Lab 1 · BFS 2 bước", initial: [1, 2, 3, 4, 0, 6, 7, 5, 8], goal: [1, 2, 3, 4, 5, 6, 7, 8, 0] },
  { id: "onestep", name: "1 bước", initial: [1, 2, 3, 4, 5, 6, 7, 0, 8], goal: [1, 2, 3, 4, 5, 6, 7, 8, 0] },
  { id: "medium", name: "Goal chuẩn · BFS 12 bước", initial: [0, 3, 6, 2, 4, 8, 1, 7, 5], goal: [1, 2, 3, 4, 5, 6, 7, 8, 0] },
  { id: "hard", name: "Khó nhất · BFS 31 bước", initial: [8, 6, 7, 2, 5, 4, 3, 0, 1], goal: [1, 2, 3, 4, 5, 6, 7, 8, 0] },
];

const boards = {};

function updateMarks() {
  for (const name of ["initial", "goal"]) {
    const b = boards[name];
    const st = S[name];
    b.clearMarks();
    validActions(st).forEach((a) => b.tiles[st[st.indexOf(0) + MOVES[a]]].classList.add("movable"));
  }
  $("#mode-hint").innerHTML = icon("i-info") + "<span>Chạm ô số cạnh ô trống để trượt ô đó, hoặc nhập trực tiếp Initial và Goal ở ô bên dưới.</span>";
}

function updateSolvable() {
  const box = $("#solvable-indicator");
  const a = inversions(S.initial);
  const b = inversions(S.goal);
  if (same(S.initial, S.goal)) {
    box.className = "solvable same";
    box.innerHTML = icon("i-info") + "<span>Initial trùng Goal: lời giải có <b>0 bước</b>.</span>";
  } else if (a % 2 === b % 2) {
    box.className = "solvable ok";
    box.innerHTML = icon("i-check") + `<span>Giải được: số nghịch thế ${a} và ${b} cùng tính ${a % 2 ? "lẻ" : "chẵn"}.</span>`;
  } else {
    box.className = "solvable bad";
    box.innerHTML = icon("i-alert") + `<span><b>Không thể giải:</b> số nghịch thế ${a} (${a % 2 ? "lẻ" : "chẵn"}) và ${b} (${b % 2 ? "lẻ" : "chẵn"}) khác tính chẵn lẻ. Hãy hoán đổi thêm một cặp ô số.</span>`;
  }
}

function render({ animate = true, movedTile = null, movedBoard = null } = {}) {
  boards.initial.set(S.initial, { animate, movedTile: movedBoard === "initial" ? movedTile : null });
  boards.goal.set(S.goal, { animate, movedTile: movedBoard === "goal" ? movedTile : null });
  updateMarks();
  updateSolvable();
  syncInputs();
}

function syncInputs() {
  for (const name of ["initial", "goal"]) {
    const input = $(`#input-${name}`);
    input.value = S[name].join(" ");
    input.classList.remove("is-invalid");
  }
  const hint = $("#manual-hint");
  hint.classList.remove("is-error");
  hint.innerHTML = HINT;
}

const HINT = "Nhập 9 số từ 0 đến 8, mỗi số một lần, đọc theo hàng (0 là ô trống). Có thể gõ cách nhau bằng dấu cách, dấu phẩy, hoặc liền nhau như <code>283164705</code>. Nhấn Enter hoặc Áp dụng.";

function parseInput(text, label) {
  const raw = text.trim();
  if (!raw) return { error: `${label}: chưa nhập.` };
  let parts = raw.split(/[\s,;.\-/]+/).filter(Boolean);
  if (parts.length === 1 && /^\d+$/.test(parts[0]) && parts[0].length > 1) parts = parts[0].split("");
  if (parts.some((p) => !/^\d+$/.test(p))) return { error: `${label}: chỉ được nhập số từ 0 đến 8.` };
  const nums = parts.map(Number);
  if (nums.length !== 9) return { error: `${label}: cần đúng 9 số (đang có ${nums.length}).` };
  const out = [...new Set(nums.filter((n) => n > 8))];
  if (out.length) return { error: `${label}: có số ngoài phạm vi 0–8 (${out.join(", ")}).` };
  const dup = [...new Set(nums.filter((n, i) => nums.indexOf(n) !== i))];
  if (dup.length) {
    const missing = [...Array(9).keys()].filter((n) => !nums.includes(n));
    return { error: `${label}: số bị lặp (${dup.join(", ")}), thiếu số (${missing.join(", ")}).` };
  }
  return { state: nums };
}

function applyInputs() {
  const results = { initial: parseInput($("#input-initial").value, "Initial"), goal: parseInput($("#input-goal").value, "Goal") };
  const errors = [];
  for (const name of ["initial", "goal"]) {
    $(`#input-${name}`).classList.toggle("is-invalid", !!results[name].error);
    if (results[name].error) errors.push(results[name].error);
  }
  const hint = $("#manual-hint");
  if (errors.length) {
    hint.classList.add("is-error");
    hint.textContent = errors.join(" ");
    return;
  }
  if (same(results.initial.state, S.initial) && same(results.goal.state, S.goal)) {
    syncInputs();
    return;
  }
  S.initial = results.initial.state;
  S.goal = results.goal.state;
  $("#preset-select").value = "";
  statesChanged();
  toast("Đã áp dụng trạng thái vừa nhập.");
}

function statesChanged(opts = {}) {
  hideAlert();
  render(opts);
  clearResults();
}

function onTap(name, value) {
  const st = S[name];
  const idx = st.indexOf(value);
  const blank = st.indexOf(0);
  const dist = Math.abs(Math.floor(idx / 3) - Math.floor(blank / 3)) + Math.abs((idx % 3) - (blank % 3));
  if (dist === 1) {
    [st[idx], st[blank]] = [st[blank], st[idx]];
    statesChanged({ movedTile: value, movedBoard: name });
  } else {
    const t = boards[name].tiles[value];
    t.classList.remove("shake");
    void t.offsetWidth;
    t.classList.add("shake");
  }
}

function bindBoards() {
  for (const name of ["initial", "goal"]) {
    boards[name].root.addEventListener("click", (e) => {
      const t = e.target.closest(".tile");
      if (t) onTap(name, Number(t.dataset.value));
    });
  }
  document.addEventListener("keydown", (e) => {
    if (!$("#tab-solver").classList.contains("is-active")) return;
    if (["INPUT", "SELECT", "TEXTAREA"].includes(document.activeElement?.tagName)) return;
    const a = { ArrowUp: "Up", ArrowDown: "Down", ArrowLeft: "Left", ArrowRight: "Right" }[e.key];
    if (!a) return;
    e.preventDefault();
    if (!validActions(S.initial).includes(a)) return;
    const moved = S.initial[S.initial.indexOf(0) + MOVES[a]];
    S.initial = applyAction(S.initial, a);
    statesChanged({ movedTile: moved, movedBoard: "initial" });
  });
}

function depthHint(error) {
  const h = $("#depth-hint");
  const { min, max } = S.depthRange;
  h.classList.toggle("is-error", !!error);
  h.textContent = error || `Số nguyên từ ${min} đến ${max}. Chỉ DLS dùng giới hạn này (nút So sánh cũng dùng giá trị này cho DLS).`;
}

function applyDepth() {
  const input = $("#input-depth");
  const { min, max } = S.depthRange;
  const raw = input.value.trim();
  const n = Number(raw);
  const ok = raw !== "" && Number.isInteger(n) && n >= min && n <= max;
  input.classList.toggle("is-invalid", !ok);
  if (!ok) {
    S.depthLimit = null;
    depthHint(`Giới hạn độ sâu phải là số nguyên từ ${min} đến ${max}.`);
    return;
  }
  depthHint("");
  if (n !== S.depthLimit) {
    S.depthLimit = n;
    clearResult("DLS");
  }
}

function bindDepth() {
  const input = $("#input-depth");
  input.min = String(S.depthRange.min);
  input.max = String(S.depthRange.max);
  input.value = String(S.depthLimit);
  depthHint("");
  input.addEventListener("input", applyDepth);
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      applyDepth();
    }
  });
}

function bindButtons() {
  $("#btn-reset").addEventListener("click", () => {
    S.initial = S.defaults.initial.slice();
    S.goal = S.defaults.goal.slice();
    $("#preset-select").value = "";
    statesChanged();
    toast("Đã khôi phục trạng thái mặc định.");
  });
  $("#btn-swap-boards").addEventListener("click", () => {
    [S.initial, S.goal] = [S.goal, S.initial];
    statesChanged({ animate: false });
  });
  const presetSel = $("#preset-select");
  PRESETS.forEach((p) => presetSel.appendChild(el("option", { value: p.id }, p.name)));
  presetSel.addEventListener("change", () => {
    const p = PRESETS.find((x) => x.id === presetSel.value);
    if (!p) return;
    S.initial = p.initial.slice();
    S.goal = p.goal.slice();
    statesChanged();
  });
  $("#btn-apply").addEventListener("click", applyInputs);
  for (const name of ["initial", "goal"]) {
    $(`#input-${name}`).addEventListener("keydown", (e) => {
      if (e.key === "Enter") {
        e.preventDefault();
        applyInputs();
      }
    });
    $(`#input-${name}`).addEventListener("input", (e) => e.target.classList.remove("is-invalid"));
  }
  $("#btn-solve").addEventListener("click", () => runAlgorithm(S.algo, { buttons: [$("#btn-solve")] }));
  $("#btn-compare").addEventListener("click", () => runCompare({ buttons: [$("#btn-compare"), $("#cmp-run")] }));
}

export function initPuzzle() {
  boards.initial = new Board($("#board-initial"));
  boards.goal = new Board($("#board-goal"));
  bindBoards();
  bindButtons();
  bindDepth();
  render({ animate: false });
}
