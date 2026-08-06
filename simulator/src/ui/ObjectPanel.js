export class ObjectPanel {
  constructor({ presets, onObjectSelect, onRemoveObject, onRotateObject, onResizeObject, getObjects, onGLBUpload }) {
    this.onObjectSelect = onObjectSelect;
    this.onRemoveObject = onRemoveObject;
    this.onRotateObject = onRotateObject;
    this.onResizeObject = onResizeObject;
    this.getObjects = getObjects;
    this.onGLBUpload = onGLBUpload;
    this.selectedType = presets[0]?.id || null;

    this.objectGrid = document.querySelector("#objectGrid");
    this.objectList = document.querySelector("#objectList");
    this.placeModeBtn = document.querySelector("#placeModeBtn");
    this.glbUploadInput = document.querySelector("#glbUpload");

    this.placeMode = false;
    this.onPlaceModeChange = null;

    // Render preset buttons
    for (const preset of presets) {
      const btn = document.createElement("button");
      btn.className = "object-btn";
      btn.textContent = preset.name;
      btn.addEventListener("click", () => {
        this.objectGrid.querySelectorAll(".object-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        this.selectedType = preset.id;
        if (this.onObjectSelect) this.onObjectSelect(preset);
      });
      this.objectGrid.append(btn);
    }

    // Activate first
    const first = this.objectGrid.querySelector(".object-btn");
    if (first) first.classList.add("active");

    // Place mode toggle
    this.placeModeBtn.addEventListener("click", () => {
      this.placeMode = !this.placeMode;
      this.placeModeBtn.classList.toggle("active", this.placeMode);
      this.placeModeBtn.textContent = this.placeMode ? "배치 모드 ON" : "배치 모드";
      if (this.onPlaceModeChange) this.onPlaceModeChange(this.placeMode);
    });

    // GLB upload
    this.glbUploadLabel = this.glbUploadInput?.closest(".upload-btn");
    if (this.glbUploadInput) {
      this.glbUploadInput.addEventListener("change", async (e) => {
        const file = e.target.files[0];
        if (file && this.onGLBUpload) {
          this.setGLBLoading(true);
          try {
            await this.onGLBUpload(file);
          } finally {
            this.setGLBLoading(false);
          }
        }
        e.target.value = "";
      });
    }
  }

  setGLBLoading(loading) {
    if (!this.glbUploadLabel) return;
    const span = this.glbUploadLabel.querySelector("span");
    if (loading) {
      this.glbUploadLabel.classList.add("loading");
      span.textContent = "로딩 중...";
    } else {
      this.glbUploadLabel.classList.remove("loading");
      span.textContent = "+ GLB 모델 업로드";
    }
  }

  addCustomPreset(preset) {
    const btn = document.createElement("button");
    btn.className = "object-btn";
    btn.textContent = preset.name;
    btn.addEventListener("click", () => {
      this.objectGrid.querySelectorAll(".object-btn").forEach((b) => b.classList.remove("active"));
      btn.classList.add("active");
      this.selectedType = preset.id;
      if (this.onObjectSelect) this.onObjectSelect(preset);
    });
    this.objectGrid.append(btn);
  }

  renderList() {
    const objects = this.getObjects();
    this.objectList.replaceChildren();

    if (objects.length === 0) {
      this.objectList.innerHTML = '<span class="obj-empty">배치된 오브젝트 없음</span>';
      return;
    }

    for (const obj of objects) {
      const wrapper = document.createElement("div");
      wrapper.className = "obj-wrapper";

      // Top row: name + buttons
      const item = document.createElement("div");
      item.className = "obj-item";

      const info = document.createElement("span");
      info.className = "obj-info";
      info.textContent = obj.preset.name;

      const rotBtn = document.createElement("button");
      rotBtn.className = "obj-rotate";
      rotBtn.textContent = "90°";
      rotBtn.title = "회전";
      rotBtn.addEventListener("click", () => {
        this.onRotateObject(obj.id, 90);
      });

      const delBtn = document.createElement("button");
      delBtn.className = "obj-delete";
      delBtn.textContent = "X";
      delBtn.addEventListener("click", () => {
        this.onRemoveObject(obj.id);
        this.renderList();
      });

      item.append(info, rotBtn, delBtn);

      // Size row
      const sizeRow = document.createElement("div");
      sizeRow.className = "obj-size-row";

      const makeInput = (label, value, key) => {
        const wrap = document.createElement("label");
        wrap.className = "obj-size-field";
        wrap.innerHTML = `<span class="obj-size-label">${label}</span>`;
        const input = document.createElement("input");
        input.type = "number";
        input.className = "obj-size-input";
        input.value = value;
        input.min = 50;
        input.max = 3000;
        input.step = 10;
        input.addEventListener("change", () => {
          const val = Number(input.value) || value;
          input.value = val;
          if (this.onResizeObject) {
            const p = obj.preset;
            const dims = { w: p.w, d: p.d, h: p.h, [key]: val };
            this.onResizeObject(obj.id, dims.w, dims.d, dims.h);
          }
        });
        wrap.append(input);
        return wrap;
      };

      sizeRow.append(
        makeInput("W", obj.preset.w, "w"),
        makeInput("D", obj.preset.d, "d"),
        makeInput("H", obj.preset.h, "h"),
      );

      wrapper.append(item, sizeRow);
      this.objectList.append(wrapper);
    }
  }
}
