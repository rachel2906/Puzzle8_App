import { Board } from "./board.js";
import { runAlgorithm } from "./actions.js";
import { S, algoMeta, frontierInfo, on } from "./state.js";
import { ACTION_INFO, $, $$, el, fmt, fmtMs, icon, mini, setPlayIcon } from "./utils.js";

const LONG = 40;
const pb = { algo: null, i: 0, timer: null, board: null };

const result = () => (pb.algo ? S.results[pb.algo] : null);

function renderStats(r, meta) {
  $("#result-banner").innerHTML = icon("i-check") + "<span></span>";
  $("#result-banner span").textContent = r.message;
  const stats = [
    { label: "Tổng số bước", icon: "i-steps", value: fmt(r.total_steps), hero: true, hint: meta.frontier === "recursion" ? `Giới hạn độ sâu (limit) = ${fmt(r.depth_limit)}` : "" },
    { label: "Tổng chi phí (g)", icon: "i-priority", value: fmt(r.total_cost), hint: S.costRule },
    { label: "Node đã mở rộng", icon: "i-target", value: fmt(r.expanded_nodes) },
    { label: meta.frontier === "recursion" ? "Node đã sinh ra (lần gọi đệ quy)" : "Trạng thái đã khám phá", icon: "i-search", value: fmt(r.discovered_nodes) },
    { label: frontierInfo(meta).maxLabel || "Frontier lớn nhất", icon: frontierInfo(meta).icon, value: fmt(r.max_frontier_size) },
    { label: "Thời gian thực thi", icon: "i-clock", value: fmtMs(r.execution_time_ms), unit: "ms" },
  ];
  $("#stats-grid").innerHTML = stats.map((s) => `<div class="stat ${s.hero ? "stat-hero" : ""}"><div class="stat-label">${icon(s.icon)}${s.label}</div><div class="stat-value">${s.value}${s.unit ? `<small>${s.unit}</small>` : ""}</div>${s.hint ? `<div class="stat-hint">${s.hint}</div>` : ""}</div>`).join("");
  const pair = $("#pair-row");
  pair.innerHTML = "";
  const a = el("div", { class: "pair-item" });
  a.append(mini(r.initial_state, { size: "lg" }), el("span", { class: "badge badge-violet" }, "Initial"));
  const b = el("div", { class: "pair-item" });
  b.append(mini(r.goal_state, { size: "lg", cls: "teal" }), el("span", { class: "badge badge-teal" }, "Goal"));
  pair.append(a, el("span", { class: "arrow" }, icon("i-right")), b);
}

function renderActions(r) {
  const n = r.total_steps;
  const chips = $("#action-chips");
  chips.innerHTML = "";
  if (!n) chips.innerHTML = '<span class="muted small">Không cần hành động nào (0 bước).</span>';
  const idxs = n <= 80 ? [...Array(n).keys()] : [...Array(40).keys(), -1, ...Array.from({ length: 20 }, (_, k) => n - 20 + k)];
  idxs.forEach((k) => {
    if (k === -1) {
      chips.append(el("span", { class: "chip-gap" }, `… ${fmt(n - 60)} hành động ở giữa …`));
      return;
    }
    const act = r.actions[k];
    const c = el("button", { class: "action-chip", type: "button", "data-step": k + 1 }, `<span class="n">${k + 1}</span>${icon(ACTION_INFO[act].icon)}${act}`);
    c.addEventListener("click", () => {
      stop();
      go(k + 1);
    });
    chips.append(c);
  });
}

function renderPath(r) {
  const pg = $("#path-grid");
  pg.innerHTML = "";
  const len = r.path.length;
  const idx = len <= 40 ? [...r.path.keys()] : [...Array(24).keys(), -1, ...Array.from({ length: 8 }, (_, k) => len - 8 + k)];
  idx.forEach((k) => {
    if (k === -1) {
      pg.append(el("div", { class: "path-gap" }, `… ${fmt(len - 32)} trạng thái ở giữa (dùng thanh trượt để xem) …`));
      return;
    }
    const st = r.path[k];
    const isGoal = k === len - 1;
    const moved = k > 0 ? r.path[k - 1][st.indexOf(0)] : null;
    const item = el("button", { class: "path-item", type: "button", "data-step": k });
    item.append(mini(st, { cls: isGoal ? "st-goal" : "", moved }), el("span", { class: "lbl" }, isGoal ? icon("i-flag") + (k === 0 ? "Step 0 · Goal" : "Goal") : `Step ${fmt(k)}`));
    item.addEventListener("click", () => {
      stop();
      go(k);
      $("#board-playback").scrollIntoView({ behavior: "smooth", block: "center" });
    });
    pg.append(item);
  });
}

function renderProgress(r, meta) {
  const n = r.total_steps;
  const long = n > LONG;
  const dots = $("#pb-dots");
  const slider = $("#pb-slider");
  dots.innerHTML = "";
  dots.hidden = long;
  slider.hidden = !long;
  slider.max = String(n);
  if (!long) {
    r.path.forEach((_, k) => {
      const isGoal = k === n;
      const d = el("button", { class: `step-dot ${isGoal ? "goal" : ""}`, type: "button", title: `Step ${k}` }, isGoal ? "Goal" : String(k));
      d.addEventListener("click", () => {
        stop();
        go(k);
      });
      dots.append(d);
    });
  }
  const note = $("#pb-long-note");
  note.hidden = !long;
  if (long) note.innerHTML = `Lời giải ${meta.short} có <b>${fmt(n)}</b> bước. Hãy kéo thanh trượt hoặc chọn tốc độ 10× / 50× để tua nhanh. Ở tốc độ cao, hiệu ứng trượt ô được tắt để bảng theo kịp.`;
}

function load() {
  stop();
  const meta = algoMeta();
  const r = S.results[S.algo];
  $("#solution-empty").hidden = !!r;
  $("#solution-content").hidden = !r;
  $("#solution-empty-title").textContent = `Chưa có lời giải ${meta ? meta.short : ""}`;
  $("#solution-run span").textContent = `Giải bằng ${meta ? meta.short : ""}`;
  pb.algo = r ? S.algo : null;
  if (!r) return;
  pb.i = 0;
  renderStats(r, meta);
  renderActions(r);
  renderPath(r);
  renderProgress(r, meta);
  pb.board.set(r.path[0], { animate: false });
  go(0, { animate: false });
}

function go(k, { animate = true } = {}) {
  const r = result();
  if (!r) return;
  const n = r.path.length - 1;
  k = Math.max(0, Math.min(n, k));
  const prev = pb.i;
  pb.i = k;
  let moved = null;
  if (k > 0 && Math.abs(k - prev) === 1) {
    const from = k > prev ? r.path[prev] : r.path[k];
    const to = k > prev ? r.path[k] : r.path[prev];
    moved = from[to.indexOf(0)];
  }
  const fast = Number($("#pb-speed").value) < 150 && pb.timer;
  pb.board.set(r.path[k], { animate: animate && !fast && Math.abs(k - prev) <= 1, movedTile: fast ? null : moved });
  const isGoal = k === n;
  $("#board-playback").classList.toggle("is-goal", isGoal);
  $("#pb-goal").hidden = !isGoal;
  $("#pb-counter").textContent = n === 0 ? "Step 0 · Goal" : `Step ${fmt(k)} / ${fmt(n)}`;
  const act = $("#pb-action");
  if (k === 0) {
    act.innerHTML = n === 0
      ? `<span class="act">${icon("i-flag")}Initial đã là Goal</span><span class="sub">Không cần di chuyển.</span>`
      : `<span class="act">${icon("i-flag")}Trạng thái ban đầu</span><span class="sub">${pb.algo} · nhấn Play hoặc Next để bắt đầu.</span>`;
  } else {
    const a = r.actions[k - 1];
    const info = ACTION_INFO[a];
    const tile = r.path[k - 1][r.path[k].indexOf(0)];
    const g = r.path_costs && r.path_costs.length ? ` · g = ${fmt(r.path_costs[k])}` : "";
    act.innerHTML = `<span class="act">${icon(info.icon)}${info.label}</span><span class="sub">Ô trống đi ${info.blank} · ô số ${tile} trượt ${info.tile}${g}</span>`;
  }
  $("#pb-fill").style.width = n === 0 ? "100%" : `${(k / n) * 100}%`;
  const slider = $("#pb-slider");
  slider.value = String(k);
  slider.style.setProperty("--p", n ? `${(k / n) * 100}%` : "100%");
  $$("#pb-dots .step-dot").forEach((d, i) => {
    d.classList.toggle("current", i === k);
    d.classList.toggle("done", i < k);
  });
  $$("#action-chips .action-chip").forEach((c) => c.classList.toggle("current", Number(c.dataset.step) === k));
  $$("#path-grid .path-item").forEach((p) => p.classList.toggle("current", Number(p.dataset.step) === k));
  $("#pb-prev").disabled = k === 0;
  $("#pb-restart").disabled = k === 0;
  $("#pb-next").disabled = k === n;
  $("#pb-end").disabled = k === n;
  $("#pb-play").disabled = n === 0;
}

function play() {
  const r = result();
  if (!r || r.path.length < 2) return;
  stop();
  if (pb.i >= r.path.length - 1) go(0);
  setPlayIcon($("#pb-play"), true);
  pb.timer = setInterval(() => {
    if (pb.i >= r.path.length - 1) return stop();
    go(pb.i + 1);
    if (pb.i >= r.path.length - 1) stop();
  }, Number($("#pb-speed").value));
}

function stop() {
  clearInterval(pb.timer);
  pb.timer = null;
  setPlayIcon($("#pb-play"), false);
}

export function initPlayback() {
  pb.board = new Board($("#board-playback"));
  setPlayIcon($("#pb-play"), false);
  $("#pb-play").addEventListener("click", () => (pb.timer ? stop() : play()));
  $("#pb-next").addEventListener("click", () => { stop(); go(pb.i + 1); });
  $("#pb-prev").addEventListener("click", () => { stop(); go(pb.i - 1); });
  $("#pb-restart").addEventListener("click", () => { stop(); go(0); });
  $("#pb-end").addEventListener("click", () => { stop(); go(Infinity, { animate: false }); });
  $("#pb-slider").addEventListener("input", (e) => { stop(); go(Number(e.target.value), { animate: false }); });
  $("#pb-speed").addEventListener("change", () => { if (pb.timer) play(); });
  $("#solution-run").addEventListener("click", () => runAlgorithm(S.algo, { stay: true, buttons: [$("#solution-run")] }));
  on("algo-changed", load);
  on("results-changed", load);
  on("tab-changed", (name) => { if (name !== "solution") stop(); });
  load();
}
