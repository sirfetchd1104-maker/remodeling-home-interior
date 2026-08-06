export class StateSerializer {
  constructor({ state, surfaceManager, doorManager, objectPlacer, stepManager, getCamera, getWallVisibility }) {
    this.state = state;
    this.surfaceManager = surfaceManager;
    this.doorManager = doorManager;
    this.objectPlacer = objectPlacer;
    this.stepManager = stepManager || null;
    this.getCamera = getCamera || null;
    this.getWallVisibility = getWallVisibility || null;
  }

  getSnapshot() {
    const cam = this.getCamera ? this.getCamera() : null;
    return {
      roomMM: { ...this.state.roomMM },
      camera: cam,
      selectedSurface: this.surfaceManager.selectedSurface,
      surfaceConfigs: this._serializeConfigs(),
      wallVisibility: this.getWallVisibility ? this.getWallVisibility() : null,
      doors: this.doorManager.getAllDoors().map((d) => ({ ...d })),
      objects: this.objectPlacer.getAllObjects().map((o) => ({
        presetId: o.preset.id,
        presetName: o.preset.name,
        w: o.preset.w,
        d: o.preset.d,
        h: o.preset.h,
        color: o.preset.color,
        positionMM: { ...o.positionMM },
        rotationDeg: o.rotationDeg,
        isCustom: o.preset.isCustom || false,
      })),
      steps: this.stepManager ? this.stepManager.getAllSteps().map((s) => ({
        positionMM: { ...s.positionMM },
        sizeMM: { ...s.sizeMM },
        heightMM: s.heightMM,
        useCustomTile: s.useCustomTile || false,
        tileConfig: s.useCustomTile ? {
          tileColor: s.tileConfig.tileColor,
          tileSizeMM: { ...s.tileConfig.tileSizeMM },
          patternId: s.tileConfig.patternId,
          groutWidthMM: s.tileConfig.groutWidthMM,
          groutColor: s.tileConfig.groutColor,
        } : null,
      })) : [],
    };
  }

  _serializeConfigs() {
    const out = {};
    for (const [id, cfg] of Object.entries(this.surfaceManager.configs)) {
      out[id] = {
        tileColor: cfg.tileColor,
        tileSizeMM: { ...cfg.tileSizeMM },
        patternId: cfg.patternId,
        groutWidthMM: cfg.groutWidthMM,
        groutColor: cfg.groutColor,
        tileImageSrc: cfg.tileImage?.src || null,
      };
    }
    return out;
  }
}
