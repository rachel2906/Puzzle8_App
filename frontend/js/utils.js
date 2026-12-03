export const MOVES = { Up: -3, Down: 3, Left: -1, Right: 1 };

export const ACTION_INFO = {
  Up: { icon: "i-up", label: "Move Up", blank: "lên", tile: "xuống" },
  Down: { icon: "i-down", label: "Move Down", blank: "xuống", tile: "lên" },
  Left: { icon: "i-left", label: "Move Left", blank: "sang trái", tile: "sang phải" },
  Right: { icon: "i-right", label: "Move Right", blank: "sang phải", tile: "sang trái" },
};

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
export const icon = (id, cls = "ic") => `<svg class="${cls}" aria-hidden="true"><use href="#${id}"/></svg>`;
export const fmt = (n) => Number(n).toLocaleString("vi-VN");
export const fmtMs = (n) => Number(n).toLocaleString("vi-VN", { maximumFractionDigits: 2 });
export const same = (a, b) => !!a && !!b && a.length === b.length && a.every((v, i) => v === b[i]);
export const key = (s) => s.join("");

export function el(tag, attrs = {}, html = "") {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") e.className = v;
    else if (v !== null && v !== undefined) e.setAttribute(k, v);
  }
  if (html) e.innerHTML = html;
  return e;
}

export function inversions(state) {
  const t = state.filter((v) => v);
  let n = 0;
  for (let i = 0; i < t.length; i++) for (let j = i + 1; j < t.length; j++) if (t[i] > t[j]) n++;
  return n;
}

export function validActions(state) {
  const i = state.indexOf(0);
  const acts = [];
  if (i >= 3) acts.push("Up");
  if (i < 6) acts.push("Down");
  if (i % 3 > 0) acts.push("Left");
  if (i % 3 < 2) acts.push("Right");
  return acts;
}

export function applyAction(state, action) {
  const i = state.indexOf(0);
  const j = i + MOVES[action];
  const s = state.slice();
  [s[i], s[j]] = [s[j], s[i]];
  return s;
}

export function mini(state, { size = "", cls = "", moved = null } = {}) {
  const m = el("div", { class: `mini ${size} ${cls}`.trim(), role: "img", "aria-label": `Trạng thái ${state.map((v) => v || "_").join(" ")}` });
  m.innerHTML = state.map((v) => (v === 0 ? '<span class="b"></span>' : `<span${moved === v ? ' class="moved"' : ""}>${v}</span>`)).join("");
  return m;
}

export function toast(msg, type = "ok") {
  const t = el("div", { class: `toast ${type === "error" ? "is-error" : ""}` }, icon(type === "error" ? "i-alert" : "i-check") + "<span></span>");
  t.querySelector("span").textContent = msg;
  $("#toast-wrap").appendChild(t);
  setTimeout(() => {
    t.classList.add("out");
    setTimeout(() => t.remove(), 320);
  }, 3200);
}

export function setBusy(btn, on) {
  if (!btn) return;
  btn.classList.toggle("is-loading", on);
  btn.disabled = on;
}

export function setPlayIcon(btn, playing) {
  btn.innerHTML = icon(playing ? "i-pause" : "i-play");
  btn.setAttribute("aria-label", playing ? "Pause" : "Play");
}
