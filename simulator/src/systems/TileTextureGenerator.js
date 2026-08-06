import * as THREE from "three";
import { PATTERNS } from "./TilePatterns.js";

export class TileTextureGenerator {
  constructor() {
    this.canvas = document.createElement("canvas");
    this.ctx = this.canvas.getContext("2d");
  }

  /**
   * Generate a Three.js CanvasTexture for a tile pattern.
   * @param {object} config
   * @param {string} config.patternId - key in PATTERNS
   * @param {{w: number, h: number}} config.tileSizeMM - tile dimensions in mm
   * @param {number} config.groutWidthMM - grout width in mm
   * @param {string} config.groutColor - CSS color
   * @param {string} config.tileColor - CSS color
   * @param {{w: number, h: number}} config.surfaceSizeMM - surface dimensions in mm
   * @returns {THREE.CanvasTexture|null}
   */
  generate(config) {
    const pattern = PATTERNS[config.patternId];
    if (!pattern) return null;

    // Scale: 1mm = 0.5px (balance quality vs performance)
    const SCALE = 0.5;
    const tw = config.tileSizeMM.w * SCALE;
    const th = config.tileSizeMM.h * SCALE;
    const gw = config.groutWidthMM * SCALE;

    // Canvas = one repeat unit
    const unit = pattern.getRepeatUnit(tw, th, gw);
    this.canvas.width = Math.max(1, Math.round(unit.width));
    this.canvas.height = Math.max(1, Math.round(unit.height));

    // Draw pattern (pass tileImage if available)
    pattern.draw(
      this.ctx,
      this.canvas.width,
      this.canvas.height,
      tw,
      th,
      gw,
      config.tileColor || "#cccccc",
      config.groutColor || "#808080",
      config.tileImage || null,
    );

    // Clone canvas (so we can reuse this.canvas for next call)
    const cloned = document.createElement("canvas");
    cloned.width = this.canvas.width;
    cloned.height = this.canvas.height;
    cloned.getContext("2d").drawImage(this.canvas, 0, 0);

    // Create texture
    const texture = new THREE.CanvasTexture(cloned);
    texture.wrapS = THREE.RepeatWrapping;
    texture.wrapT = THREE.RepeatWrapping;
    texture.colorSpace = THREE.SRGBColorSpace;

    // Calculate repeat count based on surface size
    const surfaceW = config.surfaceSizeMM.w * SCALE;
    const surfaceH = config.surfaceSizeMM.h * SCALE;
    texture.repeat.set(surfaceW / this.canvas.width, surfaceH / this.canvas.height);

    texture.magFilter = THREE.LinearFilter;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.generateMipmaps = true;
    texture.needsUpdate = true;

    return texture;
  }
}
