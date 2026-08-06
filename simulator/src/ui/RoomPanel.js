export class RoomPanel {
  constructor({ presets, onRoomChange, onPresetSelect }) {
    this.presets = presets;
    this.onRoomChange = onRoomChange;
    this.onPresetSelect = onPresetSelect;

    this.presetSelect = document.querySelector("#roomPreset");
    this.widthInput = document.querySelector("#roomWidth");
    this.heightInput = document.querySelector("#roomHeight");
    this.depthInput = document.querySelector("#roomDepth");

    // Populate presets
    for (const preset of presets) {
      const opt = document.createElement("option");
      opt.value = preset.id;
      opt.textContent = preset.name;
      this.presetSelect.append(opt);
    }

    // Events
    this.presetSelect.addEventListener("change", () => {
      const preset = presets.find((p) => p.id === this.presetSelect.value);
      if (preset && preset.id !== "custom") {
        this.widthInput.value = preset.widthMM;
        this.heightInput.value = preset.heightMM;
        this.depthInput.value = preset.depthMM;
        this.onPresetSelect(preset);
      }
    });

    const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
    const handleChange = () => {
      this.presetSelect.value = "custom";
      const w = clamp(Number(this.widthInput.value) || 2000, 500, 10000);
      const h = clamp(Number(this.heightInput.value) || 2400, 1000, 5000);
      const d = clamp(Number(this.depthInput.value) || 2000, 500, 10000);
      this.widthInput.value = w;
      this.heightInput.value = h;
      this.depthInput.value = d;
      this.onRoomChange({ widthMM: w, heightMM: h, depthMM: d });
    };

    this.widthInput.addEventListener("change", handleChange);
    this.heightInput.addEventListener("change", handleChange);
    this.depthInput.addEventListener("change", handleChange);
  }

  setValues(widthMM, heightMM, depthMM) {
    this.widthInput.value = widthMM;
    this.heightInput.value = heightMM;
    this.depthInput.value = depthMM;
  }
}
