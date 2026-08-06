import * as THREE from "three";
import { SceneManager } from "./core/SceneManager.js";
import { OrbitCamera } from "./core/OrbitCamera.js";
import { RoomBuilder } from "./core/RoomBuilder.js";
import { TileTextureGenerator } from "./systems/TileTextureGenerator.js";
import { SurfaceManager } from "./systems/SurfaceManager.js";
import { DoorManager } from "./systems/DoorManager.js";
import { ObjectPlacer } from "./systems/ObjectPlacer.js";
import { PATTERNS } from "./systems/TilePatterns.js";
import { StateSerializer } from "./systems/StateSerializer.js";
import { CommandHistory } from "./systems/CommandHistory.js";
import { StorageManager } from "./systems/StorageManager.js";
import { ScreenshotManager } from "./systems/ScreenshotManager.js";
import { EstimateCalculator } from "./systems/EstimateCalculator.js";
import { EstimateImageGenerator } from "./systems/EstimateImageGenerator.js";
import { URLShareManager } from "./systems/URLShareManager.js";
import { PlacementPreview } from "./systems/PlacementPreview.js";
import { RoomPanel } from "./ui/RoomPanel.js";
import { TilePanel } from "./ui/TilePanel.js";
import { PatternPanel } from "./ui/PatternPanel.js";
import { GroutPanel } from "./ui/GroutPanel.js";
import { SurfaceSelector } from "./ui/SurfaceSelector.js";
import { DoorPanel } from "./ui/DoorPanel.js";
import { ObjectPanel } from "./ui/ObjectPanel.js";
import { EstimatePanel } from "./ui/EstimatePanel.js";
import { StepManager } from "./systems/StepManager.js";
import { StepPanel } from "./ui/StepPanel.js";
import { PRESET_TILES } from "./data/presetTiles.js";
import { PRESET_ROOMS } from "./data/presetRooms.js";
import { PRESET_OBJECTS } from "./data/presetObjects.js";

// ====================== Core ======================
const canvas = document.querySelector("#scene");
const sceneManager = new SceneManager(canvas);
const orbitCamera = new OrbitCamera(sceneManager.camera, canvas);
const roomBuilder = new RoomBuilder(sceneManager.scene);
const texGen = new TileTextureGenerator();
const surfaceManager = new SurfaceManager();
const doorManager = new DoorManager();
const objectPlacer = new ObjectPlacer(sceneManager.scene);
const placementPreview = new PlacementPreview(sceneManager.scene);
const stepManager = new StepManager(sceneManager.scene);

// ====================== State ======================
const state = {
  roomMM: { width: 2000, height: 2400, depth: 2000 },
  placeMode: false,
  doorPlaceMode: false,
  selectedObjectPreset: PRESET_OBJECTS[0] || null,
  placementRotation: 0,   // degrees, incremented by 'r' key during place mode
  _lastPreviewSX: undefined,
  _lastPreviewSY: undefined,
};

// ====================== Info panel ======================
const infoRoomSize = document.querySelector("#infoRoomSize");
const infoTileSize = document.querySelector("#infoTileSize");
const infoPattern = document.querySelector("#infoPattern");

// ====================== Mode Banner ======================
const modeBanner = document.querySelector("#modeBanner");
function showModeBanner(text) {
  modeBanner.textContent = text + "  (ESC로 해제)";
  modeBanner.hidden = false;
}
function hideModeBanner() { modeBanner.hidden = true; }

// ====================== Measure Tooltip ======================
const measureTooltip = document.querySelector("#measureTooltip");

function showMeasureTooltip(sx, sy, html) {
  measureTooltip.innerHTML = html;
  measureTooltip.hidden = false;
  // Position offset from cursor
  const ox = 16, oy = -10;
  const r = measureTooltip.getBoundingClientRect();
  let left = sx + ox;
  let top = sy + oy;
  // Keep within viewport
  if (left + r.width > window.innerWidth - 8) left = sx - r.width - 8;
  if (top < 8) top = sy + 20;
  measureTooltip.style.left = `${left}px`;
  measureTooltip.style.top = `${top}px`;
}

function hideMeasureTooltip() { measureTooltip.hidden = true; }

// ====================== Helpers ======================
function getSurfaceSizeMM(surfaceId) {
  const { width, height, depth } = state.roomMM;
  switch (surfaceId) {
    case "floor": return { w: width, h: depth };
    case "wallNorth": case "wallSouth": return { w: width, h: height };
    case "wallEast": case "wallWest": return { w: depth, h: height };
    default: return { w: width, h: height };
  }
}

function getPatternName(id) { return PATTERNS[id]?.name || id; }

function wallHitToPositionMM(wallId, point) {
  const { width, depth } = state.roomMM;
  switch (wallId) {
    case "wallNorth": return point.x * 1000;
    case "wallSouth": return (width / 1000 - point.x) * 1000;
    case "wallEast": return (depth / 1000 - point.z) * 1000;
    case "wallWest": return point.z * 1000;
    default: return 0;
  }
}

function getWallDimensions(wallId) {
  const { width, height, depth } = state.roomMM;
  const isNS = wallId === "wallNorth" || wallId === "wallSouth";
  return { widthM: (isNS ? width : depth) / 1000, heightM: height / 1000 };
}

// ====================== Texture ======================
function refreshSurface(surfaceId) {
  const config = surfaceManager.getConfig(surfaceId);
  if (!config) return;
  const texture = texGen.generate({
    patternId: config.patternId,
    tileSizeMM: config.tileSizeMM,
    groutWidthMM: config.groutWidthMM,
    groutColor: config.groutColor,
    tileColor: config.tileColor,
    tileImage: config.tileImage,
    surfaceSizeMM: getSurfaceSizeMM(surfaceId),
  });
  if (texture) {
    const mat = new THREE.MeshStandardMaterial({
      map: texture, roughness: 0.75, metalness: 0.02, side: THREE.DoubleSide,
    });
    roomBuilder.setSurfaceMaterial(surfaceId, mat);
    if (surfaceId === "floor") {
      refreshAllStepTextures();
    }
  }
}

function refreshStepTexture(step) {
  // Use custom config or fall back to floor config
  const floorCfg = surfaceManager.getConfig("floor");
  const cfg = step.useCustomTile ? step.tileConfig : floorCfg;
  const texture = texGen.generate({
    patternId: cfg.patternId,
    tileSizeMM: cfg.tileSizeMM,
    groutWidthMM: cfg.groutWidthMM,
    groutColor: cfg.groutColor,
    tileColor: cfg.tileColor,
    tileImage: cfg.tileImage || null,
    surfaceSizeMM: { w: step.sizeMM.w, h: step.sizeMM.d },
  });
  if (texture) {
    stepManager.applyTexture(step.id, texture);
  }
}

function refreshAllStepTextures() {
  for (const step of stepManager.getAllSteps()) {
    refreshStepTexture(step);
  }
}

function refreshAllTextures() {
  for (const id of Object.keys(surfaceManager.configs)) refreshSurface(id);
}

// ====================== Door rebuild ======================
function rebuildWallWithDoors(wallId) {
  const doors = doorManager.getDoorsForWall(wallId);
  const dims = getWallDimensions(wallId);
  roomBuilder.rebuildWall(wallId, dims.widthM, dims.heightM, doors);
  refreshSurface(wallId);
}

function rebuildAllDoorsOnWalls() {
  for (const id of ["wallNorth", "wallSouth", "wallEast", "wallWest"]) {
    rebuildWallWithDoors(id);
  }
}

// ====================== Info/Rebuild ======================
function updateInfo() {
  const { width, height, depth } = state.roomMM;
  infoRoomSize.textContent = `${width} x ${depth} x ${height} mm`;
  const config = surfaceManager.getSelectedConfig();
  infoTileSize.textContent = `${config.tileSizeMM.w} x ${config.tileSizeMM.h} mm`;
  infoPattern.textContent = getPatternName(config.patternId);
}

function rebuildRoom() {
  const { width, height, depth } = state.roomMM;
  roomBuilder.build(width, height, depth);
  sceneManager.updateLightPosition(width / 1000, height / 1000, depth / 1000);
  orbitCamera.fitToRoom(width / 1000, height / 1000, depth / 1000);
  refreshAllTextures();
  rebuildAllDoorsOnWalls();
  updateInfo();
}

// ====================== Exit All Modes ======================
function exitAllModes() {
  if (state.placeMode) {
    state.placeMode = false;
    placementPreview.hideObjectPreview();
    objectPanel.placeMode = false;
    objectPanel.placeModeBtn.classList.remove("active");
    objectPanel.placeModeBtn.textContent = "배치 모드";
  }
  if (state.doorPlaceMode) {
    state.doorPlaceMode = false;
    placementPreview.hideDoorPreview();
    doorPanel.placeMode = false;
    doorPanel.placeModeBtn.classList.remove("active");
    doorPanel.placeModeBtn.textContent = "벽을 클릭하여 문 배치";
  }
  state.placementRotation = 0;
  canvas.classList.remove("place-mode");
  canvas.classList.remove("mode-active");
  hideModeBanner();
  hideMeasureTooltip();
  hideObjectInspector();
}

// ====================== Undo/Redo Button States ======================
const undoBtn = document.querySelector("#undoBtn");
const redoBtn = document.querySelector("#redoBtn");

function updateUndoRedoButtons() {
  undoBtn.classList.toggle("disabled", !commandHistory.canUndo());
  redoBtn.classList.toggle("disabled", !commandHistory.canRedo());
}

// ====================== Surface Color Dots ======================
function updateSurfaceColors() {
  for (const id of Object.keys(surfaceManager.configs)) {
    const cfg = surfaceManager.configs[id];
    surfaceSelector.updateColorDot(id, cfg.tileColor);
  }
}

// ====================== Active Surface Badge ======================
const activeSurfaceDot  = document.querySelector("#activeSurfaceDot");
const activeSurfaceName = document.querySelector("#activeSurfaceName");
const contextSurfaceDot  = document.querySelector("#contextSurfaceDot");
const contextSurfaceName = document.querySelector("#contextSurfaceName");

function updateActiveSurfaceBadge() {
  const id    = surfaceManager.selectedSurface;
  const label = surfaceSelector?.getLabel(id) || "바닥";
  const cfg   = surfaceManager.getConfig(id);
  const color = cfg?.tileColor || "#cccccc";
  if (activeSurfaceDot)  activeSurfaceDot.style.background  = color;
  if (activeSurfaceName) activeSurfaceName.textContent = label;
  if (contextSurfaceDot)  contextSurfaceDot.style.background  = color;
  if (contextSurfaceName) contextSurfaceName.textContent = label;
}

// ====================== Object Clamping ======================
function getObjectHalfExtents(preset, rotationDeg) {
  if (!preset) return { hx: 0, hz: 0 };
  const rad = ((rotationDeg || 0) * Math.PI) / 180;
  const cos = Math.abs(Math.cos(rad));
  const sin = Math.abs(Math.sin(rad));
  return {
    hx: (preset.w * cos + preset.d * sin) / 2,
    hz: (preset.w * sin + preset.d * cos) / 2,
  };
}

function clampObjectPosition(positionMM, preset, rotationDeg) {
  const { width, height, depth } = state.roomMM;
  const { hx, hz } = getObjectHalfExtents(preset, rotationDeg);

  if (preset.wallMount) {
    // Wall-mount: snap to nearest wall, face inward
    // thickness = half depth (perpendicular to wall), halfW = half width (along wall)
    const thick = preset.d / 2;
    const halfW = preset.w / 2;
    const dWest = positionMM.x;
    const dEast = width - positionMM.x;
    const dNorth = positionMM.z;
    const dSouth = depth - positionMM.z;
    const minDist = Math.min(dWest, dEast, dNorth, dSouth);

    let x = positionMM.x;
    let z = positionMM.z;
    if (minDist === dWest) { x = thick; z = Math.max(halfW, Math.min(depth - halfW, z)); }
    else if (minDist === dEast) { x = width - thick; z = Math.max(halfW, Math.min(depth - halfW, z)); }
    else if (minDist === dNorth) { z = thick; x = Math.max(halfW, Math.min(width - halfW, x)); }
    else { z = depth - thick; x = Math.max(halfW, Math.min(width - halfW, x)); }

    // Y: default to center of wall height
    const y = positionMM.y !== undefined ? positionMM.y : (height - preset.h) / 2;
    return { x, z, y: Math.max(0, Math.min(height - preset.h, y)) };
  }

  return {
    x: Math.max(hx, Math.min(width - hx, positionMM.x)),
    z: Math.max(hz, Math.min(depth - hz, positionMM.z)),
  };
}

// Determine rotation for wall-mount objects based on which wall they snapped to
function getWallMountRotation(clampedPos) {
  const { width, depth } = state.roomMM;
  const dWest = clampedPos.x;
  const dEast = width - clampedPos.x;
  const dNorth = clampedPos.z;
  const dSouth = depth - clampedPos.z;
  const minDist = Math.min(dWest, dEast, dNorth, dSouth);
  // Face inward: 거울 정면(-Z local)이 방 안쪽을 향하도록
  if (minDist === dNorth) return 180;   // 북벽(z=0): 180도 → 정면이 +z(방 안쪽)
  if (minDist === dSouth) return 0;     // 남벽(z=depth): 0도 → 정면이 -z(방 안쪽)
  if (minDist === dWest) return 270;    // 서벽(x=0): 270도 → 정면이 +x(방 안쪽)
  return 90;                             // 동벽(x=width): 90도 → 정면이 -x(방 안쪽)
}

// Convert wall raycast hit to {x, y, z} in room mm
function wallHitToWallMountPos(hit) {
  const wallId = hit.object.userData.surfaceId;
  const p = hit.point;
  const { width, depth } = state.roomMM;
  const thick = 0; // will be clamped later
  switch (wallId) {
    case "wallNorth": return { x: p.x * 1000, z: thick, y: p.y * 1000 };
    case "wallSouth": return { x: p.x * 1000, z: depth, y: p.y * 1000 };
    case "wallEast":  return { x: width, z: p.z * 1000, y: p.y * 1000 };
    case "wallWest":  return { x: 0, z: p.z * 1000, y: p.y * 1000 };
    default: return { x: p.x * 1000, z: p.z * 1000, y: p.y * 1000 };
  }
}

// Clamp wall-mount position: stay on wall, within bounds
function clampWallMountPosition(pos, preset) {
  const { width, height, depth } = state.roomMM;
  const thick = preset.d / 2;
  const halfW = preset.w / 2;

  // Determine which wall
  const dWest = pos.x;
  const dEast = width - pos.x;
  const dNorth = pos.z;
  const dSouth = depth - pos.z;
  const minDist = Math.min(dWest, dEast, dNorth, dSouth);

  let x = pos.x, z = pos.z;
  if (minDist === dWest) { x = thick; z = Math.max(halfW, Math.min(depth - halfW, z)); }
  else if (minDist === dEast) { x = width - thick; z = Math.max(halfW, Math.min(depth - halfW, z)); }
  else if (minDist === dNorth) { z = thick; x = Math.max(halfW, Math.min(width - halfW, x)); }
  else { z = depth - thick; x = Math.max(halfW, Math.min(width - halfW, x)); }

  // Y: clamp within wall height, centered on cursor
  const y = Math.max(0, Math.min(height - preset.h, pos.y - preset.h / 2));
  return { x, z, y };
}

// ====================== State Serialization ======================
const stateSerializer = new StateSerializer({
  state, surfaceManager, doorManager, objectPlacer, stepManager,
  getCamera: () => ({ phi: orbitCamera.phi, theta: orbitCamera.theta, distance: orbitCamera.distance }),
  getWallVisibility: () => {
    const vis = {};
    for (const id of ["floor", "wallNorth", "wallSouth", "wallEast", "wallWest"]) {
      vis[id] = roomBuilder.getWallVisibility(id);
    }
    return vis;
  },
});

function restoreState(snapshot, restoreCamera = true) {
  // Room
  state.roomMM = { ...snapshot.roomMM };

  // Surface configs
  for (const [id, cfg] of Object.entries(snapshot.surfaceConfigs || {})) {
    if (!surfaceManager.configs[id]) continue;
    surfaceManager.configs[id].tileColor = cfg.tileColor;
    surfaceManager.configs[id].tileSizeMM = { ...cfg.tileSizeMM };
    surfaceManager.configs[id].patternId = cfg.patternId;
    surfaceManager.configs[id].groutWidthMM = cfg.groutWidthMM;
    surfaceManager.configs[id].groutColor = cfg.groutColor;
    surfaceManager.configs[id].tileImage = null;
    // Restore tileImage from dataURL if present
    if (cfg.tileImageSrc) {
      const img = new Image();
      const surfId = id;
      img.onload = () => {
        surfaceManager.configs[surfId].tileImage = img;
        refreshSurface(surfId);
      };
      img.src = cfg.tileImageSrc;
    }
  }

  // Doors
  doorManager.doors = [];
  for (const d of (snapshot.doors || [])) {
    doorManager.doors.push({ ...d });
  }

  // Objects
  objectPlacer.clear();
  for (const o of (snapshot.objects || [])) {
    const preset = PRESET_OBJECTS.find((p) => p.id === o.presetId)
      || { id: o.presetId, name: o.presetName, w: o.w, d: o.d, h: o.h, color: o.color };
    objectPlacer.addObject(preset, o.positionMM, o.rotationDeg);
  }

  // Steps
  stepManager.clear();
  for (const s of (snapshot.steps || [])) {
    stepManager.addStep({
      positionMM: s.positionMM,
      sizeMM: s.sizeMM,
      heightMM: s.heightMM,
      useCustomTile: s.useCustomTile || false,
      tileConfig: s.tileConfig || undefined,
    });
  }

  // Selected surface
  if (snapshot.selectedSurface) {
    surfaceManager.selectSurface(snapshot.selectedSurface);
  }

  rebuildRoom();

  // Restore wall visibility
  if (snapshot.wallVisibility) {
    for (const [id, visible] of Object.entries(snapshot.wallVisibility)) {
      roomBuilder.setWallVisibility(id, visible);
      if (surfaceSelector) {
        surfaceSelector.visibility[id] = visible;
        if (surfaceSelector.toggles[id]) {
          surfaceSelector.toggles[id].classList.toggle("hidden", !visible);
        }
      }
    }
  }

  // Restore camera state (only for load/URL, not undo/redo)
  if (restoreCamera && snapshot.camera) {
    orbitCamera.phi = snapshot.camera.phi;
    orbitCamera.theta = snapshot.camera.theta;
    orbitCamera.distance = snapshot.camera.distance;
    orbitCamera.applyPosition();
  }

  // Update UI inputs
  const w = document.querySelector("#roomWidth");
  const d = document.querySelector("#roomDepth");
  const h = document.querySelector("#roomHeight");
  if (w) w.value = state.roomMM.width;
  if (d) d.value = state.roomMM.depth;
  if (h) h.value = state.roomMM.height;

  const cfg = surfaceManager.getSelectedConfig();
  groutPanel.setValues(cfg.groutWidthMM, cfg.groutColor);
  doorPanel.renderList();
  objectPanel.renderList();
  stepPanel.renderList();
  updateSurfaceColors();
}

// ====================== Undo/Redo ======================
const commandHistory = new CommandHistory({
  getSnapshot: () => stateSerializer.getSnapshot(),
  applySnapshot: (snap) => restoreState(snap, false),
});

// Helpers: push before mutation, save after
function beforeChange() { commandHistory.push(); }
function afterChange() {
  storageManager.debouncedSave();
  updateUndoRedoButtons();
  updateSurfaceColors();
  updateActiveSurfaceBadge();
}

// ====================== Storage ======================
const storageManager = new StorageManager({
  getSnapshot: () => stateSerializer.getSnapshot(),
  applySnapshot: (snap) => restoreState(snap),
});

// ====================== Screenshot ======================
const screenshotManager = new ScreenshotManager(
  sceneManager.renderer, sceneManager.scene, sceneManager.camera,
);

// ====================== Estimate ======================
const estimateCalc = new EstimateCalculator({
  surfaceManager, doorManager, getSurfaceSizeMM,
});
const estimatePanel = new EstimatePanel({ calculator: estimateCalc });
const estimateImageGen = new EstimateImageGenerator({ screenshotManager, estimatePanel });

estimatePanel.onImageBtn(() => {
  estimateImageGen.generate();
  toast("견적 이미지 저장 완료");
});

// ====================== URL Share ======================
const urlShareManager = new URLShareManager({
  getSnapshot: () => stateSerializer.getSnapshot(),
  applySnapshot: (snap) => restoreState(snap),
});

// ====================== Callbacks ======================
surfaceManager.onChange = (surfaceId) => {
  refreshSurface(surfaceId);
  updateInfo();
  updateSurfaceColors();
  afterChange();
};

doorManager.onChange = () => {
  rebuildAllDoorsOnWalls();
  doorPanel.renderList();
  afterChange();
};

objectPlacer.onChange = () => {
  objectPanel.renderList();
  afterChange();
};

// ====================== UI: Grout ======================
const groutPanel = new GroutPanel({
  onGroutChange: ({ widthMM, color }) => {
    beforeChange();
    surfaceManager.updateConfig(surfaceManager.selectedSurface, {
      groutWidthMM: widthMM, groutColor: color,
    });
  },
});

// ====================== UI: Room ======================
const roomPanel = new RoomPanel({
  presets: PRESET_ROOMS,
  onRoomChange: (room) => {
    beforeChange();
    state.roomMM = { width: room.widthMM, height: room.heightMM, depth: room.depthMM };
    rebuildRoom();
    afterChange();
  },
  onPresetSelect: (preset) => {
    beforeChange();
    state.roomMM = { width: preset.widthMM, height: preset.heightMM, depth: preset.depthMM };
    rebuildRoom();
    afterChange();
  },
});

// ====================== UI: Surface ======================
const surfaceSelector = new SurfaceSelector({
  onSurfaceSelect: (surfaceId) => {
    surfaceManager.selectSurface(surfaceId);
    roomBuilder.highlightSurface(surfaceId);
    const config = surfaceManager.getConfig(surfaceId);
    groutPanel.setValues(config.groutWidthMM, config.groutColor);
    updateInfo();
    updateActiveSurfaceBadge();
  },
  onVisibilityToggle: (surfaceId, visible) => {
    roomBuilder.setWallVisibility(surfaceId, visible);
  },
});

// ====================== UI: Tile ======================
const tilePanel = new TilePanel({
  presets: PRESET_TILES,
  onTileSelect: (tile) => {
    beforeChange();
    surfaceManager.updateConfig(surfaceManager.selectedSurface, {
      tileColor: tile.color, tileImage: null, tileSizeMM: { ...tile.sizeMM },
    });
  },
  onTileSizeChange: (sizeMM) => {
    beforeChange();
    surfaceManager.updateConfig(surfaceManager.selectedSurface, { tileSizeMM: sizeMM });
  },
  onImageUpload: (img) => {
    beforeChange();
    surfaceManager.updateConfig(surfaceManager.selectedSurface, { tileImage: img });
  },
});

// ====================== UI: Pattern ======================
const patternPanel = new PatternPanel({
  onPatternChange: (patternId) => {
    beforeChange();
    surfaceManager.updateConfig(surfaceManager.selectedSurface, { patternId });
  },
});

// ====================== UI: Step ======================
const stepPanel = new StepPanel({
  onAdd: (stepData) => {
    beforeChange();
    const step = stepManager.addStep(stepData);
    refreshStepTexture(step);
    stepPanel.renderList();
    afterChange();
  },
  onRemove: (id) => {
    beforeChange();
    stepManager.removeStep(id);
    stepPanel.renderList();
    afterChange();
  },
  onUpdate: (id, partial) => {
    beforeChange();
    stepManager.updateStep(id, partial);
    const step = stepManager.getAllSteps().find((s) => s.id === id);
    if (step) refreshStepTexture(step);
    stepPanel.renderList();
    afterChange();
  },
  getSteps: () => stepManager.getAllSteps(),
  getRoomMM: () => state.roomMM,
  getFloorConfig: () => surfaceManager.getConfig("floor"),
});

stepManager.onChange = () => {
  stepPanel.renderList();
};

// ====================== UI: Door ======================
const doorPanel = new DoorPanel({
  onAddDoor: ({ widthMM, heightMM, positionMM }) => {
    beforeChange();
    doorManager.addDoor(surfaceManager.selectedSurface, positionMM, widthMM, heightMM);
  },
  onRemoveDoor: (id) => {
    beforeChange();
    doorManager.removeDoor(id);
  },
  getDoors: () => doorManager.getAllDoors(),
});

doorPanel.onPlaceModeChange = (active) => {
  if (active) hideObjectInspector();
  if (active && state.placeMode) {
    state.placeMode = false;
    placementPreview.hideObjectPreview();
    objectPanel.placeMode = false;
    objectPanel.placeModeBtn.classList.remove("active");
    objectPanel.placeModeBtn.textContent = "배치 모드";
  }
  state.doorPlaceMode = active;
  canvas.classList.toggle("place-mode", active || state.placeMode);
  canvas.classList.toggle("mode-active", active || state.placeMode);
  if (!active) {
    placementPreview.hideDoorPreview();
    hideModeBanner();
  } else {
    showModeBanner("문 배치 모드");
  }
};

// ====================== UI: Object ======================
const objectPanel = new ObjectPanel({
  presets: PRESET_OBJECTS,
  onObjectSelect: (preset) => { state.selectedObjectPreset = preset; },
  onRemoveObject: (id) => {
    beforeChange();
    objectPlacer.removeObject(id);
    objectPanel.renderList();
  },
  onRotateObject: (id, deg) => {
    beforeChange();
    objectPlacer.rotateObject(id, deg);
    afterChange();
  },
  onResizeObject: (id, w, d, h) => {
    beforeChange();
    objectPlacer.resizeObject(id, w, d, h);
    afterChange();
  },
  getObjects: () => objectPlacer.getAllObjects(),
  onGLBUpload: async (file) => {
    try {
      const name = file.name.replace(/\.(glb|gltf)$/i, "");
      const preset = await objectPlacer.loadCustomGLB(file, name);
      objectPanel.addCustomPreset(preset);
      state.selectedObjectPreset = preset;
      toast(`GLB 모델 "${name}" 로드 완료`);
    } catch (e) {
      toast("GLB 로드 실패");
      console.error(e);
    }
  },
});

objectPanel.onPlaceModeChange = (active) => {
  if (active) hideObjectInspector();
  if (active && state.doorPlaceMode) {
    state.doorPlaceMode = false;
    placementPreview.hideDoorPreview();
    doorPanel.placeMode = false;
    doorPanel.placeModeBtn.classList.remove("active");
    doorPanel.placeModeBtn.textContent = "벽을 클릭하여 문 배치";
  }
  state.placeMode = active;
  canvas.classList.toggle("place-mode", active || state.doorPlaceMode);
  canvas.classList.toggle("mode-active", active || state.doorPlaceMode);
  if (!active) {
    placementPreview.hideObjectPreview();
    hideModeBanner();
  } else {
    showModeBanner("오브젝트 배치 모드 · R: 회전");
  }
};

// ====================== Hover Preview ======================
orbitCamera.onHover = (sx, sy) => {
  // Door preview
  if (state.doorPlaceMode) {
    const wallMeshes = ["wallNorth", "wallSouth", "wallEast", "wallWest"]
      .map((id) => roomBuilder.surfaces[id]).filter(Boolean);
    const hits = sceneManager.raycastFromScreen(sx, sy, wallMeshes);
    if (hits.length > 0) {
      const wallId = hits[0].object.userData.surfaceId;
      const { widthMM, heightMM } = doorPanel.getDoorSize();
      const clickPos = wallHitToPositionMM(wallId, hits[0].point);
      const wallW = getWallDimensions(wallId).widthM * 1000;
      let pos = Math.round(clickPos - widthMM / 2);
      pos = Math.max(0, Math.min(pos, wallW - widthMM));
      placementPreview.updateDoorPreview(wallId, pos, widthMM, heightMM, state.roomMM);
      // Measure: distance from wall edges
      const rightDist = Math.round(wallW - pos - widthMM);
      const wallLabel = surfaceSelector.getLabel(wallId);
      showMeasureTooltip(sx, sy,
        `${wallLabel} · <span class="val">${Math.round(pos)}</span>mm ← 문 → <span class="val">${rightDist}</span>mm`
      );
    } else {
      placementPreview.hideDoorPreview();
      hideMeasureTooltip();
    }
    return;
  }

  // Object preview
  if (state.placeMode && state.selectedObjectPreset) {
    const preset = state.selectedObjectPreset;
    state._lastPreviewSX = sx;
    state._lastPreviewSY = sy;

    if (preset.wallMount) {
      // Wall-mount: raycast against visible walls only
      const wallMeshes = ["wallNorth", "wallSouth", "wallEast", "wallWest"]
        .map((id) => roomBuilder.surfaces[id]).filter(Boolean).filter(m => m.visible);
      const hits = sceneManager.raycastFromScreen(sx, sy, wallMeshes);
      if (hits.length > 0) {
        const pos = wallHitToWallMountPos(hits[0]);
        const clamped = clampWallMountPosition(pos, preset);
        const rotDeg = getWallMountRotation(clamped);
        placementPreview.updateObjectPreview(preset, clamped, rotDeg);
        const wallLabel = surfaceSelector.getLabel(hits[0].object.userData.surfaceId);
        showMeasureTooltip(sx, sy,
          `${wallLabel} · 높이 <span class="val">${Math.round(clamped.y)}</span>mm`
        );
      } else {
        placementPreview.hideObjectPreview();
        hideMeasureTooltip();
      }
    } else {
      // Floor objects: raycast against floor
      const floor = roomBuilder.surfaces.floor;
      if (floor) {
        const hits = sceneManager.raycastFromScreen(sx, sy, [floor]);
        if (hits.length > 0) {
          const rawPos = { x: Math.round(hits[0].point.x * 1000), z: Math.round(hits[0].point.z * 1000) };
          const rot = state.placementRotation;
          const clamped = clampObjectPosition(rawPos, preset, rot);
          placementPreview.updateObjectPreview(preset, clamped, rot);
          const { width, depth } = state.roomMM;
          const { hx: phx, hz: phz } = getObjectHalfExtents(preset, rot);
          showMeasureTooltip(sx, sy,
            `서벽 <span class="val">${Math.round(clamped.x - phx)}</span>mm · 동벽 <span class="val">${Math.round(width - clamped.x - phx)}</span>mm<br>`
            + `북벽 <span class="val">${Math.round(clamped.z - phz)}</span>mm · 남벽 <span class="val">${Math.round(depth - clamped.z - phz)}</span>mm`
          );
        } else {
          placementPreview.hideObjectPreview();
          hideMeasureTooltip();
        }
      }
    }
    return;
  }

  // Not in any place mode — hide previews
  placementPreview.hideAll();
  hideMeasureTooltip();
};

// ====================== 3D Click ======================
orbitCamera.onSurfaceClick = (sx, sy) => {
  // Door place mode
  if (state.doorPlaceMode) {
    const wallMeshes = ["wallNorth", "wallSouth", "wallEast", "wallWest"]
      .map((id) => roomBuilder.surfaces[id]).filter(Boolean);
    const hits = sceneManager.raycastFromScreen(sx, sy, wallMeshes);
    if (hits.length > 0) {
      const wallId = hits[0].object.userData.surfaceId;
      const { widthMM, heightMM } = doorPanel.getDoorSize();
      const clickPos = wallHitToPositionMM(wallId, hits[0].point);
      const wallW = getWallDimensions(wallId).widthM * 1000;
      let pos = Math.round(clickPos - widthMM / 2);
      pos = Math.max(0, Math.min(pos, wallW - widthMM));
      beforeChange();
      doorManager.addDoor(wallId, pos, widthMM, heightMM);
      placementPreview.hideDoorPreview();
      doorPanel.renderList();
      toast(`${surfaceSelector.getLabel(wallId)}에 문 배치 완료`);
      return;
    }
  }

  // Object place mode
  if (state.placeMode && state.selectedObjectPreset) {
    const preset = state.selectedObjectPreset;

    if (preset.wallMount) {
      // Wall-mount: raycast against visible walls only
      const wallMeshes = ["wallNorth", "wallSouth", "wallEast", "wallWest"]
        .map((id) => roomBuilder.surfaces[id]).filter(Boolean).filter(m => m.visible);
      const hits = sceneManager.raycastFromScreen(sx, sy, wallMeshes);
      if (hits.length > 0) {
        beforeChange();
        const pos = wallHitToWallMountPos(hits[0]);
        const clamped = clampWallMountPosition(pos, preset);
        const rotDeg = getWallMountRotation(clamped);
        objectPlacer.addObject(preset, clamped, rotDeg);
        placementPreview.hideObjectPreview();
        objectPanel.renderList();
        toast(`${preset.name} 배치 완료`);
        return;
      }
    }

    const floor = roomBuilder.surfaces.floor;
    if (floor && !preset.wallMount) {
      const hits = sceneManager.raycastFromScreen(sx, sy, [floor]);
      if (hits.length > 0) {
        beforeChange();
        const rot = state.placementRotation;
        const clamped = clampObjectPosition({
          x: hits[0].point.x * 1000, z: hits[0].point.z * 1000,
        }, preset, rot);
        objectPlacer.addObject(preset, clamped, rot);
        placementPreview.hideObjectPreview();
        objectPanel.renderList();
        toast(`${preset.name} 배치 완료`);
        return;
      }
    }
  }

  // Close inspector when clicking empty space
  hideObjectInspector();

  // Normal surface selection
  const hits = sceneManager.raycastFromScreen(sx, sy, roomBuilder.getRaycastTargets());
  if (hits.length > 0) {
    const surfaceId = hits[0].object.userData.surfaceId;
    if (surfaceId) surfaceSelector.select(surfaceId);
  }
};

// ====================== Object Drag ======================
let draggedObject = null;
let dragSnapshotPushed = false;

orbitCamera.onDragStart = (sx, sy) => {
  if (state.placeMode || state.doorPlaceMode) return false;
  const meshes = objectPlacer.getRaycastTargets();
  if (meshes.length === 0) return false;
  const hits = sceneManager.raycastFromScreen(sx, sy, meshes);
  if (hits.length > 0) {
    const obj = objectPlacer.findObjectByMesh(hits[0].object);
    if (obj) {
      draggedObject = obj;
      dragSnapshotPushed = false;
      objectPlacer.selectObject(obj.id);
      return true;
    }
  }
  return false;
};

orbitCamera.onDragMove = (sx, sy) => {
  if (!draggedObject) return;
  // Push undo snapshot only on first actual drag movement
  if (!dragSnapshotPushed) {
    beforeChange();
    dragSnapshotPushed = true;
  }
  if (draggedObject.preset.wallMount) {
    // Wall-mount drag: raycast against visible walls only
    const wallMeshes = ["wallNorth", "wallSouth", "wallEast", "wallWest"]
      .map((id) => roomBuilder.surfaces[id]).filter(Boolean).filter(m => m.visible);
    const hits = sceneManager.raycastFromScreen(sx, sy, wallMeshes);
    if (hits.length > 0) {
      const pos = wallHitToWallMountPos(hits[0]);
      const clamped = clampWallMountPosition(pos, draggedObject.preset);
      const newRot = getWallMountRotation(clamped);
      if (newRot !== draggedObject.rotationDeg) {
        objectPlacer.rotateObject(draggedObject.id, newRot - draggedObject.rotationDeg);
      }
      objectPlacer.moveObject(draggedObject.id, clamped);
      const wallLabel = surfaceSelector.getLabel(hits[0].object.userData.surfaceId);
      showMeasureTooltip(sx, sy, `${wallLabel} · 높이 <span class="val">${Math.round(clamped.y)}</span>mm`);
    }
  } else {
    // Floor object drag
    const floor = roomBuilder.surfaces.floor;
    if (!floor) return;
    const hits = sceneManager.raycastFromScreen(sx, sy, [floor]);
    if (hits.length > 0) {
      const clamped = clampObjectPosition({
        x: hits[0].point.x * 1000, z: hits[0].point.z * 1000,
      }, draggedObject.preset, draggedObject.rotationDeg);
      objectPlacer.moveObject(draggedObject.id, clamped);
      const { width, depth } = state.roomMM;
      const { hx, hz } = getObjectHalfExtents(draggedObject.preset, draggedObject.rotationDeg);
      showMeasureTooltip(sx, sy,
        `서벽 <span class="val">${Math.round(clamped.x - hx)}</span>mm · 동벽 <span class="val">${Math.round(width - clamped.x - hx)}</span>mm<br>`
        + `북벽 <span class="val">${Math.round(clamped.z - hz)}</span>mm · 남벽 <span class="val">${Math.round(depth - clamped.z - hz)}</span>mm`
      );
    }
  }
};

orbitCamera.onDragEnd = (wasClick) => {
  hideMeasureTooltip();
  if (draggedObject) {
    if (wasClick) {
      // Click on object → show inspector (keep selected)
      showObjectInspector(draggedObject);
    } else {
      // Dragged → finalize move
      objectPlacer.deselectAll();
    }
    draggedObject = null;
    objectPanel.renderList();
    if (dragSnapshotPushed) afterChange();
    dragSnapshotPushed = false;
  }
};

// ====================== Object Inspector ======================
const inspector = document.querySelector("#objectInspector");
const rightPanelInfo = document.querySelector("#rightPanelInfo");
const inspectorEls = {
  name: document.querySelector("#inspectorName"),
  x: document.querySelector("#inspectorX"),
  z: document.querySelector("#inspectorZ"),
  rot: document.querySelector("#inspectorRot"),
  w: document.querySelector("#inspectorW"),
  d: document.querySelector("#inspectorD"),
  h: document.querySelector("#inspectorH"),
  y: document.querySelector("#inspectorY"),
  yWrap: document.querySelector("#inspectorYWrap"),
  color: document.querySelector("#inspectorColor"),
  colorWrap: document.querySelector("#inspectorColorWrap"),
};
let inspectedObjectId = null;

function showObjectInspector(obj) {
  inspectedObjectId = obj.id;
  inspectorEls.name.textContent = obj.preset.name;
  inspectorEls.x.value = Math.round(obj.positionMM.x);
  inspectorEls.z.value = Math.round(obj.positionMM.z);
  inspectorEls.rot.value = obj.rotationDeg;
  inspectorEls.w.value = obj.preset.w;
  inspectorEls.d.value = obj.preset.d;
  inspectorEls.h.value = obj.preset.h;
  // Show Y field for wall-mount objects
  if (obj.preset.wallMount) {
    inspectorEls.yWrap.hidden = false;
    inspectorEls.y.value = Math.round(obj.positionMM.y || 0);
  } else {
    inspectorEls.yWrap.hidden = true;
  }
  // Color picker
  if (obj.preset.color) {
    inspectorEls.colorWrap.hidden = false;
    inspectorEls.color.value = obj.preset.color;
  } else {
    inspectorEls.colorWrap.hidden = true;
  }
  inspector.hidden = false;
  if (rightPanelInfo) rightPanelInfo.hidden = true;
}

function hideObjectInspector() {
  inspector.hidden = true;
  if (rightPanelInfo) rightPanelInfo.hidden = false;
  if (inspectedObjectId) {
    objectPlacer.deselectAll();
    inspectedObjectId = null;
  }
}

function getInspectedObject() {
  return inspectedObjectId ? objectPlacer.getAllObjects().find((o) => o.id === inspectedObjectId) : null;
}

// Close button
document.querySelector("#inspectorClose").addEventListener("click", hideObjectInspector);

// Delete button
document.querySelector("#inspectorDelete").addEventListener("click", () => {
  if (!inspectedObjectId) return;
  beforeChange();
  objectPlacer.removeObject(inspectedObjectId);
  objectPanel.renderList();
  hideObjectInspector();
  afterChange();
  toast("오브젝트 삭제 완료");
});

// Position inputs
inspectorEls.x.addEventListener("change", () => {
  const obj = getInspectedObject();
  if (!obj) return;
  beforeChange();
  const pos = { x: Number(inspectorEls.x.value) || 0, z: obj.positionMM.z };
  if (obj.preset.wallMount) pos.y = obj.positionMM.y;
  const clamped = clampObjectPosition(pos, obj.preset, obj.rotationDeg);
  objectPlacer.moveObject(obj.id, clamped);
  inspectorEls.x.value = Math.round(clamped.x);
  afterChange();
});

inspectorEls.z.addEventListener("change", () => {
  const obj = getInspectedObject();
  if (!obj) return;
  beforeChange();
  const pos = { x: obj.positionMM.x, z: Number(inspectorEls.z.value) || 0 };
  if (obj.preset.wallMount) pos.y = obj.positionMM.y;
  const clamped = clampObjectPosition(pos, obj.preset, obj.rotationDeg);
  objectPlacer.moveObject(obj.id, clamped);
  inspectorEls.z.value = Math.round(clamped.z);
  afterChange();
});

// Y position (wall-mount objects)
inspectorEls.y.addEventListener("change", () => {
  const obj = getInspectedObject();
  if (!obj || !obj.preset.wallMount) return;
  beforeChange();
  const y = Math.max(0, Math.min(state.roomMM.height - obj.preset.h, Number(inspectorEls.y.value) || 0));
  objectPlacer.moveObject(obj.id, { ...obj.positionMM, y });
  inspectorEls.y.value = Math.round(y);
  afterChange();
});

// Rotation input
function reclampAfterRotation(obj) {
  const clamped = clampObjectPosition(obj.positionMM, obj.preset, obj.rotationDeg);
  objectPlacer.moveObject(obj.id, clamped);
  inspectorEls.x.value = Math.round(clamped.x);
  inspectorEls.z.value = Math.round(clamped.z);
}

inspectorEls.rot.addEventListener("change", () => {
  const obj = getInspectedObject();
  if (!obj) return;
  beforeChange();
  const deg = ((Number(inspectorEls.rot.value) || 0) % 360 + 360) % 360;
  objectPlacer.rotateObject(obj.id, deg - obj.rotationDeg);
  inspectorEls.rot.value = deg;
  reclampAfterRotation(obj);
  afterChange();
});

document.querySelector("#inspectorRot90").addEventListener("click", () => {
  const obj = getInspectedObject();
  if (!obj) return;
  beforeChange();
  objectPlacer.rotateObject(obj.id, 90);
  inspectorEls.rot.value = obj.rotationDeg;
  reclampAfterRotation(obj);
  afterChange();
});

// Size inputs
for (const key of ["w", "d", "h"]) {
  inspectorEls[key].addEventListener("change", () => {
    const obj = getInspectedObject();
    if (!obj) return;
    beforeChange();
    const dims = { w: obj.preset.w, d: obj.preset.d, h: obj.preset.h };
    dims[key] = Number(inspectorEls[key].value) || dims[key];
    objectPlacer.resizeObject(obj.id, dims.w, dims.d, dims.h);
    // Re-clamp after resize
    const clamped = clampObjectPosition(obj.positionMM, obj.preset, obj.rotationDeg);
    objectPlacer.moveObject(obj.id, clamped);
    inspectorEls.x.value = Math.round(clamped.x);
    inspectorEls.z.value = Math.round(clamped.z);
    objectPanel.renderList();
    afterChange();
  });
}

// Color input
inspectorEls.color.addEventListener("input", () => {
  const obj = getInspectedObject();
  if (!obj) return;
  obj.preset.color = inspectorEls.color.value;
  objectPlacer.resizeObject(obj.id, obj.preset.w, obj.preset.d, obj.preset.h);
  afterChange();
});

// ====================== Toast ======================
const toastEl = document.querySelector("#toast");
function toast(message) {
  toastEl.textContent = message;
  toastEl.classList.add("visible");
  clearTimeout(toast._t);
  toast._t = setTimeout(() => toastEl.classList.remove("visible"), 1500);
}

// ====================== Apply Tile to All Surfaces ======================
document.querySelector("#applyToAllBtn").addEventListener("click", () => {
  beforeChange();
  const src = surfaceManager.getSelectedConfig();
  for (const id of Object.keys(surfaceManager.configs)) {
    if (id === surfaceManager.selectedSurface) continue;
    const cfg = surfaceManager.configs[id];
    cfg.tileColor    = src.tileColor;
    cfg.tileSizeMM   = { ...src.tileSizeMM };
    cfg.patternId    = src.patternId;
    cfg.groutWidthMM = src.groutWidthMM;
    cfg.groutColor   = src.groutColor;
    cfg.tileImage    = src.tileImage;
    refreshSurface(id);
  }
  afterChange();
  toast("모든 면에 타일 적용 완료");
});

// ====================== Toolbar ======================
undoBtn.addEventListener("click", () => {
  if (commandHistory.undo()) { toast("실행 취소"); updateUndoRedoButtons(); }
});
redoBtn.addEventListener("click", () => {
  if (commandHistory.redo()) { toast("다시 실행"); updateUndoRedoButtons(); }
});
document.querySelector("#saveBtn").addEventListener("click", () => {
  storageManager.save();
  toast("저장 완료");
});
document.querySelector("#resetBtn").addEventListener("click", () => {
  if (!confirm("모든 설정을 초기화하시겠습니까?")) return;
  storageManager.clear();
  commandHistory.clear();
  state.roomMM = { width: 2000, height: 2400, depth: 2000 };
  for (const id of Object.keys(surfaceManager.configs)) {
    Object.assign(surfaceManager.configs[id], surfaceManager.defaultConfig());
  }
  doorManager.doors = [];
  objectPlacer.clear();
  stepManager.clear();
  rebuildRoom();
  document.querySelector("#roomWidth").value = 2000;
  document.querySelector("#roomDepth").value = 2000;
  document.querySelector("#roomHeight").value = 2400;
  groutPanel.setValues(2, "#808080");
  updateUndoRedoButtons();
  updateSurfaceColors();
  toast("초기화 완료");
});
document.querySelector("#screenshotBtn").addEventListener("click", () => {
  sceneManager.render();
  screenshotManager.download();
  toast("스크린샷 저장 완료");
});
document.querySelector("#estimateBtn").addEventListener("click", () => {
  estimatePanel.show();
});
document.querySelector("#shareBtn").addEventListener("click", async () => {
  await urlShareManager.copyToClipboard();
  toast("공유 링크가 클립보드에 복사되었습니다");
});
document.querySelector("#viewTop").addEventListener("click", () => orbitCamera.setView("top"));
document.querySelector("#viewFront").addEventListener("click", () => orbitCamera.setView("front"));
document.querySelector("#viewCorner").addEventListener("click", () => orbitCamera.setView("corner"));
const toggleLabelsBtn = document.querySelector("#toggleLabelsBtn");
toggleLabelsBtn.addEventListener("click", () => {
  const visible = !objectPlacer.getLabelsVisible();
  objectPlacer.setLabelsVisible(visible);
  toggleLabelsBtn.classList.toggle("active", visible);
  toast(visible ? "오브젝트 이름 표시" : "오브젝트 이름 숨김");
});

// ====================== Keyboard ======================
window.addEventListener("keydown", (e) => {
  // ESC: exit all modes
  if (e.key === "Escape") {
    exitAllModes();
    return;
  }
  // Ctrl+Z: undo, Ctrl+Shift+Z: redo
  if ((e.ctrlKey || e.metaKey) && e.key === "z") {
    e.preventDefault();
    if (e.shiftKey) {
      if (commandHistory.redo()) toast("다시 실행");
    } else {
      if (commandHistory.undo()) toast("실행 취소");
    }
    updateUndoRedoButtons();
  }
  // Ctrl+Y: redo
  if ((e.ctrlKey || e.metaKey) && e.key === "y") {
    e.preventDefault();
    if (commandHistory.redo()) toast("다시 실행");
    updateUndoRedoButtons();
  }
  // R: rotate floor object during place mode
  if ((e.key === "r" || e.key === "R") && !e.ctrlKey && !e.metaKey) {
    if (state.placeMode && state.selectedObjectPreset && !state.selectedObjectPreset.wallMount) {
      state.placementRotation = (state.placementRotation + 90) % 360;
      // Immediately update preview at last known cursor position
      if (state._lastPreviewSX !== undefined) {
        const floor = roomBuilder.surfaces.floor;
        if (floor) {
          const hits = sceneManager.raycastFromScreen(state._lastPreviewSX, state._lastPreviewSY, [floor]);
          if (hits.length > 0) {
            const rawPos = { x: Math.round(hits[0].point.x * 1000), z: Math.round(hits[0].point.z * 1000) };
            const rot = state.placementRotation;
            const clamped = clampObjectPosition(rawPos, state.selectedObjectPreset, rot);
            placementPreview.updateObjectPreview(state.selectedObjectPreset, clamped, rot);
          }
        }
      }
      toast(`회전: ${state.placementRotation}°`);
    }
  }
});

// ====================== Tab System ======================
document.querySelectorAll(".panel-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    document.querySelectorAll(".panel-tab").forEach((t) => t.classList.remove("active"));
    document.querySelectorAll(".tab-content").forEach((c) => c.classList.remove("active"));
    tab.classList.add("active");
    document.querySelector(`.tab-content[data-tab="${tab.dataset.tab}"]`).classList.add("active");
  });
});

// ====================== Panel Collapse ======================
const leftPanel = document.querySelector("#leftPanel");
const panelCollapseBtn = document.querySelector("#panelCollapseBtn");
const panelOpenBtn = document.querySelector("#panelOpenBtn");
panelCollapseBtn.addEventListener("click", () => {
  leftPanel.classList.add("collapsed");
  panelOpenBtn.hidden = false;
});
panelOpenBtn.addEventListener("click", () => {
  leftPanel.classList.remove("collapsed");
  panelOpenBtn.hidden = true;
});

// ====================== Accordion ======================
document.querySelectorAll(".accordion-toggle").forEach((toggle) => {
  toggle.addEventListener("click", () => {
    toggle.parentElement.classList.toggle("open");
  });
});

// ====================== Startup ======================
// Priority: URL state > localStorage > defaults
const loadedFromURL = urlShareManager.loadFromURL();
if (!loadedFromURL && !storageManager.load()) {
  rebuildRoom();
}
updateUndoRedoButtons();
updateSurfaceColors();
updateActiveSurfaceBadge();

// ====================== Save on exit ======================
window.addEventListener("beforeunload", () => storageManager.save());

// ====================== Animation ======================
function animate() {
  sceneManager.render();
  requestAnimationFrame(animate);
}
requestAnimationFrame(animate);
