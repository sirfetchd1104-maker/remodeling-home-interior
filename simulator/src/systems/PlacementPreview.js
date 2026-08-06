import * as THREE from "three";
import { buildGeometry } from "./ObjectGeometries.js";

const PREVIEW_MATERIAL = new THREE.MeshBasicMaterial({
  color: 0x4fc3f7,
  transparent: true,
  opacity: 0.35,
  depthWrite: false,
  depthTest: false,
  side: THREE.DoubleSide,
});

export class PlacementPreview {
  constructor(scene) {
    this.scene = scene;
    this._doorMesh = null;
    this._objectGroup = null;
    this._currentPresetId = null;
  }

  // ── Door preview ──

  updateDoorPreview(wallId, positionMM, widthMM, heightMM, roomMM) {
    const w = widthMM / 1000;
    const h = heightMM / 1000;

    // Recreate if size changed
    if (!this._doorMesh || this._doorW !== w || this._doorH !== h) {
      this.hideDoorPreview();
      const geo = new THREE.PlaneGeometry(w, h);
      this._doorMesh = new THREE.Mesh(geo, PREVIEW_MATERIAL.clone());
      this._doorMesh.renderOrder = 999;
      this.scene.add(this._doorMesh);
      this._doorW = w;
      this._doorH = h;
    }

    // Position on wall
    const rw = roomMM.width / 1000;
    const rh = roomMM.height / 1000;
    const rd = roomMM.depth / 1000;
    const cx = positionMM / 1000 + w / 2; // center X along wall
    const cy = h / 2; // bottom-aligned

    const mesh = this._doorMesh;
    mesh.rotation.set(0, 0, 0);

    switch (wallId) {
      case "wallNorth":
        mesh.position.set(cx, cy, 0.005);
        break;
      case "wallSouth":
        mesh.position.set(rw - cx, cy, rd - 0.005);
        mesh.rotation.y = Math.PI;
        break;
      case "wallEast":
        mesh.position.set(rw - 0.005, cy, rd - cx);
        mesh.rotation.y = -Math.PI / 2;
        break;
      case "wallWest":
        mesh.position.set(0.005, cy, cx);
        mesh.rotation.y = Math.PI / 2;
        break;
    }

    mesh.visible = true;
  }

  hideDoorPreview() {
    if (this._doorMesh) {
      this.scene.remove(this._doorMesh);
      this._doorMesh.geometry.dispose();
      this._doorMesh.material.dispose();
      this._doorMesh = null;
    }
  }

  // ── Object preview ──

  updateObjectPreview(preset, positionMM, rotationDeg = 0) {
    // Recreate if preset changed
    if (!this._objectGroup || this._currentPresetId !== preset.id) {
      this.hideObjectPreview();
      const w = preset.w / 1000;
      const d = preset.d / 1000;
      const h = preset.h / 1000;
      this._objectGroup = buildGeometry(preset.id, w, d, h, preset.color);
      // Override all materials to transparent preview
      this._objectGroup.traverse((child) => {
        if (child.isMesh) {
          child.material = PREVIEW_MATERIAL.clone();
          child.castShadow = false;
        }
      });
      this._objectGroup.renderOrder = 999;
      this.scene.add(this._objectGroup);
      this._currentPresetId = preset.id;
    }

    const yM = positionMM.y !== undefined ? positionMM.y / 1000 : 0;
    this._objectGroup.position.set(positionMM.x / 1000, yM, positionMM.z / 1000);
    this._objectGroup.rotation.y = (rotationDeg * Math.PI) / 180;
    this._objectGroup.visible = true;
  }

  hideObjectPreview() {
    if (this._objectGroup) {
      this._objectGroup.traverse((child) => {
        if (child.geometry) child.geometry.dispose();
        if (child.material) child.material.dispose();
      });
      this.scene.remove(this._objectGroup);
      this._objectGroup = null;
      this._currentPresetId = null;
    }
  }

  hideAll() {
    this.hideDoorPreview();
    this.hideObjectPreview();
  }
}
