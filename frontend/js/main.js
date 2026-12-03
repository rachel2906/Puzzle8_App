import { API, getJSON } from "./api.js";
import { initAlgoSelect } from "./algo-select.js";
import { initCompare } from "./compare.js";
import { initPlayback } from "./playback.js";
import { initPuzzle } from "./puzzle.js";
import { S } from "./state.js";
import { initTabs } from "./tabs.js";
import { $ } from "./utils.js";
import { initVisualizer } from "./visualizer.js";

async function checkHealth() {
  const pill = $("#status-pill");
  try {
    const d = await getJSON(API.health, 5000);
    if (!d.success) throw new Error();
    pill.className = "status-pill is-online";
    pill.querySelector(".label").textContent = "Backend online";
  } catch {
    pill.className = "status-pill is-offline";
    pill.querySelector(".label").textContent = "Backend offline";
  }
}

async function boot() {
  initTabs();
  try {
    const cfg = await getJSON(API.config, 8000);
    S.algorithms = cfg.algorithms;
    S.algo = cfg.algorithms[0].id;
    S.defaults = { initial: cfg.default_initial, goal: cfg.default_goal };
    S.traceLimit = cfg.trace_limit;
    S.costRule = cfg.cost_rule || "";
    if (cfg.depth_limit) {
      S.depthRange = { min: cfg.depth_limit.min, max: cfg.depth_limit.max };
      S.depthLimit = cfg.depth_limit.default;
    }
  } catch (err) {
    $("#status-pill").className = "status-pill is-offline";
    $("#status-pill .label").textContent = "Backend offline";
    const a = $("#solver-alert");
    a.className = "alert";
    a.textContent = "Không tải được cấu hình từ Flask backend. Hãy chạy server (python backend/app.py) rồi tải lại trang.";
    a.hidden = false;
    return;
  }
  S.initial = S.defaults.initial.slice();
  S.goal = S.defaults.goal.slice();
  initAlgoSelect();
  initPuzzle();
  initPlayback();
  initVisualizer();
  initCompare();
  checkHealth();
  window.addEventListener("online", checkHealth);
  window.addEventListener("offline", checkHealth);
}

boot();

const local = ["localhost", "127.0.0.1"].includes(location.hostname);
if ("serviceWorker" in navigator && (location.protocol === "https:" || local)) {
  window.addEventListener("load", () => navigator.serviceWorker.register("/service-worker.js").catch(() => {}));
}
