export class SurfaceManager {
  constructor() {
    this.configs = {
      floor: this.defaultConfig(),
      wallNorth: this.defaultConfig(),
      wallSouth: this.defaultConfig(),
      wallEast: this.defaultConfig(),
      wallWest: this.defaultConfig(),
    };

    this.selectedSurface = "floor";
    this.onChange = null; // (surfaceId, config) => void
  }

  defaultConfig() {
    return {
      tileColor: "#f0f0f0",
      tileImage: null, // HTMLImageElement or null
      tileSizeMM: { w: 300, h: 300 },
      patternId: "grid",
      groutWidthMM: 2,
      groutColor: "#808080",
    };
  }

  getConfig(surfaceId) {
    return this.configs[surfaceId] ?? null;
  }

  updateConfig(surfaceId, updates) {
    const config = this.configs[surfaceId];
    if (!config) return;
    Object.assign(config, updates);
    if (this.onChange) this.onChange(surfaceId, config);
  }

  selectSurface(surfaceId) {
    this.selectedSurface = surfaceId;
  }

  getSelectedConfig() {
    return this.configs[this.selectedSurface];
  }
}
