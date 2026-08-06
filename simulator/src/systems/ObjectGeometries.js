import * as THREE from "three";

// --- Material helpers ---
function mat(color, roughness = 0.5, metalness = 0.05) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness });
}

function addBox(group, dims, material, pos) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...dims), material);
  mesh.position.set(...pos);
  mesh.castShadow = true;
  group.add(mesh);
  return mesh;
}

function addCyl(group, args, material, pos) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(...args), material);
  mesh.position.set(...pos);
  mesh.castShadow = true;
  group.add(mesh);
  return mesh;
}

// --- Public API ---
export function buildGeometry(presetId, w, d, h, color) {
  const fn = BUILDERS[presetId];
  return fn ? fn(w, d, h, color) : fallback(w, d, h, color);
}

// --- Fallback: plain box ---
function fallback(w, d, h, color) {
  const g = new THREE.Group();
  addBox(g, [w, h, d], mat(color, 0.6), [0, h / 2, 0]);
  return g;
}

// --- 양변기 ---
function toilet(w, d, h) {
  const g = new THREE.Group();
  const p = mat("#ffffff", 0.15, 0.1);
  const ch = mat("#b0b0b0", 0.1, 0.8);

  // Bowl (elongated cylinder)
  const bowl = addCyl(g, [w * 0.44, w * 0.36, h * 0.55, 20], p, [0, h * 0.275, -d * 0.1]);
  bowl.scale.z = 1.5;

  // Seat rim
  const seat = addCyl(g, [w * 0.47, w * 0.47, h * 0.04, 20], p, [0, h * 0.57, -d * 0.1]);
  seat.scale.z = 1.5;

  // Lid
  const lid = addCyl(g, [w * 0.44, w * 0.44, h * 0.03, 20], p, [0, h * 0.6, -d * 0.1]);
  lid.scale.z = 1.5;

  // Tank
  addBox(g, [w * 0.8, h * 0.6, d * 0.2], p, [0, h * 0.3, d * 0.37]);

  // Tank lid
  addBox(g, [w * 0.84, h * 0.04, d * 0.22], p, [0, h * 0.62, d * 0.37]);

  // Flush button
  addCyl(g, [w * 0.035, w * 0.035, h * 0.04, 8], ch, [0, h * 0.66, d * 0.37]);

  return g;
}

// --- 세면대 ---
function sink(w, d, h) {
  const g = new THREE.Group();
  const p = mat("#f0f0f0", 0.2, 0.1);
  const ch = mat("#b0b0b0", 0.1, 0.8);

  // Pedestal
  addCyl(g, [w * 0.17, w * 0.22, h * 0.6, 12], p, [0, h * 0.3, 0]);

  // Pedestal base
  addCyl(g, [w * 0.24, w * 0.26, h * 0.04, 12], p, [0, h * 0.02, 0]);

  // Basin (wider top)
  const basin = addCyl(g, [w * 0.48, w * 0.32, h * 0.18, 20], p, [0, h * 0.69, 0]);
  basin.scale.z = d / w;

  // Rim
  const rim = addCyl(g, [w * 0.5, w * 0.5, h * 0.025, 20], p, [0, h * 0.8, 0]);
  rim.scale.z = d / w;

  // Faucet stem
  addCyl(g, [w * 0.022, w * 0.022, h * 0.18, 8], ch, [0, h * 0.9, -d * 0.32]);

  // Faucet spout
  const spout = addCyl(g, [w * 0.016, w * 0.016, d * 0.14, 8], ch, [0, h * 0.96, -d * 0.24]);
  spout.rotation.x = Math.PI / 2;

  // Handles
  addCyl(g, [w * 0.018, w * 0.015, w * 0.06, 8], ch, [-w * 0.1, h * 0.88, -d * 0.34]);
  addCyl(g, [w * 0.018, w * 0.015, w * 0.06, 8], ch, [w * 0.1, h * 0.88, -d * 0.34]);

  return g;
}

// --- 욕조 ---
function bathtub(w, d, h) {
  const g = new THREE.Group();
  const p = mat("#f8f8f8", 0.15, 0.1);
  const ch = mat("#b0b0b0", 0.1, 0.8);
  const t = 0.035; // wall thickness

  // Bottom
  addBox(g, [w - t * 2, t, d - t * 2], p, [0, t / 2, 0]);

  // Left wall
  addBox(g, [t, h, d], p, [-w / 2 + t / 2, h / 2, 0]);

  // Right wall
  addBox(g, [t, h, d], p, [w / 2 - t / 2, h / 2, 0]);

  // Back wall
  addBox(g, [w, h, t], p, [0, h / 2, -d / 2 + t / 2]);

  // Front wall
  addBox(g, [w, h, t], p, [0, h / 2, d / 2 - t / 2]);

  // Faucet stem
  addCyl(g, [0.018, 0.018, h * 0.25, 8], ch, [0, h + h * 0.125, -d * 0.42]);

  // Faucet spout
  const spout = addCyl(g, [0.014, 0.014, 0.07, 8], ch, [0, h + h * 0.25, -d * 0.38]);
  spout.rotation.x = Math.PI / 3;

  return g;
}

// --- 코너선반 (아치형 / 쿼터서클, 벽걸이형) ---
// h = 판 두께(mm), w/d = 반지름, Y 위치는 wallMount 인스펙터로 조절
function shelf(w, d, h) {
  const g = new THREE.Group();
  const wood = mat("#e8e0d8", 0.65, 0.05);

  const r = Math.min(w, d);
  const thick = Math.max(h, 0.015); // 판 두께

  // Quarter-circle shape in XY plane
  const shape = new THREE.Shape();
  shape.moveTo(0, 0);
  shape.lineTo(r, 0);
  shape.absarc(0, 0, r, 0, Math.PI / 2, false);
  shape.closePath();

  const geo = new THREE.ExtrudeGeometry(shape, { depth: thick, bevelEnabled: false });
  const mesh = new THREE.Mesh(geo, wood);
  mesh.castShadow = true;

  // 평탄하게 눕히기 (XY → XZ plane)
  mesh.rotation.x = -Math.PI / 2;
  // X-Z 중앙 정렬, 판 하단 y=0
  mesh.position.set(-r / 2, 0, r / 2);

  g.add(mesh);
  return g;
}

// --- 거울 ---
function mirror(w, d, h) {
  const g = new THREE.Group();
  const frame = mat("#707070", 0.3, 0.4);
  const glass = new THREE.MeshStandardMaterial({
    color: "#aaccee",
    roughness: 0.02,
    metalness: 0.95,
    envMapIntensity: 1.5,
  });

  // Frame
  const fw = 0.015;
  addBox(g, [w, h, d], frame, [0, h / 2, 0]);

  // Mirror surface (slightly protruding)
  addBox(g, [w - fw * 2, h - fw * 2, d * 0.4], glass, [0, h / 2, -d * 0.3]);

  return g;
}

// --- 수납장 (벽걸이형) ---
function cabinet(w, d, h, color) {
  const g = new THREE.Group();
  const wood = mat(color, 0.7, 0.0);
  const darkWood = mat("#5a4530", 0.8, 0.0);
  const ch = mat("#b0b0b0", 0.1, 0.8);

  // Main body
  addBox(g, [w, h, d], wood, [0, h / 2, 0]);

  // Door divider line (center vertical seam on front face)
  addBox(g, [0.005, h * 0.90, 0.010], darkWood, [0, h * 0.50, -d / 2 - 0.005]);

  // Handles (vertical pull bars)
  addCyl(g, [0.008, 0.008, h * 0.10, 8], ch, [-w * 0.12, h * 0.50, -d / 2 - 0.018]);
  addCyl(g, [0.008, 0.008, h * 0.10, 8], ch, [ w * 0.12, h * 0.50, -d / 2 - 0.018]);

  return g;
}

// --- 젠다이 (bench) ---
function bench(w, d, h, color) {
  const g = new THREE.Group();
  const wood = mat(color, 0.65, 0.0);

  const topThick = 0.03;
  const legW = 0.04;
  const legInset = 0.035;

  // Top surface
  addBox(g, [w, topThick, d], wood, [0, h - topThick / 2, 0]);

  // 4 Legs
  const legH = h - topThick;
  const legs = [
    [-w / 2 + legW / 2 + legInset, -d / 2 + legW / 2 + legInset],
    [w / 2 - legW / 2 - legInset, -d / 2 + legW / 2 + legInset],
    [-w / 2 + legW / 2 + legInset, d / 2 - legW / 2 - legInset],
    [w / 2 - legW / 2 - legInset, d / 2 - legW / 2 - legInset],
  ];
  for (const [x, z] of legs) {
    addBox(g, [legW, legH, legW], wood, [x, legH / 2, z]);
  }

  // Cross braces (front & back)
  const braceH = legW * 0.6;
  addBox(g, [w - (legInset + legW) * 2, braceH, braceH], wood, [
    0, legH * 0.25, -d / 2 + legInset + legW / 2,
  ]);
  addBox(g, [w - (legInset + legW) * 2, braceH, braceH], wood, [
    0, legH * 0.25, d / 2 - legInset - legW / 2,
  ]);

  return g;
}

// --- 샤워기 (벽걸이형) ---
// 모든 파트를 local Z ≤ 0 (방 안쪽 방향) 또는 매우 작은 +Z에 배치
// → 벽 관통 현상 방지
function shower(w, d, h) {
  const g = new THREE.Group();
  const chrome = mat("#cccccc", 0.05, 0.95);
  const white  = mat("#f5f5f5", 0.15, 0.10);
  const pr = 0.012; // pipe radius

  // Vertical pipe — local Z = 0 (오브젝트 중심, 벽에서 d/2 떨어진 위치)
  addCyl(g, [pr, pr, h * 0.88, 8], chrome, [0, h * 0.44, 0]);

  // Horizontal arm — pipe(z=0)에서 방 안쪽(-Z)으로 뻗음
  const armLen = d * 0.70;
  const arm = new THREE.Mesh(
    new THREE.CylinderGeometry(pr, pr, armLen, 8),
    chrome
  );
  arm.rotation.x = Math.PI / 2;
  arm.position.set(0, h * 0.92, -armLen / 2); // center at -armLen/2, extends from 0 to -armLen
  arm.castShadow = true;
  g.add(arm);

  // Shower head (flat disc at end of arm)
  const headR = w * 0.38;
  const head = new THREE.Mesh(
    new THREE.CylinderGeometry(headR, headR, 0.020, 24),
    white
  );
  head.position.set(0, h * 0.92, -armLen);
  head.castShadow = true;
  g.add(head);

  // Control housing (z = 0, 벽 쪽 면에 부착)
  addBox(g, [w * 0.50, h * 0.05, d * 0.05], chrome, [0, h * 0.44, 0]);

  // Cold (blue) handle
  const hl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, w * 0.12, 8),
    mat("#7799ee", 0.2, 0.8)
  );
  hl.rotation.z = Math.PI / 2;
  hl.position.set(-w * 0.18, h * 0.44, -0.02);
  hl.castShadow = true;
  g.add(hl);

  // Hot (red) handle
  const hr = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, w * 0.12, 8),
    mat("#ee7766", 0.2, 0.8)
  );
  hr.rotation.z = Math.PI / 2;
  hr.position.set(w * 0.18, h * 0.44, -0.02);
  hr.castShadow = true;
  g.add(hr);

  return g;
}

const BUILDERS = { toilet, sink, bathtub, shelf, mirror, cabinet, shower, bench };
