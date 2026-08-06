export class ScreenshotManager {
  constructor(renderer, scene, camera) {
    this.renderer = renderer;
    this.scene = scene;
    this.camera = camera;
  }

  capture() {
    this.renderer.render(this.scene, this.camera);
    return this.renderer.domElement.toDataURL("image/png");
  }

  download(filename = "tile-simulator.png") {
    const link = document.createElement("a");
    link.download = filename;
    link.href = this.capture();
    link.click();
  }
}
