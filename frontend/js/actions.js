import { API, postJSON } from "./api.js";
import { S, algoMeta, emit, usesParam } from "./state.js";
import { $, setBusy, toast } from "./utils.js";
import { showTab } from "./tabs.js";

export function showAlert(msg) {
  const a = $("#solver-alert");
  a.className = "alert";
  a.innerHTML = '<svg class="ic" aria-hidden="true"><use href="#i-alert"/></svg><span></span>';
  a.querySelector("span").textContent = msg;
  a.hidden = false;
}

export function hideAlert() {
  $("#solver-alert").hidden = true;
}

function report(msg, quiet) {
  if (quiet) toast(msg, "error");
  else showAlert(msg);
}

const limitError = () => `Giới hạn độ sâu phải là số nguyên từ ${S.depthRange.min} đến ${S.depthRange.max}.`;

export async function runAlgorithm(id = S.algo, { stay = false, buttons = [] } = {}) {
  if (S.busy) return;
  if (usesParam(algoMeta(id), "depth_limit") && S.depthLimit === null) {
    report(limitError(), stay);
    return;
  }
  S.busy = true;
  buttons.forEach((b) => setBusy(b, true));
  hideAlert();
  try {
    const d = await postJSON(API.solve, {
      algorithm: id,
      initial_state: S.initial,
      goal_state: S.goal,
      include_trace: true,
      trace_limit: S.traceLimit,
      depth_limit: S.depthLimit,
    });
    if (!d.success) {
      S.failed[id] = d.message;
      report(d.message, stay);
      return;
    }
    delete S.failed[id];
    S.results[id] = d;
    if (S.algorithms.every((a) => S.results[a.id])) S.compareReady = true;
    emit("results-changed", id);
    toast(d.message);
    if (!stay) showTab("solution");
  } catch (err) {
    report(err.message, stay);
  } finally {
    S.busy = false;
    buttons.forEach((b) => setBusy(b, false));
  }
}

export async function runCompare({ buttons = [] } = {}) {
  if (S.busy) return;
  if (S.depthLimit === null) {
    showAlert(limitError());
    return;
  }
  S.busy = true;
  buttons.forEach((b) => setBusy(b, true));
  hideAlert();
  try {
    const d = await postJSON(API.compare, {
      initial_state: S.initial,
      goal_state: S.goal,
      include_trace: true,
      trace_limit: S.traceLimit,
      depth_limit: S.depthLimit,
    });
    if (!d.results) {
      showAlert(d.message || "Không thể so sánh.");
      showTab("solver");
      return;
    }
    S.results = {};
    S.failed = {};
    for (const [id, r] of Object.entries(d.results)) {
      if (r.success) S.results[id] = r;
      else S.failed[id] = r.message;
    }
    S.compareReady = true;
    emit("results-changed");
    showTab("compare");
    toast(`Đã chạy ${Object.keys(d.results).length} thuật toán trên cùng dữ liệu.`);
  } catch (err) {
    showAlert(err.message);
    showTab("solver");
  } finally {
    S.busy = false;
    buttons.forEach((b) => setBusy(b, false));
  }
}

export function algoLabel(id = S.algo) {
  const m = algoMeta(id);
  return m ? m.short : id;
}
