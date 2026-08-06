const STORAGE_KEY = "tile_simulator_state";

export class StorageManager {
  constructor({ getSnapshot, applySnapshot }) {
    this.getSnapshot = getSnapshot;
    this.applySnapshot = applySnapshot;
    this._timer = null;
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(this.getSnapshot()));
      return true;
    } catch (e) {
      console.error("Save failed:", e);
      return false;
    }
  }

  load() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return false;
      this.applySnapshot(JSON.parse(raw));
      return true;
    } catch (e) {
      console.error("Load failed:", e);
      return false;
    }
  }

  has() {
    return localStorage.getItem(STORAGE_KEY) !== null;
  }

  clear() {
    localStorage.removeItem(STORAGE_KEY);
  }

  debouncedSave() {
    clearTimeout(this._timer);
    this._timer = setTimeout(() => this.save(), 1000);
  }
}
