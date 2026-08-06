export class GroutPanel {
  constructor({ onGroutChange }) {
    this.onGroutChange = onGroutChange;

    this.widthInput = document.querySelector("#groutWidth");
    this.widthValue = document.querySelector("#groutWidthValue");
    this.colorInput = document.querySelector("#groutColor");

    this.widthInput.addEventListener("input", () => {
      this.widthValue.textContent = this.widthInput.value;
      this.emitChange();
    });

    this.colorInput.addEventListener("input", () => this.emitChange());
  }

  emitChange() {
    this.onGroutChange({
      widthMM: Number(this.widthInput.value) || 2,
      color: this.colorInput.value || "#808080",
    });
  }

  setValues(widthMM, color) {
    this.widthInput.value = widthMM;
    this.widthValue.textContent = widthMM;
    this.colorInput.value = color;
  }
}
