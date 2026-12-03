import { S, algoMeta, frontierInfo, on, paint, setAlgo, usesParam } from "./state.js";
import { $, $$, el, icon } from "./utils.js";

function renderSelects() {
  $$(".algo-select").forEach((sel) => {
    if (!sel.options.length) {
      S.algorithms.forEach((a) => sel.appendChild(el("option", { value: a.id }, a.name)));
      sel.addEventListener("change", () => setAlgo(sel.value));
    }
    sel.value = S.algo;
  });
}

function renderInfo() {
  const meta = algoMeta();
  if (!meta) return;
  $$(".algo-scope").forEach((s) => paint(s, meta.id));
  $("#btn-solve-label").textContent = `Giải bằng ${meta.short}`;
  $("#btn-compare-label").textContent = `So sánh ${S.algorithms.length} thuật toán`;
  $("#depth-field")?.classList.toggle("is-dim", !usesParam(meta, "depth_limit"));
  $$("[data-algo-note]").forEach((n) => { n.hidden = n.dataset.algoNote !== meta.id; });
  const chips = $("#algo-chips");
  chips.innerHTML = "";
  S.algorithms.forEach((a) => {
    const c = el("button", { class: "chip chip-algo", type: "button", title: a.name },
      `<span class="dot"></span>${a.short} · ${frontierInfo(a).chip}`);
    paint(c, a.id);
    c.addEventListener("click", () => setAlgo(a.id));
    chips.appendChild(c);
  });
}

export function initAlgoSelect() {
  renderSelects();
  renderInfo();
  on("algo-changed", () => {
    renderSelects();
    renderInfo();
  });
}
