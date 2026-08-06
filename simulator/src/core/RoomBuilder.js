import * as THREE from "three";

const T = 0.001; // wall thickness 1mm

export class RoomBuilder {
  constructor(scene) {
    this.scene = scene;
    this.roomGroup = new THREE.Group();
    this.scene.add(this.roomGroup);

    this.surfaces = { floor: null, wallNorth: null, wallSouth: null, wallEast: null, wallWest: null };
    this.wallGroups = {}; // wallId → Group containing all wall meshes (outer, cap, sides)
    this.wallThickness = T;

    this.defaultMaterial = new THREE.MeshStandardMaterial({ color: 0xcccccc, roughness: 0.8, metalness: 0.0, side: THREE.DoubleSide });
    this.outerMaterial   = new THREE.MeshStandardMaterial({ color: 0xaaaaaa, roughness: 0.9, metalness: 0.0, side: THREE.FrontSide });
  }

  build(widthMM, heightMM, depthMM) {
    this.clear();

    const w = widthMM / 1000;
    const h = heightMM / 1000;
    const d = depthMM / 1000;

    // ─── Floor ───
    this.surfaces.floor = new THREE.Mesh(new THREE.PlaneGeometry(w, d), this.defaultMaterial.clone());
    this.surfaces.floor.rotation.x = -Math.PI / 2;
    this.surfaces.floor.position.set(w / 2, 0, d / 2);
    this.surfaces.floor.receiveShadow = true;
    this.surfaces.floor.userData.surfaceId = "floor";
    this.roomGroup.add(this.surfaces.floor);

    // ─── Walls ───
    // Each wall: inner face (tile) + wall shell Group (outer panel + top cap + 2 side panels)
    // The shell Group is hidden/shown together with the inner face.

    // North wall  inner face at z=0, shell extends to z=-T
    this.surfaces.wallNorth = this._buildInnerFace(w, h, 0, [w/2, h/2, 0], "wallNorth");
    this.wallGroups.wallNorth = this._buildWallShell(
      w, h,
      /*outer*/ { ry: Math.PI,      pos: [w/2, h/2, -T]     },
      /*cap*/   { pw: w, pd: T,     pos: [w/2, h, -T/2]     },
      /*sideA*/ { ry: -Math.PI/2,   pos: [0,   h/2, -T/2]   },  // left (x=0), face -x
      /*sideB*/ { ry:  Math.PI/2,   pos: [w,   h/2, -T/2]   },  // right (x=w), face +x
    );

    // South wall  inner face at z=d, shell extends to z=d+T
    this.surfaces.wallSouth = this._buildInnerFace(w, h, Math.PI, [w/2, h/2, d], "wallSouth");
    this.wallGroups.wallSouth = this._buildWallShell(
      w, h,
      { ry: 0,          pos: [w/2, h/2, d+T]    },
      { pw: w, pd: T,   pos: [w/2, h, d+T/2]    },
      { ry: -Math.PI/2, pos: [0,   h/2, d+T/2]  },
      { ry:  Math.PI/2, pos: [w,   h/2, d+T/2]  },
    );

    // East wall  inner face at x=w, shell extends to x=w+T
    this.surfaces.wallEast = this._buildInnerFace(d, h, -Math.PI/2, [w, h/2, d/2], "wallEast");
    this.wallGroups.wallEast = this._buildWallShell(
      d, h,
      { ry:  Math.PI/2, pos: [w+T, h/2, d/2]   },
      { pw: T, pd: d,   pos: [w+T/2, h, d/2]   },
      { ry:  Math.PI,   pos: [w+T/2, h/2, 0]   },  // near (z=0), face -z
      { ry:  0,         pos: [w+T/2, h/2, d]   },  // far (z=d),  face +z
    );

    // West wall  inner face at x=0, shell extends to x=-T
    this.surfaces.wallWest = this._buildInnerFace(d, h, Math.PI/2, [0, h/2, d/2], "wallWest");
    this.wallGroups.wallWest = this._buildWallShell(
      d, h,
      { ry: -Math.PI/2, pos: [-T, h/2, d/2]    },
      { pw: T, pd: d,   pos: [-T/2, h, d/2]    },
      { ry:  Math.PI,   pos: [-T/2, h/2, 0]    },
      { ry:  0,         pos: [-T/2, h/2, d]    },
    );

    for (const [id, mesh] of Object.entries(this.surfaces)) {
      if (id !== "floor") this.roomGroup.add(mesh);
    }
    for (const grp of Object.values(this.wallGroups)) {
      this.roomGroup.add(grp);
    }

    // ─── Corner pillars (fill outer corner gaps) ───
    // Each pillar is T×h×T, tied to adjacent-wall visibility
    const pg = new THREE.BoxGeometry(T, h, T);
    this._addCornerPillar("NW", pg, [-T/2,   h/2, -T/2  ]);
    this._addCornerPillar("NE", pg, [w+T/2,  h/2, -T/2  ]);
    this._addCornerPillar("SE", pg, [w+T/2,  h/2, d+T/2 ]);
    this._addCornerPillar("SW", pg, [-T/2,   h/2, d+T/2 ]);

    return this.surfaces;
  }

  // ── Helpers ──

  _buildInnerFace(width, height, ry, pos, surfaceId) {
    const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), this.defaultMaterial.clone());
    mesh.rotation.y = ry;
    mesh.position.set(...pos);
    mesh.userData.surfaceId = surfaceId;
    return mesh;
  }

  _buildWallShell(wallW, wallH, outer, cap, sideA, sideB) {
    const grp = new THREE.Group();
    const om = () => this.outerMaterial.clone();

    // Outer back panel
    const outerMesh = new THREE.Mesh(new THREE.PlaneGeometry(wallW, wallH), om());
    outerMesh.rotation.y = outer.ry;
    outerMesh.position.set(...outer.pos);
    grp.add(outerMesh);

    // Top cap
    const capMesh = new THREE.Mesh(new THREE.PlaneGeometry(cap.pw, cap.pd), om());
    capMesh.rotation.x = -Math.PI / 2;
    capMesh.position.set(...cap.pos);
    grp.add(capMesh);

    // Side panels (seal left/right edges of hollow)
    for (const side of [sideA, sideB]) {
      const sideMesh = new THREE.Mesh(new THREE.PlaneGeometry(T, wallH), om());
      sideMesh.rotation.y = side.ry;
      sideMesh.position.set(...side.pos);
      grp.add(sideMesh);
    }

    return grp;
  }

  _addCornerPillar(name, geo, pos) {
    if (!this._cornerPillars) this._cornerPillars = {};
    const mesh = new THREE.Mesh(geo, this.outerMaterial.clone());
    mesh.position.set(...pos);
    this._cornerPillars[name] = mesh;
    this.roomGroup.add(mesh);
  }

  _updateCorners() {
    if (!this._cornerPillars) return;
    const v = (id) => this.surfaces[id]?.visible ?? true;
    const n = v("wallNorth"), s = v("wallSouth"), e = v("wallEast"), w = v("wallWest");
    this._cornerPillars.NW.visible = n && w;
    this._cornerPillars.NE.visible = n && e;
    this._cornerPillars.SE.visible = s && e;
    this._cornerPillars.SW.visible = s && w;
  }

  // ── Public API ──

  setSurfaceMaterial(surfaceId, material) {
    const mesh = this.surfaces[surfaceId];
    if (!mesh) return;
    if (mesh.material) {
      if (mesh.material.map) mesh.material.map.dispose();
      mesh.material.dispose();
    }
    mesh.material = material;
  }

  getRaycastTargets() {
    return Object.values(this.surfaces).filter(Boolean);
  }

  highlightSurface(surfaceId) {
    for (const [id, mesh] of Object.entries(this.surfaces)) {
      if (!mesh) continue;
      mesh.material.emissive = new THREE.Color(id === surfaceId ? 0x4488ff : 0x000000);
      mesh.material.emissiveIntensity = id === surfaceId ? 0.12 : 0;
    }
  }

  setWallVisibility(wallId, visible) {
    const mesh = this.surfaces[wallId];
    if (mesh) mesh.visible = visible;
    const grp = this.wallGroups[wallId];
    if (grp) grp.visible = visible;
    this._updateCorners();
  }

  getWallVisibility(wallId) {
    const mesh = this.surfaces[wallId];
    return mesh ? mesh.visible : true;
  }

  // Rebuild inner face (and matching outer panel) when doors are added/removed
  rebuildWall(wallId, wallWidthM, wallHeightM, doors) {
    const mesh = this.surfaces[wallId];
    if (!mesh) return;

    const oldMaterial = mesh.material;
    const wasVisible  = mesh.visible;

    // Find outer panel (first child of shell group)
    const grp = this.wallGroups[wallId];
    const outerMesh = grp ? grp.children[0] : null;

    if (doors.length === 0) {
      mesh.geometry.dispose();
      mesh.geometry = new THREE.PlaneGeometry(wallWidthM, wallHeightM);
      mesh.material = oldMaterial;
      mesh.visible  = wasVisible;

      if (outerMesh) {
        outerMesh.geometry.dispose();
        outerMesh.geometry = new THREE.PlaneGeometry(wallWidthM, wallHeightM);
      }
      return;
    }

    const hw = wallWidthM / 2;
    const hh = wallHeightM / 2;

    const shape = new THREE.Shape();
    shape.moveTo(-hw, -hh);
    shape.lineTo( hw, -hh);
    shape.lineTo( hw,  hh);
    shape.lineTo(-hw,  hh);
    shape.closePath();

    for (const door of doors) {
      const dx = door.positionMM / 1000 - hw;
      const dw = door.widthMM  / 1000;
      const dh = door.heightMM / 1000;
      const hole = new THREE.Path();
      hole.moveTo(dx,      -hh);
      hole.lineTo(dx + dw, -hh);
      hole.lineTo(dx + dw, -hh + dh);
      hole.lineTo(dx,      -hh + dh);
      hole.closePath();
      shape.holes.push(hole);
    }

    // Inner face with UV normalization
    mesh.geometry.dispose();
    const geo = new THREE.ShapeGeometry(shape);
    const uv = geo.attributes.uv;
    for (let i = 0; i < uv.count; i++) {
      uv.setX(i, (uv.getX(i) + hw) / wallWidthM);
      uv.setY(i, (uv.getY(i) + hh) / wallHeightM);
    }
    uv.needsUpdate = true;
    mesh.geometry = geo;
    mesh.material = oldMaterial;
    mesh.visible  = wasVisible;

    // Outer panel: rotation is π opposite to inner face, so x must be mirrored
    if (outerMesh) {
      outerMesh.geometry.dispose();
      const outerShape = new THREE.Shape();
      outerShape.moveTo( hw, -hh);
      outerShape.lineTo(-hw, -hh);
      outerShape.lineTo(-hw,  hh);
      outerShape.lineTo( hw,  hh);
      outerShape.closePath();
      for (const door of doors) {
        const dx = door.positionMM / 1000 - hw;
        const dw = door.widthMM  / 1000;
        const dh = door.heightMM / 1000;
        const outerHole = new THREE.Path();
        outerHole.moveTo(-dx - dw, -hh);
        outerHole.lineTo(-dx,      -hh);
        outerHole.lineTo(-dx,      -hh + dh);
        outerHole.lineTo(-dx - dw, -hh + dh);
        outerHole.closePath();
        outerShape.holes.push(outerHole);
      }
      outerMesh.geometry = new THREE.ShapeGeometry(outerShape);
    }
  }

  clear() {
    while (this.roomGroup.children.length > 0) {
      const child = this.roomGroup.children[0];
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
      }
      // Also dispose children of groups
      if (child.children) {
        child.traverse(c => {
          if (c.geometry) c.geometry.dispose();
          if (c.material) {
            const mats = Array.isArray(c.material) ? c.material : [c.material];
            mats.forEach(m => { if (m.map) m.map.dispose(); m.dispose(); });
          }
        });
      }
      this.roomGroup.remove(child);
    }
    for (const key of Object.keys(this.surfaces)) this.surfaces[key] = null;
    this.wallGroups = {};
    this._cornerPillars = {};
  }
}
