import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { buildGeometry } from "./ObjectGeometries.js";

let nextId = 1;

export class ObjectPlacer {
  constructor(scene) {
    this.scene = scene;
    this.objectGroup = new THREE.Group();
    this.scene.add(this.objectGroup);
    this.objects = []; // { id, type, group, positionMM, rotationDeg, preset }
    this.onChange = null;
    this.glbLoader = new GLTFLoader();
    this.glbCache = {}; // presetId -> cloneable THREE.Group
  }

  addObject(preset, positionMM, rotationDeg = 0) {
    const w = preset.w / 1000;
    const d = preset.d / 1000;
    const h = preset.h / 1000;

    let group;

    if (this.glbCache[preset.id]) {
      group = this.glbCache[preset.id].clone();
      this._fitToSize(group, w, d, h);
    } else {
      group = buildGeometry(preset.id, w, d, h, preset.color);
    }

    // Wall mount objects: Y offset from positionMM.y (default: center of room height)
    const yM = preset.wallMount ? (positionMM.y || 0) / 1000 : 0;
    group.position.set(positionMM.x / 1000, yM, positionMM.z / 1000);
    group.rotation.y = (rotationDeg * Math.PI) / 180;

    const id = `obj_${nextId++}`;
    group.userData.objectId = id;
    group.userData.objectType = preset.id;

    group.traverse((child) => {
      if (child.isMesh) child.castShadow = true;
    });

    // Label sprite
    const label = this._createLabel(preset.name);
    label.position.set(0, h + 0.15, 0);
    if (this._labelsVisible === false) label.visible = false;
    group.add(label);

    this.objectGroup.add(group);

    const obj = { id, type: preset.id, group, positionMM, rotationDeg, preset };
    this.objects.push(obj);
    if (this.onChange) this.onChange();
    return obj;
  }

  // Load GLB and cache for a preset type
  loadGLBForPreset(file, presetId) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      this.glbLoader.load(
        url,
        (gltf) => {
          URL.revokeObjectURL(url);
          this.glbCache[presetId] = gltf.scene;
          resolve(gltf.scene);
        },
        undefined,
        (err) => {
          URL.revokeObjectURL(url);
          reject(err);
        },
      );
    });
  }

  // Load GLB as a brand-new custom object type
  loadCustomGLB(file, name) {
    return new Promise((resolve, reject) => {
      const url = URL.createObjectURL(file);
      this.glbLoader.load(
        url,
        (gltf) => {
          URL.revokeObjectURL(url);
          const box = new THREE.Box3().setFromObject(gltf.scene);
          const size = box.getSize(new THREE.Vector3());
          const preset = {
            id: `custom_${nextId++}`,
            name,
            w: Math.round(size.x * 1000) || 500,
            d: Math.round(size.z * 1000) || 500,
            h: Math.round(size.y * 1000) || 500,
            color: "#cccccc",
            isCustom: true,
          };
          this.glbCache[preset.id] = gltf.scene;
          resolve(preset);
        },
        undefined,
        (err) => {
          URL.revokeObjectURL(url);
          reject(err);
        },
      );
    });
  }

  _fitToSize(group, tw, td, th) {
    const box = new THREE.Box3().setFromObject(group);
    const size = box.getSize(new THREE.Vector3());
    if (size.x === 0 || size.y === 0 || size.z === 0) return;

    const scale = Math.min(tw / size.x, th / size.y, td / size.z);
    group.scale.set(scale, scale, scale);

    // Re-center XZ, bottom at Y=0
    const b = new THREE.Box3().setFromObject(group);
    const c = b.getCenter(new THREE.Vector3());
    group.position.set(-c.x, -b.min.y, -c.z);
  }

  _createLabel(text) {
    const canvas = document.createElement("canvas");
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "rgba(0, 0, 0, 0.6)";
    ctx.roundRect(0, 0, 256, 64, 8);
    ctx.fill();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 28px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(text, 128, 32);

    const texture = new THREE.CanvasTexture(canvas);
    const material = new THREE.SpriteMaterial({ map: texture, depthTest: false });
    const sprite = new THREE.Sprite(material);
    sprite.scale.set(0.5, 0.125, 1);
    return sprite;
  }

  removeObject(id) {
    const idx = this.objects.findIndex((o) => o.id === id);
    if (idx === -1) return;
    const obj = this.objects[idx];
    if (obj._boxHelper) {
      this.scene.remove(obj._boxHelper);
      obj._boxHelper.dispose();
    }
    obj.group.traverse((child) => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (child.material.map) child.material.map.dispose();
        child.material.dispose();
      }
    });
    this.objectGroup.remove(obj.group);
    this.objects.splice(idx, 1);
    if (this.onChange) this.onChange();
  }

  rotateObject(id, deltaDeg) {
    const obj = this.objects.find((o) => o.id === id);
    if (!obj) return;
    obj.rotationDeg = (obj.rotationDeg + deltaDeg) % 360;
    obj.group.rotation.y = (obj.rotationDeg * Math.PI) / 180;
  }

  selectObject(id) {
    this.deselectAll();
    const obj = this.objects.find((o) => o.id === id);
    if (!obj) return;
    obj._selected = true;
    obj.group.traverse((child) => {
      if (child.isMesh && child.material) {
        child._savedEmissive = child.material.emissiveIntensity;
        child.material.emissive = new THREE.Color(0x4488ff);
        child.material.emissiveIntensity = 0.3;
      }
    });
    // Bounding box wireframe
    const box = new THREE.BoxHelper(obj.group, 0x4488ff);
    box.material.depthTest = false;
    box.renderOrder = 999;
    obj._boxHelper = box;
    this.scene.add(box);
  }

  deselectAll() {
    for (const obj of this.objects) {
      if (!obj._selected) continue;
      obj._selected = false;
      obj.group.traverse((child) => {
        if (child.isMesh && child.material && child._savedEmissive !== undefined) {
          child.material.emissiveIntensity = child._savedEmissive;
          child.material.emissive = new THREE.Color(0x000000);
          delete child._savedEmissive;
        }
      });
      if (obj._boxHelper) {
        this.scene.remove(obj._boxHelper);
        obj._boxHelper.dispose();
        obj._boxHelper = null;
      }
    }
  }

  moveObject(id, positionMM) {
    const obj = this.objects.find((o) => o.id === id);
    if (!obj) return;
    obj.positionMM = { ...positionMM };
    const yM = obj.preset.wallMount ? (positionMM.y || 0) / 1000 : 0;
    obj.group.position.set(positionMM.x / 1000, yM, positionMM.z / 1000);
    if (obj._boxHelper) obj._boxHelper.update();
  }

  resizeObject(id, w, d, h) {
    const obj = this.objects.find((o) => o.id === id);
    if (!obj) return;

    obj.preset = { ...obj.preset, w, d, h };
    const pos = obj.group.position.clone();
    const rotY = obj.group.rotation.y;

    // Dispose old
    obj.group.traverse((child) => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (child.material.map) child.material.map.dispose();
        child.material.dispose();
      }
    });
    this.objectGroup.remove(obj.group);

    // Rebuild
    const wM = w / 1000, dM = d / 1000, hM = h / 1000;
    let newGroup;
    if (this.glbCache[obj.preset.id]) {
      newGroup = this.glbCache[obj.preset.id].clone();
      this._fitToSize(newGroup, wM, dM, hM);
    } else {
      newGroup = buildGeometry(obj.preset.id, wM, dM, hM, obj.preset.color);
    }

    newGroup.position.copy(pos);
    newGroup.rotation.y = rotY;
    newGroup.userData.objectId = id;
    newGroup.userData.objectType = obj.preset.id;
    newGroup.traverse((child) => { if (child.isMesh) child.castShadow = true; });

    const label = this._createLabel(obj.preset.name);
    label.position.set(0, hM + 0.15, 0);
    newGroup.add(label);

    this.objectGroup.add(newGroup);
    obj.group = newGroup;
    // Update box helper if selected
    if (obj._boxHelper) {
      this.scene.remove(obj._boxHelper);
      obj._boxHelper.dispose();
      const box = new THREE.BoxHelper(newGroup, 0x4488ff);
      box.material.depthTest = false;
      box.renderOrder = 999;
      obj._boxHelper = box;
      this.scene.add(box);
    }
    if (this.onChange) this.onChange();
  }

  setLabelsVisible(visible) {
    this._labelsVisible = visible;
    for (const obj of this.objects) {
      obj.group.children.forEach((child) => {
        if (child.isSprite) child.visible = visible;
      });
    }
  }

  getLabelsVisible() {
    return this._labelsVisible !== false;
  }

  getSelected() {
    return this.objects.find((o) => o._selected) || null;
  }

  getRaycastTargets() {
    const meshes = [];
    for (const obj of this.objects) {
      obj.group.traverse((child) => {
        if (child.isMesh) meshes.push(child);
      });
    }
    return meshes;
  }

  findObjectByMesh(mesh) {
    for (const obj of this.objects) {
      let found = false;
      obj.group.traverse((child) => {
        if (child === mesh) found = true;
      });
      if (found) return obj;
    }
    return null;
  }

  getAllObjects() {
    return this.objects;
  }

  clear() {
    while (this.objects.length > 0) {
      this.removeObject(this.objects[0].id);
    }
  }
}
