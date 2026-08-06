import * as THREE from "three";

export class SceneManager {
  constructor(canvas) {
    this.canvas = canvas;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x2a2d30);

    this.camera = new THREE.PerspectiveCamera(60, 1, 0.01, 100);
    this.camera.position.set(3, 2.5, 3);

    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.0;

    this.raycaster = new THREE.Raycaster();

    this.addLights();
    this.resize();
    window.addEventListener("resize", () => this.resize());
  }

  addLights() {
    // 환경광
    const ambient = new THREE.AmbientLight(0xffffff, 0.5);
    this.scene.add(ambient);

    // 천장 포인트 라이트 (실내 느낌)
    this.ceilingLight = new THREE.PointLight(0xfff5e6, 1.0, 20);
    this.ceilingLight.position.set(1, 2.8, 1);
    this.ceilingLight.castShadow = true;
    this.ceilingLight.shadow.mapSize.set(1024, 1024);
    this.scene.add(this.ceilingLight);

    // 보조 방향광 (창문 시뮬레이션)
    const sun = new THREE.DirectionalLight(0xffe8cc, 0.5);
    sun.position.set(5, 4, 2);
    this.scene.add(sun);

    // 반구광
    const hemi = new THREE.HemisphereLight(0xdceaf0, 0x303030, 0.3);
    this.scene.add(hemi);
  }

  // 방 크기에 맞춰 천장 조명 위치 조정
  updateLightPosition(widthM, heightM, depthM) {
    this.ceilingLight.position.set(widthM / 2, heightM - 0.1, depthM / 2);
  }

  resize() {
    const width = this.canvas.clientWidth || window.innerWidth;
    const height = this.canvas.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  raycastFromScreen(screenX, screenY, objects) {
    const rect = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((screenX - rect.left) / rect.width) * 2 - 1,
      -((screenY - rect.top) / rect.height) * 2 + 1,
    );
    this.raycaster.setFromCamera(ndc, this.camera);
    return this.raycaster.intersectObjects(objects, false);
  }

  render() {
    this.renderer.render(this.scene, this.camera);
  }
}
