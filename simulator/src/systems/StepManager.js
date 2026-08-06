import * as THREE from "three";

let nextId = 1;

export class StepManager {
  constructor(scene) {
    this.scene = scene;
    this.stepGroup = new THREE.Group();
    this.scene.add(this.stepGroup);
    this.steps = [];
    // { id, positionMM: {x,z}, sizeMM: {w,d}, heightMM, mesh,
    //   useCustomTile: false, tileConfig: {tileColor, tileSizeMM, patternId, groutWidthMM, groutColor} }
    this.onChange = null;
  }

  defaultTileConfig() {
    return {
      tileColor: "#f0f0f0",
      tileSizeMM: { w: 300, h: 300 },
      patternId: "grid",
      groutWidthMM: 2,
      groutColor: "#808080",
    };
  }

  addStep({ positionMM, sizeMM, heightMM, useCustomTile, tileConfig }) {
    const id = `step_${nextId++}`;
    const w = sizeMM.w / 1000;
    const d = sizeMM.d / 1000;
    const h = heightMM / 1000;

    const geo = new THREE.BoxGeometry(w, h, d);
    const material = new THREE.MeshStandardMaterial({
      color: 0xcccccc, roughness: 0.8, metalness: 0.0, side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(positionMM.x / 1000, h / 2, positionMM.z / 1000);
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    mesh.userData.stepId = id;

    this.stepGroup.add(mesh);

    const step = {
      id,
      positionMM: { ...positionMM },
      sizeMM: { ...sizeMM },
      heightMM,
      mesh,
      useCustomTile: useCustomTile || false,
      tileConfig: tileConfig ? { ...tileConfig, tileSizeMM: { ...tileConfig.tileSizeMM } } : this.defaultTileConfig(),
    };
    this.steps.push(step);
    if (this.onChange) this.onChange();
    return step;
  }

  removeStep(id) {
    const idx = this.steps.findIndex((s) => s.id === id);
    if (idx === -1) return;
    const step = this.steps[idx];
    step.mesh.geometry.dispose();
    if (step.mesh.material.map) step.mesh.material.map.dispose();
    step.mesh.material.dispose();
    this.stepGroup.remove(step.mesh);
    this.steps.splice(idx, 1);
    if (this.onChange) this.onChange();
  }

  updateStep(id, updates) {
    const step = this.steps.find((s) => s.id === id);
    if (!step) return;

    if (updates.positionMM) step.positionMM = { ...updates.positionMM };
    if (updates.sizeMM) step.sizeMM = { ...updates.sizeMM };
    if (updates.heightMM !== undefined) step.heightMM = updates.heightMM;
    if (updates.useCustomTile !== undefined) step.useCustomTile = updates.useCustomTile;
    if (updates.tileConfig) {
      Object.assign(step.tileConfig, updates.tileConfig);
      if (updates.tileConfig.tileSizeMM) {
        step.tileConfig.tileSizeMM = { ...updates.tileConfig.tileSizeMM };
      }
    }

    // Rebuild geometry
    const w = step.sizeMM.w / 1000;
    const d = step.sizeMM.d / 1000;
    const h = step.heightMM / 1000;

    step.mesh.geometry.dispose();
    step.mesh.geometry = new THREE.BoxGeometry(w, h, d);
    step.mesh.position.set(step.positionMM.x / 1000, h / 2, step.positionMM.z / 1000);

    if (this.onChange) this.onChange();
  }

  /** Apply texture to a specific step */
  applyTexture(stepId, texture) {
    const step = this.steps.find((s) => s.id === stepId);
    if (!step) return;
    if (step.mesh.material.map) step.mesh.material.map.dispose();
    step.mesh.material.dispose();
    step.mesh.material = new THREE.MeshStandardMaterial({
      map: texture, roughness: 0.75, metalness: 0.02, side: THREE.DoubleSide,
    });
  }

  getAllSteps() {
    return this.steps;
  }

  clear() {
    while (this.steps.length > 0) {
      this.removeStep(this.steps[0].id);
    }
  }
}
