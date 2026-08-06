export class TilePanel {
  constructor({ presets, onTileSelect, onTileSizeChange, onImageUpload }) {
    this.onTileSelect = onTileSelect;
    this.onTileSizeChange = onTileSizeChange;
    this.onImageUpload = onImageUpload;

    this.tileGrid = document.querySelector("#tileGrid");
    this.tileWidthInput = document.querySelector("#tileWidth");
    this.tileHeightInput = document.querySelector("#tileHeight");
    this.uploadInput = document.querySelector("#tileImageUpload");

    // Render preset swatches
    for (const tile of presets) {
      const btn = document.createElement("button");
      btn.className = "tile-swatch";
      btn.style.background = tile.color;
      btn.title = tile.name;
      btn.addEventListener("click", () => {
        this.setActive(btn);
        this.tileWidthInput.value = tile.sizeMM.w;
        this.tileHeightInput.value = tile.sizeMM.h;
        this.onTileSelect(tile);
      });
      this.tileGrid.append(btn);
    }

    // Select first by default
    const first = this.tileGrid.querySelector(".tile-swatch");
    if (first) first.classList.add("active");

    // Image upload
    this.uploadInput.addEventListener("change", (e) => {
      const file = e.target.files[0];
      if (!file) return;
      this.loadImage(file);
      this.uploadInput.value = ""; // reset so same file can be re-uploaded
    });

    // Size change
    const handleSize = () => {
      this.onTileSizeChange({
        w: Number(this.tileWidthInput.value) || 300,
        h: Number(this.tileHeightInput.value) || 300,
      });
    };
    this.tileWidthInput.addEventListener("change", handleSize);
    this.tileHeightInput.addEventListener("change", handleSize);
  }

  loadImage(file) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        // Add as a new swatch with thumbnail
        const btn = document.createElement("button");
        btn.className = "tile-swatch";
        btn.style.backgroundImage = `url(${e.target.result})`;
        btn.style.backgroundSize = "cover";
        btn.style.backgroundPosition = "center";
        btn.title = file.name;

        btn.addEventListener("click", () => {
          this.setActive(btn);
          if (this.onImageUpload) this.onImageUpload(img);
        });

        this.tileGrid.append(btn);
        // Auto-select the uploaded tile
        this.setActive(btn);
        if (this.onImageUpload) this.onImageUpload(img);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(file);
  }

  setActive(activeBtn) {
    this.tileGrid.querySelectorAll(".tile-swatch").forEach((b) => b.classList.remove("active"));
    activeBtn.classList.add("active");
  }
}
