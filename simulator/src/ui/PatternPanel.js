import { PATTERNS } from "../systems/TilePatterns.js";

export class PatternPanel {
  constructor({ onPatternChange }) {
    this.onPatternChange = onPatternChange;
    this.patternGrid = document.querySelector("#patternGrid");
    this.render();
  }

  render() {
    this.patternGrid.replaceChildren();

    for (const [id, pattern] of Object.entries(PATTERNS)) {
      const btn = document.createElement("button");
      btn.className = "pattern-btn";
      btn.title = pattern.name;

      // Mini preview canvas
      const preview = document.createElement("canvas");
      preview.width = 48;
      preview.height = 48;
      const ctx = preview.getContext("2d");
      pattern.draw(ctx, 48, 48, 14, 14, 2, "#d0d0d0", "#666666");

      btn.append(preview);
      btn.addEventListener("click", () => {
        this.patternGrid.querySelectorAll(".pattern-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        this.onPatternChange(id);
      });
      this.patternGrid.append(btn);
    }

    // Activate first
    const first = this.patternGrid.querySelector(".pattern-btn");
    if (first) first.classList.add("active");
  }
}
