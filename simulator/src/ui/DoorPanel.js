export class DoorPanel {
  constructor({ onAddDoor, onRemoveDoor, getDoors }) {
    this.onAddDoor = onAddDoor;
    this.onRemoveDoor = onRemoveDoor;
    this.getDoors = getDoors;

    this.widthInput = document.querySelector("#doorWidth");
    this.heightInput = document.querySelector("#doorHeight");
    this.placeModeBtn = document.querySelector("#doorPlaceModeBtn");
    this.listEl = document.querySelector("#doorList");

    this.placeMode = false;
    this.onPlaceModeChange = null;

    // Place mode toggle
    this.placeModeBtn.addEventListener("click", () => {
      this.placeMode = !this.placeMode;
      this.placeModeBtn.classList.toggle("active", this.placeMode);
      this.placeModeBtn.textContent = this.placeMode ? "문 배치 모드 ON" : "벽을 클릭하여 문 배치";
      if (this.onPlaceModeChange) this.onPlaceModeChange(this.placeMode);
    });
  }

  getDoorSize() {
    return {
      widthMM: Number(this.widthInput.value) || 900,
      heightMM: Number(this.heightInput.value) || 2100,
    };
  }

  renderList() {
    const doors = this.getDoors();
    this.listEl.replaceChildren();

    if (doors.length === 0) {
      this.listEl.innerHTML = '<span class="door-empty">배치된 문 없음</span>';
      return;
    }

    const wallLabels = {
      wallNorth: "북벽",
      wallSouth: "남벽",
      wallEast: "동벽",
      wallWest: "서벽",
    };

    for (const door of doors) {
      const item = document.createElement("div");
      item.className = "door-item";

      const info = document.createElement("span");
      info.className = "door-info";
      info.textContent = `${wallLabels[door.wallId] || door.wallId} ${door.widthMM}x${door.heightMM} @${door.positionMM}mm`;

      const delBtn = document.createElement("button");
      delBtn.className = "door-delete";
      delBtn.textContent = "X";
      delBtn.addEventListener("click", () => {
        this.onRemoveDoor(door.id);
        this.renderList();
      });

      item.append(info, delBtn);
      this.listEl.append(item);
    }
  }
}
