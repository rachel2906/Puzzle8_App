import { el } from "./utils.js";

export class Board {
  constructor(root) {
    this.root = root;
    root.innerHTML = "";
    const inner = el("div", { class: "board-inner" });
    inner.appendChild(el("div", { class: "slots", "aria-hidden": "true" }, "<i></i>".repeat(9)));
    this.tiles = {};
    for (let v = 0; v <= 8; v++) {
      const t = el("button", {
        class: v ? "tile" : "tile blank",
        type: "button",
        "data-value": v,
        tabindex: v ? "0" : "-1",
        "aria-label": v ? `Ô số ${v}` : "Ô trống",
      }, v ? String(v) : "trống");
      inner.appendChild(t);
      this.tiles[v] = t;
    }
    root.appendChild(inner);
  }

  set(state, { animate = true, movedTile = null } = {}) {
    if (!animate) this.root.classList.add("no-anim");
    state.forEach((v, idx) => {
      const t = this.tiles[v];
      t.style.setProperty("--r", Math.floor(idx / 3));
      t.style.setProperty("--c", idx % 3);
    });
    if (!animate) {
      void this.root.offsetWidth;
      this.root.classList.remove("no-anim");
    }
    if (movedTile) {
      const t = this.tiles[movedTile];
      t.classList.remove("just-moved");
      void t.offsetWidth;
      t.classList.add("just-moved");
    }
  }

  clearMarks() {
    Object.values(this.tiles).forEach((t) => t.classList.remove("selected", "movable"));
  }
}
