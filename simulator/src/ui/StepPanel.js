export class StepPanel {
  constructor({ onAdd, onRemove, onUpdate, getSteps, getRoomMM, getFloorConfig }) {
    this.onAdd = onAdd;
    this.onRemove = onRemove;
    this.onUpdate = onUpdate;
    this.getSteps = getSteps;
    this.getRoomMM = getRoomMM;
    this.getFloorConfig = getFloorConfig;

    this.listEl = document.querySelector("#stepList");
    this.addBtn = document.querySelector("#stepAddBtn");

    this.addBtn.addEventListener("click", () => {
      const room = this.getRoomMM();
      this.onAdd({
        positionMM: { x: room.width / 2, z: room.depth / 2 },
        sizeMM: { w: Math.min(1000, room.width), d: Math.min(1000, room.depth) },
        heightMM: 50,
      });
    });
  }

  renderList() {
    const steps = this.getSteps();
    this.listEl.replaceChildren();

    if (steps.length === 0) {
      this.listEl.innerHTML = '<span class="step-empty">단차 없음</span>';
      return;
    }

    for (const step of steps) {
      const item = document.createElement("div");
      item.className = "step-item";

      // Header row
      const header = document.createElement("div");
      header.className = "step-item-header";

      const info = document.createElement("span");
      info.className = "step-info";
      info.textContent = `${step.sizeMM.w}x${step.sizeMM.d}mm, H${step.heightMM}mm`;

      const delBtn = document.createElement("button");
      delBtn.className = "step-delete";
      delBtn.textContent = "X";
      delBtn.addEventListener("click", () => this.onRemove(step.id));

      header.append(info, delBtn);

      // Position/size controls
      const controls = document.createElement("div");
      controls.className = "step-controls";
      controls.append(
        this._field("X", step.positionMM.x, (v) => this.onUpdate(step.id, { positionMM: { x: v, z: step.positionMM.z } })),
        this._field("Z", step.positionMM.z, (v) => this.onUpdate(step.id, { positionMM: { x: step.positionMM.x, z: v } })),
        this._field("W", step.sizeMM.w, (v) => this.onUpdate(step.id, { sizeMM: { w: v, d: step.sizeMM.d } }), 100, 10000),
        this._field("D", step.sizeMM.d, (v) => this.onUpdate(step.id, { sizeMM: { w: step.sizeMM.w, d: v } }), 100, 10000),
        this._field("H", step.heightMM, (v) => this.onUpdate(step.id, { heightMM: v }), 10, 500),
      );

      // Custom tile toggle
      const tileRow = document.createElement("div");
      tileRow.className = "step-tile-toggle";

      const checkbox = document.createElement("input");
      checkbox.type = "checkbox";
      checkbox.checked = step.useCustomTile;
      checkbox.id = `stepCustom_${step.id}`;

      const label = document.createElement("label");
      label.htmlFor = checkbox.id;
      label.textContent = "독립 타일 설정";

      checkbox.addEventListener("change", () => {
        const fc = this.getFloorConfig();
        this.onUpdate(step.id, {
          useCustomTile: checkbox.checked,
          tileConfig: checkbox.checked ? {
            tileColor: fc.tileColor,
            tileSizeMM: { ...fc.tileSizeMM },
            patternId: fc.patternId,
            groutWidthMM: fc.groutWidthMM,
            groutColor: fc.groutColor,
          } : undefined,
        });
      });

      tileRow.append(checkbox, label);

      item.append(header, controls, tileRow);

      // Custom tile config (only shown when useCustomTile)
      if (step.useCustomTile) {
        const tileControls = document.createElement("div");
        tileControls.className = "step-tile-config";

        // Tile color
        const colorRow = document.createElement("div");
        colorRow.className = "step-tile-row";
        const colorLabel = document.createElement("span");
        colorLabel.textContent = "색상";
        const colorInput = document.createElement("input");
        colorInput.type = "color";
        colorInput.className = "step-color-input";
        colorInput.value = step.tileConfig.tileColor || "#f0f0f0";
        colorInput.addEventListener("change", () => {
          this.onUpdate(step.id, { tileConfig: { tileColor: colorInput.value } });
        });
        colorRow.append(colorLabel, colorInput);

        // Tile size
        const sizeRow = document.createElement("div");
        sizeRow.className = "step-controls";
        sizeRow.append(
          this._field("타일W", step.tileConfig.tileSizeMM.w, (v) => {
            this.onUpdate(step.id, { tileConfig: { tileSizeMM: { w: v, h: step.tileConfig.tileSizeMM.h } } });
          }, 50, 1200),
          this._field("타일H", step.tileConfig.tileSizeMM.h, (v) => {
            this.onUpdate(step.id, { tileConfig: { tileSizeMM: { w: step.tileConfig.tileSizeMM.w, h: v } } });
          }, 50, 1200),
        );

        // Grout
        const groutRow = document.createElement("div");
        groutRow.className = "step-tile-row";
        const groutLabel = document.createElement("span");
        groutLabel.textContent = "줄눈";
        const groutInput = document.createElement("input");
        groutInput.type = "range";
        groutInput.className = "step-range-input";
        groutInput.min = "1";
        groutInput.max = "5";
        groutInput.step = "0.5";
        groutInput.value = step.tileConfig.groutWidthMM;
        const groutVal = document.createElement("span");
        groutVal.className = "step-grout-val";
        groutVal.textContent = `${step.tileConfig.groutWidthMM}mm`;
        groutInput.addEventListener("input", () => {
          groutVal.textContent = `${groutInput.value}mm`;
          this.onUpdate(step.id, { tileConfig: { groutWidthMM: Number(groutInput.value) } });
        });

        const groutColorInput = document.createElement("input");
        groutColorInput.type = "color";
        groutColorInput.className = "step-color-input";
        groutColorInput.value = step.tileConfig.groutColor || "#808080";
        groutColorInput.addEventListener("change", () => {
          this.onUpdate(step.id, { tileConfig: { groutColor: groutColorInput.value } });
        });
        groutRow.append(groutLabel, groutInput, groutVal, groutColorInput);

        tileControls.append(colorRow, sizeRow, groutRow);
        item.append(tileControls);
      }

      this.listEl.append(item);
    }
  }

  _field(label, value, onChange, min = 0, max = 10000) {
    const wrap = document.createElement("label");
    wrap.className = "step-field";
    const span = document.createElement("span");
    span.textContent = label;
    const input = document.createElement("input");
    input.type = "number";
    input.className = "step-input";
    input.value = Math.round(value);
    input.min = min;
    input.max = max;
    input.step = 10;
    input.addEventListener("change", () => {
      onChange(Number(input.value) || 0);
    });
    wrap.append(span, input);
    return wrap;
  }
}
