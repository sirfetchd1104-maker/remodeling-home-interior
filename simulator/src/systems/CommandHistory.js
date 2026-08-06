export class CommandHistory {
  constructor({ getSnapshot, applySnapshot, maxHistory = 50 }) {
    this.getSnapshot = getSnapshot;
    this.applySnapshot = applySnapshot;
    this.undoStack = [];
    this.redoStack = [];
    this.maxHistory = maxHistory;
    this._locked = false;
  }

  push() {
    if (this._locked) return;
    const snap = JSON.stringify(this.getSnapshot());
    this.undoStack.push(snap);
    if (this.undoStack.length > this.maxHistory) this.undoStack.shift();
    this.redoStack = [];
  }

  undo() {
    if (this.undoStack.length === 0) return false;
    const current = JSON.stringify(this.getSnapshot());
    this.redoStack.push(current);
    const prev = JSON.parse(this.undoStack.pop());
    this._locked = true;
    this.applySnapshot(prev);
    this._locked = false;
    return true;
  }

  redo() {
    if (this.redoStack.length === 0) return false;
    const current = JSON.stringify(this.getSnapshot());
    this.undoStack.push(current);
    const next = JSON.parse(this.redoStack.pop());
    this._locked = true;
    this.applySnapshot(next);
    this._locked = false;
    return true;
  }

  canUndo() { return this.undoStack.length > 0; }
  canRedo() { return this.redoStack.length > 0; }
  clear() { this.undoStack = []; this.redoStack = []; }
}
