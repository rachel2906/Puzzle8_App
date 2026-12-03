import { $$ } from "./utils.js";
import { emit } from "./state.js";

export function showTab(name) {
  $$(".tab-panel").forEach((p) => p.classList.toggle("is-active", p.id === `tab-${name}`));
  $$(".tab-btn").forEach((b) => b.classList.toggle("is-active", b.dataset.tab === name));
  emit("tab-changed", name);
  window.scrollTo({ top: 0, behavior: "smooth" });
}

export function initTabs() {
  document.addEventListener("click", (e) => {
    const t = e.target.closest("[data-tab]");
    if (!t) return;
    e.preventDefault();
    showTab(t.dataset.tab);
  });
}
