let nextId = 1;

export class DoorManager {
  constructor() {
    this.doors = []; // { id, wallId, positionMM, widthMM, heightMM }
    this.onChange = null; // () => void
  }

  addDoor(wallId, positionMM, widthMM, heightMM) {
    const door = {
      id: `door_${nextId++}`,
      wallId,
      positionMM,
      widthMM,
      heightMM,
    };
    this.doors.push(door);
    if (this.onChange) this.onChange();
    return door;
  }

  removeDoor(id) {
    this.doors = this.doors.filter((d) => d.id !== id);
    if (this.onChange) this.onChange();
  }

  getDoorsForWall(wallId) {
    return this.doors.filter((d) => d.wallId === wallId);
  }

  getAllDoors() {
    return this.doors;
  }
}
