import { runCompare } from "./actions.js";
import { S, frontierInfo, on, paint, setAlgo } from "./state.js";
import { showTab } from "./tabs.js";
import { $, el, fmt, fmtMs, icon, mini, same } from "./utils.js";

const METRICS = [
  { key: "total_steps", label: "Số bước (độ dài lời giải)" },
  { key: "total_cost", label: "Tổng chi phí g" },
  { key: "expanded_nodes", label: "Số node được mở rộng" },
  { key: "discovered_nodes", label: "Số trạng thái được khám phá" },
  { key: "max_frontier_size", label: "Frontier lớn nhất" },
  { key: "execution_time_ms", label: "Thời gian thực thi (ms)", time: true },
];

function pathPreview(path) {
  const wrap = el("div", { class: "path-preview" });
  const idx = path.length <= 6 ? [...path.keys()] : [0, 1, 2, -1, path.length - 2, path.length - 1];
  idx.forEach((k, j) => {
    if (j) wrap.append(el("span", { class: "arr" }, "→"));
    if (k === -1) wrap.append(el("span", { class: "more" }, `… ${fmt(path.length - 5)} trạng thái …`));
    else wrap.append(mini(path[k], { size: "sm", cls: k === path.length - 1 ? "st-goal" : "" }));
  });
  return wrap;
}

function actionSeq(actions) {
  const seq = el("div", { class: "seq" });
  if (!actions.length) seq.append(el("span", { class: "act" }, "Không cần hành động"));
  const show = actions.length <= 14 ? actions.map((_, k) => k) : [...Array(10).keys(), -1, ...[3, 2, 1].map((x) => actions.length - x)];
  show.forEach((k, j) => {
    if (j) seq.append(el("span", { class: "arr" }, "→"));
    seq.append(k === -1 ? el("span", { class: "arr" }, `… ${fmt(actions.length - 13)} …`) : el("span", { class: "act" }, actions[k]));
  });
  return seq;
}

function card(meta, r, minSteps, allEqual) {
  const c = el("div", { class: "card cmp-card" });
  paint(c, meta.id);
  c.innerHTML = `<div class="algo-name"><span class="dot"></span>${meta.short}<span class="tag">${frontierInfo(meta).tag}</span></div>`;
  if (!r) {
    c.append(el("p", { class: "cmp-fail" }, S.failed[meta.id] || `${meta.short} không trả về lời giải.`));
    return c;
  }
  c.append(el("div", { class: "big-steps" }, `${fmt(r.total_steps)}<small>bước</small>`));
  if (allEqual) c.append(el("span", { class: "best-badge" }, icon("i-check") + "Bằng nhau"));
  else if (r.total_steps === minSteps) c.append(el("span", { class: "best-badge" }, icon("i-check") + "Ít bước nhất"));
  c.append(el("div", { class: "sub-title" }, "Chuỗi action"), actionSeq(r.actions));
  c.append(el("div", { class: "sub-title" }, `Đường đi · ${fmt(r.path.length)} trạng thái`), pathPreview(r.path));
  const kv = el("div", { class: "kv" });
  kv.innerHTML = `<div><span>Tổng chi phí g</span><b>${fmt(r.total_cost)}</b></div>
    <div><span>Độ dài đường đi</span><b>${fmt(r.path.length)} trạng thái</b></div>
    <div><span>Node mở rộng</span><b>${fmt(r.expanded_nodes)}</b></div>
    <div><span>Trạng thái khám phá</span><b>${fmt(r.discovered_nodes)}</b></div>
    <div><span>Frontier lớn nhất</span><b>${fmt(r.max_frontier_size)}</b></div>
    <div><span>Thời gian</span><b>${fmtMs(r.execution_time_ms)} ms</b></div>`;
  c.append(kv);
  const acts = el("div", { class: "cmp-actions" });
  const pbBtn = el("button", { class: "btn btn-algo", type: "button" }, icon("i-play") + "<span>Xem lời giải</span>");
  pbBtn.addEventListener("click", () => { setAlgo(meta.id); showTab("solution"); });
  const vzBtn = el("button", { class: "btn btn-ghost", type: "button" }, icon("i-tree") + "<span>Visualizer</span>");
  vzBtn.addEventListener("click", () => { setAlgo(meta.id); showTab("visualizer"); });
  acts.append(pbBtn, vzBtn);
  c.append(acts);
  return c;
}

function chart(entries) {
  const box = $("#cmp-chart");
  box.innerHTML = "";
  for (const m of METRICS) {
    const vals = entries.map(([, r]) => (r ? r[m.key] : null));
    const max = Math.max(0, ...vals.filter((v) => v !== null));
    const scale = (v) => (v === null || max <= 0 ? 0 : Math.max(3, (Math.log10(v + 1) / Math.log10(max + 1)) * 100));
    const grp = el("div", { class: "metric" });
    grp.append(el("div", { class: "metric-label" }, m.label));
    entries.forEach(([meta, r]) => {
      const v = r ? r[m.key] : null;
      const row = el("div", { class: "bar-row" });
      paint(row, meta.id);
      row.innerHTML = `<span class="who">${meta.short}</span><div class="bar-track"><div class="bar"></div></div><span class="val">${v === null ? "—" : m.time ? fmtMs(v) : fmt(v)}</span>`;
      grp.append(row);
      requestAnimationFrame(() => requestAnimationFrame(() => { $(".bar", row).style.width = `${scale(v)}%`; }));
    });
    box.append(grp);
  }
}

function insights(entries) {
  const ins = $("#cmp-insights");
  ins.innerHTML = "";
  const add = (h) => ins.append(el("li", {}, h));
  const ok = entries.filter(([, r]) => r);
  if (ok.length < 2) {
    add("Cần ít nhất hai thuật toán có kết quả để so sánh.");
    return;
  }
  const sorted = ok.slice().sort((a, b) => a[1].total_steps - b[1].total_steps);
  const [bestMeta, best] = sorted[0];
  const [worstMeta, worst] = sorted[sorted.length - 1];
  if (best.total_steps === worst.total_steps) {
    add(`Các thuật toán tìm được lời giải <b>cùng độ dài ${fmt(best.total_steps)} bước</b>${ok.every(([, r]) => same(r.actions, best.actions)) ? " và cùng chuỗi action" : ", nhưng chuỗi action khác nhau"}.`);
  } else {
    const ratio = best.total_steps ? `, dài gấp khoảng ${(worst.total_steps / best.total_steps).toLocaleString("vi-VN", { maximumFractionDigits: 1 })} lần` : "";
    const fewest = ok.filter(([, r]) => r.total_steps === best.total_steps).map(([m]) => m.short).join(", ");
    add(`<b>Ít bước nhất: ${fewest}</b> (${fmt(best.total_steps)} bước). ${worstMeta.short} cần ${fmt(worst.total_steps)} bước${ratio}.`);
  }
  const byCost = ok.slice().sort((a, b) => a[1].total_cost - b[1].total_cost);
  const cheapest = byCost.filter(([, r]) => r.total_cost === byCost[0][1].total_cost).map(([m]) => m.short);
  add(`<b>Chi phí rẻ nhất: ${cheapest.join(", ")}</b> với tổng g = ${fmt(byCost[0][1].total_cost)}${S.costRule ? ` (chi phí ${S.costRule})` : ""}. Tổng chi phí từng thuật toán: ${ok.map(([m, r]) => `${m.short} ${fmt(r.total_cost)}`).join(", ")}.`);
  add(`Số node được mở rộng: ${ok.map(([m, r]) => `${m.short} <b>${fmt(r.expanded_nodes)}</b>`).join(", ")}. Số trạng thái được khám phá: ${ok.map(([m, r]) => `${m.short} ${fmt(r.discovered_nodes)}`).join(", ")}. Thuật toán nào duyệt ít hơn phụ thuộc vào vị trí của Goal, không có quy luật cố định.`);
  add(`Frontier lớn nhất: ${ok.map(([m, r]) => `${m.short} ${fmt(r.max_frontier_size)}`).join(", ")}${ok.some(([m]) => m.frontier === "recursion") ? " (với DLS là độ sâu lớn nhất của call stack)" : ""}.`);
  add(`Thời gian chạy: ${ok.map(([m, r]) => `${m.short} ${fmtMs(r.execution_time_ms)} ms`).join(", ")}. Thời gian tỉ lệ với số node phải duyệt và có thể dao động giữa các lần chạy, nên <b>không mặc định thuật toán nào luôn nhanh hơn</b>.`);
  ok.forEach(([m, r]) => {
    if (m.frontier === "queue") add(`<b>${m.short} dùng hàng đợi FIFO</b> (<code>popleft()</code>): xét hết các node ở độ sâu k rồi mới tới k+1, nên lời giải đầu tiên tìm được luôn có ít bước nhất.`);
    if (m.frontier === "priority") add(`<b>${m.short} dùng hàng đợi ưu tiên theo PATH_COST</b> (<code>DEQUEUE()</code> lấy node có g nhỏ nhất) và kiểm tra Goal khi lấy node ra, nên lời giải tìm được có <b>tổng chi phí nhỏ nhất</b>. Khi tìm được đường rẻ hơn tới một node đang nằm trong Frontier, node đó được thay thế (REPLACE).`);
    if (m.frontier === "recursion") add(`<b>${m.short} là tìm kiếm đệ quy có giới hạn độ sâu (limit = ${fmt(r.depth_limit)})</b>: đi sâu tối đa limit bước theo thứ tự Up → Down → Left → Right, hết limit thì quay lui. Không có tập Explored nên có thể duyệt lặp trạng thái. Lời giải tìm được có độ dài <b>không vượt limit nhưng không đảm bảo ngắn nhất</b>; nếu limit nhỏ hơn độ dài lời giải thì kết quả là cutoff.`);
    if (m.frontier === "stack") add(`<b>${m.short} dùng ngăn xếp LIFO</b> (<code>pop()</code>) và phụ thuộc vào thứ tự action. Node con được push theo thứ tự Up → Down → Left → Right, nên hướng push sau cùng nằm trên đỉnh và được xét trước. Lời giải tìm được không đảm bảo ngắn nhất.`);
  });
}

function render() {
  const entries = S.algorithms.map((m) => [m, S.results[m.id] || null]);
  const ready = S.compareReady && entries.some(([, r]) => r);
  $("#cmp-empty").hidden = !!ready;
  $("#cmp-content").hidden = !ready;
  if (!ready) return;
  const ref = entries.find(([, r]) => r)[1];
  $("#cmp-title").textContent = S.algorithms.map((a) => a.short).join(" vs ");
  const pair = $("#cmp-pair");
  pair.innerHTML = "";
  pair.append(mini(ref.initial_state, { size: "sm" }), el("span", {}, icon("i-right")), mini(ref.goal_state, { size: "sm", cls: "teal" }));
  const legend = $("#cmp-legend");
  legend.innerHTML = "";
  S.algorithms.forEach((a) => {
    const i = el("i");
    paint(i, a.id);
    legend.append(i, document.createTextNode(a.short));
  });
  const steps = entries.filter(([, r]) => r).map(([, r]) => r.total_steps);
  const minSteps = Math.min(...steps);
  const allEqual = steps.length > 1 && steps.every((s) => s === minSteps);
  const cols = $("#cmp-cols");
  cols.innerHTML = "";
  entries.forEach(([meta, r]) => cols.append(card(meta, r, minSteps, allEqual)));
  chart(entries);
  insights(entries);
}

export function initCompare() {
  $("#cmp-run").addEventListener("click", () => runCompare({ buttons: [$("#cmp-run"), $("#btn-compare")] }));
  on("results-changed", render);
  render();
}
