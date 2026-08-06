const SURFACE_LABELS = {
  floor: "바닥",
  wallNorth: "북벽",
  wallSouth: "남벽",
  wallEast: "동벽",
  wallWest: "서벽",
};

export class SurfaceSelector {
  constructor({ onSurfaceSelect, onVisibilityToggle }) {
    this.onSurfaceSelect = onSurfaceSelect;
    this.onVisibilityToggle = onVisibilityToggle;
    this.buttons = {};
    this.toggles = {};
    this.colorDots = {};
    this.visibility = {};

    const container = document.querySelector("#surfaceSelector");

    for (const [id, label] of Object.entries(SURFACE_LABELS)) {
      this.visibility[id] = true;

      const row = document.createElement("div");
      row.className = "surface-row";

      // Color indicator dot
      const dot = document.createElement("span");
      dot.className = "surface-color-dot";
      dot.style.background = "#cccccc";
      this.colorDots[id] = dot;

      // Select button
      const btn = document.createElement("button");
      btn.className = "surface-btn";
      btn.textContent = label;
      btn.addEventListener("click", () => this.select(id));
      this.buttons[id] = btn;

      // Visibility toggle
      const toggle = document.createElement("button");
      toggle.className = "visibility-toggle";
      toggle.innerHTML = "&#128065;"; // eye icon
      toggle.title = "표시/숨기기";
      toggle.addEventListener("click", (e) => {
        e.stopPropagation();
        this.toggleVisibility(id);
      });
      this.toggles[id] = toggle;

      row.append(dot, btn, toggle);
      container.append(row);
    }

    this.buttons.floor?.classList.add("active");
  }

  updateColorDot(surfaceId, color) {
    const dot = this.colorDots[surfaceId];
    if (dot) dot.style.background = color || "#cccccc";
  }

  select(surfaceId) {
    for (const [id, btn] of Object.entries(this.buttons)) {
      btn.classList.toggle("active", id === surfaceId);
    }
    if (this.onSurfaceSelect) this.onSurfaceSelect(surfaceId);
  }

  toggleVisibility(surfaceId) {
    this.visibility[surfaceId] = !this.visibility[surfaceId];
    const visible = this.visibility[surfaceId];
    this.toggles[surfaceId].classList.toggle("hidden", !visible);
    if (this.onVisibilityToggle) this.onVisibilityToggle(surfaceId, visible);
  }

  getLabel(surfaceId) {
    return SURFACE_LABELS[surfaceId] || surfaceId;
  }
}
