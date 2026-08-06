import * as THREE from "three";

export class OrbitCamera {
  constructor(camera, canvas) {
    this.camera = camera;
    this.canvas = canvas;

    // Orbit parameters
    this.target = new THREE.Vector3(1, 1.2, 1);
    this.distance = 5;
    this.minDistance = 1;
    this.maxDistance = 15;
    this.phi = 1.0;
    this.theta = 0.8;
    this.minPhi = 0.1;
    this.maxPhi = Math.PI / 2 - 0.02;

    // Callbacks
    this.onSurfaceClick = null;
    this.onDragStart = null;
    this.onDragMove = null;
    this.onDragEnd = null;
    this.onHover = null;

    // --- PC mouse ---
    this._orbitDragging = false;
    this._objectDragging = false;
    this._leftDown = false;
    this.mouseDownPos = { x: 0, y: 0 };
    this.lastMouse = { x: 0, y: 0 };
    this.CLICK_THRESHOLD = 5;

    canvas.addEventListener("mousedown", (e) => this.onMouseDown(e));
    window.addEventListener("mousemove", (e) => this.onMouseMove(e));
    window.addEventListener("mouseup", (e) => this.onMouseUp(e));
    canvas.addEventListener("wheel", (e) => this.onWheel(e), { passive: false });
    canvas.addEventListener("contextmenu", (e) => e.preventDefault());

    // --- Mobile touch ---
    this.touches = [];
    this.prevTouchDist = 0;
    this.prevSingleTouch = { x: 0, y: 0 };
    this.touchStartPos = { x: 0, y: 0 };
    this.touchStartTime = 0;
    this.isTouchDragging = false;
    this.TAP_MAX_TIME = 200;
    this.DRAG_THRESHOLD = 10;

    canvas.addEventListener("touchstart", (e) => this.onTouchStart(e), { passive: false });
    canvas.addEventListener("touchmove", (e) => this.onTouchMove(e), { passive: false });
    canvas.addEventListener("touchend", (e) => this.onTouchEnd(e));

    this.applyPosition();
  }

  // === PC Mouse ===
  onMouseDown(e) {
    // Right-click → orbit rotation
    if (e.button === 2) {
      e.preventDefault();
      this._orbitDragging = true;
      this.canvas.classList.add("orbit-dragging");
      this.lastMouse = { x: e.clientX, y: e.clientY };
      return;
    }

    // Left-click → interaction (click / object drag)
    if (e.button !== 0) return;
    this._leftDown = true;
    this.mouseDownPos = { x: e.clientX, y: e.clientY };
    this.lastMouse = { x: e.clientX, y: e.clientY };

    if (this.onDragStart && this.onDragStart(e.clientX, e.clientY)) {
      this._objectDragging = true;
    }
  }

  onMouseMove(e) {
    // Right-click orbit
    if (this._orbitDragging) {
      const dx = e.clientX - this.lastMouse.x;
      const dy = e.clientY - this.lastMouse.y;
      this.theta -= dx * 0.005;
      this.phi = Math.max(this.minPhi, Math.min(this.maxPhi, this.phi - dy * 0.005));
      this.lastMouse = { x: e.clientX, y: e.clientY };
      this.applyPosition();
      return;
    }

    // Object drag
    if (this._objectDragging) {
      if (this.onDragMove) this.onDragMove(e.clientX, e.clientY);
      return;
    }

    // Hover
    if (!this._leftDown) {
      if (this.onHover) this.onHover(e.clientX, e.clientY);
    }
  }

  onMouseUp(e) {
    if (e.button === 2) {
      this._orbitDragging = false;
      this.canvas.classList.remove("orbit-dragging");
      return;
    }
    if (e.button !== 0) return;

    if (this._objectDragging) {
      this._objectDragging = false;
      this._leftDown = false;
      const dx = e.clientX - this.mouseDownPos.x;
      const dy = e.clientY - this.mouseDownPos.y;
      const wasClick = Math.sqrt(dx * dx + dy * dy) < this.CLICK_THRESHOLD;
      if (this.onDragEnd) this.onDragEnd(wasClick, e.clientX, e.clientY);
      return;
    }

    if (!this._leftDown) return;
    this._leftDown = false;

    const dx = e.clientX - this.mouseDownPos.x;
    const dy = e.clientY - this.mouseDownPos.y;
    if (Math.sqrt(dx * dx + dy * dy) < this.CLICK_THRESHOLD) {
      if (this.onSurfaceClick) this.onSurfaceClick(e.clientX, e.clientY);
    }
  }

  onWheel(e) {
    e.preventDefault();
    this.distance = Math.max(this.minDistance, Math.min(this.maxDistance, this.distance + e.deltaY * 0.005));
    this.applyPosition();
  }

  // === Mobile Touch (drag=orbit, tap=click) ===
  onTouchStart(e) {
    e.preventDefault();
    this.touches = [...e.touches];
    if (this.touches.length === 1) {
      const t = this.touches[0];
      this.prevSingleTouch = { x: t.clientX, y: t.clientY };
      this.touchStartTime = performance.now();
      this.touchStartPos = { x: t.clientX, y: t.clientY };
      this.isTouchDragging = false;
    } else if (this.touches.length === 2) {
      this.prevTouchDist = this.getTouchDistance(this.touches);
    }
  }

  onTouchMove(e) {
    e.preventDefault();
    const touches = [...e.touches];
    if (touches.length === 1) {
      const dx = touches[0].clientX - this.touchStartPos.x;
      const dy = touches[0].clientY - this.touchStartPos.y;
      if (!this.isTouchDragging && Math.sqrt(dx * dx + dy * dy) > this.DRAG_THRESHOLD) {
        this.isTouchDragging = true;
      }
      if (this.isTouchDragging) {
        const moveDx = touches[0].clientX - this.prevSingleTouch.x;
        const moveDy = touches[0].clientY - this.prevSingleTouch.y;
        this.theta -= moveDx * 0.005;
        this.phi = Math.max(this.minPhi, Math.min(this.maxPhi, this.phi - moveDy * 0.005));
        this.prevSingleTouch = { x: touches[0].clientX, y: touches[0].clientY };
        this.applyPosition();
      }
    } else if (touches.length === 2) {
      const dist = this.getTouchDistance(touches);
      this.distance = Math.max(this.minDistance, Math.min(this.maxDistance, this.distance / (dist / this.prevTouchDist)));
      this.prevTouchDist = dist;
      this.applyPosition();
    }
  }

  onTouchEnd(e) {
    if (e.touches.length === 0 && this.touches.length === 1) {
      const elapsed = performance.now() - this.touchStartTime;
      if (!this.isTouchDragging && elapsed < this.TAP_MAX_TIME) {
        if (this.onSurfaceClick) this.onSurfaceClick(this.touchStartPos.x, this.touchStartPos.y);
      }
    }
    this.touches = [...e.touches];
    this.isTouchDragging = false;
  }

  getTouchDistance(touches) {
    const dx = touches[0].clientX - touches[1].clientX;
    const dy = touches[0].clientY - touches[1].clientY;
    return Math.sqrt(dx * dx + dy * dy);
  }

  applyPosition() {
    const x = this.target.x + this.distance * Math.sin(this.phi) * Math.sin(this.theta);
    const y = this.target.y + this.distance * Math.cos(this.phi);
    const z = this.target.z + this.distance * Math.sin(this.phi) * Math.cos(this.theta);
    this.camera.position.set(x, y, z);
    this.camera.lookAt(this.target);
  }

  fitToRoom(widthM, heightM, depthM) {
    const firstTime = !this._roomDims;
    this._roomDims = { width: widthM, height: heightM, depth: depthM };
    this.target.set(widthM / 2, heightM / 2, depthM / 2);
    if (firstTime) {
      this.distance = Math.max(widthM, depthM) * 1.5;
      this.distance = Math.max(this.minDistance, Math.min(this.maxDistance, this.distance));
    }
    this.applyPosition();
  }

  setView(preset) {
    const { width = 2, height = 2.4, depth = 2 } = this._roomDims || {};
    this.target.set(width / 2, height / 2, depth / 2);
    switch (preset) {
      case "top":
        this.phi = 0.05; this.theta = 0;
        this.distance = Math.max(width, depth) * 1.3; break;
      case "front":
        this.phi = Math.PI / 2 - 0.05; this.theta = 0;
        this.distance = Math.max(width, height) * 1.4; break;
      case "corner":
        this.phi = 1.0; this.theta = 0.8;
        this.distance = Math.max(width, depth) * 1.5; break;
    }
    this.distance = Math.max(this.minDistance, Math.min(this.maxDistance, this.distance));
    this.applyPosition();
  }
}
