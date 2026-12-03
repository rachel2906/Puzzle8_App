import { runAlgorithm } from "./actions.js";
import { S, algoMeta, frontierInfo, on } from "./state.js";
import { ACTION_INFO, $, $$, el, fmt, icon, key, mini, setPlayIcon } from "./utils.js";

const vz = { algo: null, i: 0, timer: null, exploredShown: 24 };

const result = () => (vz.algo ? S.results[vz.algo] : null);
const meta = () => algoMeta(vz.algo);
const kind = () => meta()?.frontier || "queue";
const showCost = () => kind() === "priority";
const isRec = () => kind() === "recursion";
const stackLike = () => kind() === "stack" || isRec();

function load() {
  stop();
  const m = algoMeta();
  const r = S.results[S.algo];
  vz.algo = r ? S.algo : null;
  $("#viz-empty").hidden = !!r;
  $("#viz-content").hidden = !r;
  if (!m) return;
  const f = frontierInfo(m);
  $("#viz-empty-icon").setAttribute("href", `#${f.icon}`);
  $("#viz-frontier-icon").setAttribute("href", `#${f.icon}`);
  $("#viz-empty-title").textContent = `${m.short} Visualizer`;
  $("#viz-empty-text").textContent = m.description;
  $("#viz-run span").textContent = `Giải bằng ${m.short}`;
  $("#viz-title").textContent = `${m.short} · ${f.name}`;
  $("#viz-frontier-title").textContent = f.title;
  $("#seg-frontier-label").textContent = f.seg;
  $("#tab-visualizer").classList.toggle("is-stack", m.frontier === "stack" || m.frontier === "recursion");
  const rec = m.frontier === "recursion";
  const exLabel = f.exploredLabel || "Explored";
  $("#seg-explored-label").textContent = exLabel;
  $("#viz-explored-title").textContent = exLabel;
  $("#lg-new").textContent = rec ? "Sẽ được gọi đệ quy" : "Đưa vào Frontier";
  $("#lg-front-wrap").hidden = rec;
  $("#lg-exp-wrap").hidden = rec;
  if (!r) return;
  vz.i = 0;
  vz.exploredShown = 24;
  $("#viz-slider").max = String(r.trace.length - 1);
  const recorded = r.trace.filter((e) => e.kind !== "init").length;
  const goalTest = { pop: "kiểm tra Goal khi lấy node ra", visit: "kiểm tra Goal ngay khi gọi đệ quy vào node" }[m.goal_test] || "kiểm tra Goal khi sinh node con";
  const cost = m.frontier === "priority" && S.costRule ? ` · Chi phí: ${S.costRule}` : "";
  const unit = rec ? "lần gọi đệ quy" : "lần lấy node ra";
  const lim = rec ? ` · limit = ${fmt(r.depth_limit)}` : "";
  $("#viz-sub").textContent = r.total_steps === 0
    ? "Initial trùng Goal: thuật toán dừng ngay ở node gốc."
    : `Đã ghi ${fmt(recorded)} trên tổng ${fmt(r.explored_count)} ${unit} · ${goalTest}${lim}${cost}`;
  render();
}

function narrateDLS(ev, r) {
  const limit = r.depth_limit;
  if (ev.kind === "init") {
    return `<b>Step 0 · Khởi tạo.</b> Gọi <span class="op op-pop">DLS(problem, limit = ${fmt(limit)})</span>: tạo node gốc (độ sâu 0) rồi gọi <code>Recursive_DLS(node gốc, limit)</code>. Call stack hiện chỉ có node gốc.`;
  }
  const left = limit - ev.node.depth;
  let s = `<b>Step ${fmt(ev.step)}.</b> <span class="op op-pop">CALL</span> Gọi đệ quy vào node ở độ sâu ${fmt(ev.node.depth)} (limit còn lại = ${fmt(left)}${ev.node.action ? `, sinh ra bằng ${ev.node.action}` : ", node gốc"}). `;
  if (ev.kind === "goal") return s + `<span class="op op-goal">GOAL</span> Node trùng Goal State nên trả về node này. Các lời gọi đệ quy bên trên lần lượt trả kết quả lên trên, truy ngược parent cho ra lời giải.`;
  if (ev.kind === "cutoff") return s + `Chưa phải Goal và <b>limit = 0</b> nên không đi sâu thêm: trả về <span class="op op-cut">CUTOFF</span> rồi quay lui (backtrack) để thử action kế tiếp của node cha.`;
  s += `Chưa phải Goal và limit còn ${fmt(left)} &gt; 0, nên sinh các node con theo thứ tự <b>Up → Down → Left → Right</b> và gọi đệ quy lần lượt từng con (đi hết nhánh đầu tiên rồi mới sang nhánh sau):`;
  s += `<div class="nar-kids">${ev.children.map((c) => `<span>${c.action} <span class="op op-push">sẽ gọi</span></span>`).join("")}</div>`;
  return s + "DLS không có tập Explored nên một trạng thái có thể được duyệt lại ở nhánh khác.";
}

function narrate(ev, r) {
  const m = meta();
  if (m.frontier === "recursion") return narrateDLS(ev, r);
  const f = frontierInfo(m);
  const prio = m.frontier === "priority";
  if (ev.kind === "init") {
    return `<b>Step 0 · Khởi tạo.</b> Đưa node gốc (Initial State${prio ? ", PATH_COST = 0" : ""}) vào Frontier (${f.desc}). Explored rỗng.`;
  }
  const g = prio ? `, g = ${fmt(ev.node.cost)}` : "";
  let s = `<b>Step ${fmt(ev.step)}.</b> <span class="op op-pop">${f.op}</span> lấy node ở ${f.where} (độ sâu ${fmt(ev.node.depth)}${g}${ev.node.action ? `, sinh ra bằng ${ev.node.action}` : ", node gốc"}). `;
  if (ev.kind === "goal") return s + `<span class="op op-goal">GOAL</span> Trạng thái này trùng Goal State, dừng tìm kiếm${prio ? ` với tổng chi phí ${fmt(ev.node.cost)}` : ""}.`;
  s += "Đưa vào Explored rồi mở rộng theo thứ tự <b>Up → Down → Left → Right</b>:";
  const why = { explored: "đã Explored, bỏ qua", in_frontier: prio ? "đã có trong Frontier với g không lớn hơn, bỏ qua" : "đã có trong Frontier, bỏ qua" };
  s += `<div class="nar-kids">${ev.children.map((c) => {
    const gc = prio ? ` (g = ${fmt(c.cost)})` : "";
    if (c.status === "pushed") return `<span>${c.action}${gc} <span class="op op-push">${prio ? "ENQUEUE" : "push"}</span></span>`;
    if (c.status === "replaced") return `<span>${c.action}${gc} <span class="op op-push">REPLACE</span> rẻ hơn node cũ trong Frontier</span>`;
    if (c.status === "goal") return `<span>${c.action} <span class="op op-goal">GOAL</span></span>`;
    return `<span>${c.action}${gc}: ${why[c.status]}</span>`;
  }).join("")}</div>`;
  if (ev.goal_found) return s + "Node con vừa sinh ra trùng Goal State, nên thuật toán dừng ngay (kiểm tra Goal khi sinh node con).";
  const pushed = ev.children.filter((c) => c.status === "pushed");
  if (m.frontier === "stack" && pushed.length > 1) s += `Vì Stack là LIFO, node push sau cùng (<b>${pushed[pushed.length - 1].action}</b>) nằm trên đỉnh và sẽ được pop trước.`;
  if (m.frontier === "queue" && pushed.length) s += "Node mới được thêm vào <b>cuối</b> hàng đợi, phải chờ các node nông hơn được xét trước.";
  if (prio) s += "Frontier luôn được sắp theo PATH_COST, node có g nhỏ nhất sẽ được lấy ra tiếp theo.";
  return s;
}

function render() {
  const r = result();
  const ev = r.trace[vz.i];
  const n = r.trace.length - 1;
  const sl = $("#viz-slider");
  sl.value = String(vz.i);
  sl.style.setProperty("--p", n ? `${(vz.i / n) * 100}%` : "100%");
  $("#viz-counter").textContent = ev.kind === "init" ? `Step 0 · khởi tạo · sự kiện 1/${r.trace.length}` : `Step ${fmt(ev.step)} · sự kiện ${vz.i + 1}/${r.trace.length}`;
  $("#viz-narration").innerHTML = narrate(ev, r);

  const notice = $("#viz-notice");
  const popWord = isRec() ? "lần gọi đệ quy" : "lần lấy node ra";
  if (ev.skipped_before > 0) {
    notice.hidden = false;
    notice.innerHTML = icon("i-alert") + `<span>Để tiết kiệm bộ nhớ, trace chỉ lưu ${S.traceLimit} ${popWord} đầu tiên. <b>${fmt(ev.skipped_before)}</b> lần ở giữa không được hiển thị. Sự kiện này là lần thật tìm thấy Goal. Giới hạn trace không ảnh hưởng tới kết quả.</span>`;
  } else if (r.trace_truncated) {
    notice.hidden = false;
    notice.innerHTML = icon("i-info") + `<span>Lịch sử hiển thị bị giới hạn: ${S.traceLimit} ${popWord} đầu tiên và lần tìm thấy Goal, trên tổng ${fmt(r.explored_count)} lần. Mọi con số tổng đều chính xác.</span>`;
  } else {
    notice.hidden = true;
  }

  const goal = $("#viz-goal");
  if (ev.goal_found) {
    goal.hidden = false;
    goal.innerHTML = icon("i-check") + `<div><b>Tìm thấy Goal State!</b> ${meta().short} dừng ở Step ${fmt(ev.step)}. Truy ngược parent cho ra lời giải <b>${fmt(r.total_steps)} bước</b>, tổng chi phí <b>${fmt(r.total_cost)}</b>.${isRec() ? ` (giới hạn độ sâu ${fmt(r.depth_limit)})` : ""}</div>`;
  } else {
    goal.hidden = true;
  }

  renderNode(ev);
  renderFrontier(ev);
  renderExplored(ev);
  $("#viz-prev").disabled = vz.i === 0;
  $("#viz-restart").disabled = vz.i === 0;
  $("#viz-next").disabled = vz.i === n;
  $("#viz-end").disabled = vz.i === n;
  $("#viz-play").disabled = n === 0;
}

function renderNode(ev) {
  const box = $("#viz-node");
  box.innerHTML = "";
  if (!ev.node) {
    box.append(el("div", { class: "empty-small" }, isRec() ? "Chưa gọi đệ quy. Call stack chỉ có node gốc." : "Chưa lấy node nào. Frontier chỉ có node gốc."), mini(result().initial_state, { size: "xl" }));
    return;
  }
  box.append(mini(ev.node.state, { size: "xl", cls: ev.kind === "goal" ? "st-goal" : "is-current" }));
  const metaRow = el("div", { class: "node-meta" });
  const limitChip = isRec() ? `<span class="meta-chip">Limit còn lại <b>${fmt(result().depth_limit - ev.node.depth)}</b></span>` : "";
  const lastChip = isRec() ? `<span class="meta-chip">Đã gọi <b>${fmt(ev.discovered_count)}</b></span>` : `<span class="meta-chip">Đã phát hiện <b>${fmt(ev.discovered_count)}</b></span>`;
  metaRow.innerHTML = `<span class="meta-chip">Step <b>${fmt(ev.step)}</b></span><span class="meta-chip">Độ sâu <b>${fmt(ev.node.depth)}</b></span>${limitChip}<span class="meta-chip">g <b>${fmt(ev.node.cost)}</b></span><span class="meta-chip">Hành động <b>${ev.node.action || "— (gốc)"}</b></span>${lastChip}`;
  box.append(metaRow);
  if (ev.node.parent) {
    const pr = el("div", { class: "parent-row" });
    pr.append(el("span", {}, "Node cha:"), mini(ev.node.parent, { size: "sm" }));
    box.append(pr);
  }
  if (ev.kind === "goal") {
    box.append(el("div", { class: "sub-title" }, "Là Goal, nên không mở rộng"));
    return;
  }
  if (ev.kind === "cutoff") {
    box.append(el("div", { class: "sub-title" }, "Hết limit: trả về CUTOFF, không sinh node con"));
    return;
  }
  box.append(el("div", { class: "sub-title" }, `Node con (${ev.children.length}) · Up → Down → Left → Right`));
  const list = el("div", { class: "children" });
  const f = frontierInfo(meta());
  const tags = { pushed: f.push, replaced: "REPLACE · g rẻ hơn", in_frontier: "Đã có trong Frontier", explored: "Đã Explored", goal: "GOAL · dừng", next: "Sẽ gọi đệ quy" };
  const cls = { pushed: "st-new", replaced: "st-new", in_frontier: "st-front", explored: "st-exp", goal: "st-goal", next: "st-new" };
  const tagCls = { pushed: "new", replaced: "replaced", in_frontier: "in_frontier", explored: "explored", goal: "goal", next: "next" };
  ev.children.forEach((c, k) => {
    const item = el("div", { class: "child" });
    item.style.animationDelay = `${k * 60}ms`;
    item.append(mini(c.state, { size: "sm", cls: cls[c.status], moved: c.status === "goal" ? null : ev.node.state[c.state.indexOf(0)] }));
    const info = el("div", { class: "child-info" });
    const g = showCost() ? ` <span class="g-tag">g = ${fmt(c.cost)}</span>` : "";
    info.innerHTML = `<span class="child-act">${icon(ACTION_INFO[c.action].icon)}${c.action}${g}</span><span class="st-tag ${tagCls[c.status]}">${tags[c.status]}</span>`;
    item.append(info);
    list.append(item);
  });
  box.append(list);
}

function renderFrontier(ev) {
  const k = kind();
  const f = frontierInfo(meta());
  $("#viz-frontier-count").textContent = fmt(ev.frontier_size);
  $("#seg-frontier").textContent = fmt(ev.frontier_size);
  const box = $("#viz-frontier");
  box.innerHTML = "";
  if (ev.node && !isRec()) {
    const g = el("div", { class: "popped-ghost" }, `Vừa ${f.op}:`);
    g.append(mini(ev.node.state, { size: "sm" }));
    box.append(g);
  }
  if (!ev.frontier_size) {
    box.append(el("div", { class: "empty-small" }, isRec() ? "Call stack rỗng." : ev.goal_found ? "Frontier rỗng. Đã tìm thấy Goal." : "Frontier rỗng."));
    return;
  }
  const newKeys = new Set((ev.children || []).filter((c) => c.status === "pushed" || c.status === "replaced").map((c) => key(c.state)));
  const hidden = ev.frontier_size - ev.frontier_front.length - ev.frontier_back.length;
  const backStart = ev.frontier_size - ev.frontier_back.length;
  const tag = (isNew) => (isNew ? '<span class="q-tag2">mới</span>' : "");
  const sub = (node) => (k === "priority" ? `g=${fmt(node.cost)}` : `d=${node.depth}`);

  if (!stackLike()) {
    const hint = k === "priority"
      ? `<span>${icon("i-left")}g nhỏ nhất · DEQUEUE()</span><span>g lớn nhất${icon("i-right")}</span>`
      : `<span>${icon("i-left")}ĐẦU · popleft()</span><span>append() · CUỐI${icon("i-right")}</span>`;
    box.append(el("div", { class: "fifo-hint" }, hint));
    const q = el("div", { class: "queue" });
    const add = (node, pos) => {
      const isNew = newKeys.has(key(node.state));
      const it = el("div", { class: `q-item ${pos === 1 ? "head" : ""} ${isNew ? "is-new" : ""}` });
      const lbl = pos === 1 ? (k === "priority" ? "#1 · TIẾP" : "#1 · ĐẦU") : `#${fmt(pos)}`;
      it.append(el("span", { class: "q-pos" }, lbl + tag(isNew)), mini(node.state, { size: "sm" }), el("span", { class: `q-pos ${k === "priority" ? "g-pos" : ""}` }, sub(node)));
      q.append(it);
    };
    ev.frontier_front.forEach((node, i) => add(node, i + 1));
    if (hidden > 0) q.append(el("div", { class: "q-gap" }, `… ${fmt(hidden)} node khác …`));
    ev.frontier_back.forEach((node, i) => add(node, backStart + i + 1));
    box.append(q);
  } else {
    box.append(el("div", { class: "stack-hint" }, isRec()
      ? `<span>ĐỈNH ↑ node đang xét</span><span>${fmt(ev.frontier_size)} lời gọi (độ sâu ${fmt(ev.frontier_size - 1)})</span>`
      : `<span>ĐỈNH ↑ pop() · push()</span><span>${fmt(ev.frontier_size)} phần tử</span>`));
    const s = el("div", { class: "stack" });
    const add = (node, pos, bottom) => {
      const isNew = newKeys.has(key(node.state));
      const row = el("div", { class: `st-item ${pos === 1 ? "top" : ""} ${isNew ? "is-new" : ""}` });
      const label = pos === 1 ? (isRec() ? "ĐỈNH · đang xét" : "ĐỈNH · pop tiếp theo") : bottom ? (isRec() ? "ĐÁY · node gốc" : "ĐÁY") : `#${fmt(pos)} từ đỉnh`;
      row.append(mini(node.state, { size: "sm" }), el("span", { class: "st-lbl" }, `<b>${label}${tag(isNew)}</b>${node.action ? `${node.action} · ` : ""}độ sâu ${fmt(node.depth)}`));
      s.append(row);
    };
    ev.frontier_front.forEach((node, i) => add(node, i + 1, ev.frontier_size === i + 1));
    if (hidden > 0) s.append(el("div", { class: "st-gap" }, `… ${fmt(hidden)} node khác …`));
    ev.frontier_back.forEach((node, i) => add(node, backStart + i + 1, i === ev.frontier_back.length - 1));
    box.append(s);
  }
  const sorted = k === "priority" ? " Các node được sắp theo PATH_COST tăng dần, cùng g thì node vào trước đứng trước." : "";
  if (isRec()) {
    box.append(el("p", { class: "preview-note" }, hidden > 0
      ? `Bản xem trước: ${ev.frontier_front.length} lời gọi trên đỉnh và ${ev.frontier_back.length} lời gọi ở đáy trong tổng ${fmt(ev.frontier_size)} lời gọi (số liệu chính xác). Call stack chính là đường đi từ node gốc tới node đang xét.`
      : "Hiển thị toàn bộ call stack. Đây là đường đi từ node gốc tới node đang xét; khi quay lui, đỉnh stack bị bỏ đi."));
    return;
  }
  box.append(el("p", { class: "preview-note" }, hidden > 0
    ? `Bản xem trước: ${ev.frontier_front.length} node ${f.first.toLowerCase()} và ${ev.frontier_back.length} node ${f.last.toLowerCase()} trong tổng số ${fmt(ev.frontier_size)} node (số liệu chính xác).${sorted}`
    : `Hiển thị toàn bộ Frontier. Node #1 là node sẽ được ${f.op} tiếp theo.${sorted}`));
}

function renderExplored(ev) {
  $("#viz-explored-count").textContent = fmt(ev.explored_count);
  $("#seg-explored").textContent = fmt(ev.explored_count);
  const box = $("#viz-explored");
  box.innerHTML = "";
  if (!ev.explored_count) {
    box.append(el("div", { class: "empty-small" }, isRec() ? "Chưa duyệt node nào." : "Chưa có trạng thái nào trong Explored."));
    return;
  }
  const trace = result().trace;
  const earlier = [];
  for (let k = vz.i; k >= 0; k--) {
    const e = trace[k];
    if (e.node && !(e.kind === "goal" && meta()?.frontier === "priority")) earlier.push({ state: e.node.state, idx: e.step });
  }
  let items = earlier;
  if (ev.skipped_before > 0) {
    const recent = ev.explored_recent.map((s, k) => ({ state: s, idx: ev.step - k }));
    const rk = new Set(recent.map((x) => key(x.state)));
    const before = earlier.slice(1).filter((x) => !rk.has(key(x.state)));
    const gap = ev.explored_count - recent.length - before.length;
    items = recent.concat(gap > 0 ? [{ gap }] : [], before);
  }
  box.append(el("p", { class: "preview-note", style: "margin:0 0 10px" }, isRec() ? "Mới nhất ở đầu danh sách. #k là thứ tự gọi đệ quy. DLS không có tập Explored nên một trạng thái có thể xuất hiện nhiều lần." : "Mới nhất ở đầu danh sách. #k là thứ tự được lấy ra."));
  const list = el("div", { class: "explored-list" });
  let count = 0;
  for (const it of items) {
    if (it.gap) {
      list.append(el("div", { class: "ex-gap" }, `… ${fmt(it.gap)} node ${isRec() ? "đã duyệt" : "đã Explored"} nhưng không được lưu trong trace …`));
      continue;
    }
    if (count >= vz.exploredShown) break;
    const c = el("div", { class: "ex-item" });
    c.append(mini(it.state, { size: "sm", cls: count === 0 ? (ev.kind === "goal" ? "st-goal" : "is-current") : "" }), el("span", { class: "q-pos" }, `#${fmt(it.idx)}`));
    list.append(c);
    count++;
  }
  box.append(list);
  const total = items.filter((x) => !x.gap).length;
  if (total > vz.exploredShown) {
    const more = el("button", { class: "btn btn-ghost more-btn", type: "button" }, `Xem thêm (${fmt(total - vz.exploredShown)} trạng thái đã ghi)`);
    more.addEventListener("click", () => {
      vz.exploredShown += 48;
      renderExplored(ev);
    });
    box.append(more);
  }
}

function go(i) {
  const r = result();
  vz.i = Math.max(0, Math.min(r.trace.length - 1, i));
  vz.exploredShown = 24;
  render();
}

function play() {
  const r = result();
  if (!r || r.trace.length < 2) return;
  stop();
  if (vz.i >= r.trace.length - 1) go(0);
  setPlayIcon($("#viz-play"), true);
  vz.timer = setInterval(() => {
    if (vz.i >= r.trace.length - 1) return stop();
    go(vz.i + 1);
    if (vz.i >= r.trace.length - 1) stop();
  }, 1300);
}

function stop() {
  clearInterval(vz.timer);
  vz.timer = null;
  setPlayIcon($("#viz-play"), false);
}

export function initVisualizer() {
  setPlayIcon($("#viz-play"), false);
  $("#viz-play").addEventListener("click", () => (vz.timer ? stop() : play()));
  $("#viz-next").addEventListener("click", () => { stop(); go(vz.i + 1); });
  $("#viz-prev").addEventListener("click", () => { stop(); go(vz.i - 1); });
  $("#viz-restart").addEventListener("click", () => { stop(); go(0); });
  $("#viz-end").addEventListener("click", () => { stop(); go(Infinity); });
  $("#viz-slider").addEventListener("input", (e) => { stop(); go(Number(e.target.value)); });
  $("#viz-run").addEventListener("click", () => runAlgorithm(S.algo, { stay: true, buttons: [$("#viz-run")] }));
  $$("#tab-visualizer .seg-btn").forEach((b) => b.addEventListener("click", () => {
    $$("#tab-visualizer .seg-btn").forEach((x) => x.classList.toggle("is-active", x === b));
    $$("#tab-visualizer .viz-panel").forEach((p) => p.classList.toggle("is-active", p.dataset.panel === b.dataset.panel));
  }));
  on("algo-changed", load);
  on("results-changed", load);
  on("tab-changed", (name) => { if (name !== "visualizer") stop(); });
  load();
}
