const LABELS = {
  floor: "바닥", wallNorth: "북벽", wallSouth: "남벽",
  wallEast: "동벽", wallWest: "서벽",
};

export class EstimateImageGenerator {
  constructor({ screenshotManager, estimatePanel }) {
    this.screenshotManager = screenshotManager;
    this.estimatePanel = estimatePanel;
  }

  async generate() {
    const data = this.estimatePanel.getEstimateData();
    const imgSrc = this.screenshotManager.capture();
    const img = await this._loadImage(imgSrc);

    const pad = 40;
    const rowH = 28;
    const tableH = 50 + data.surfaceCosts.length * rowH + 80;
    const cw = Math.max(img.width, 640);
    const ch = img.height + tableH + pad * 3;

    const canvas = document.createElement("canvas");
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext("2d");

    // Background
    ctx.fillStyle = "#1a1d20";
    ctx.fillRect(0, 0, cw, ch);

    // Title
    ctx.fillStyle = "#eef3f0";
    ctx.font = "bold 20px sans-serif";
    ctx.fillText("타일 시뮬레이터 견적서", pad, pad + 20);

    // Screenshot
    const imgY = pad + 40;
    const scale = Math.min((cw - pad * 2) / img.width, 1);
    const dw = img.width * scale;
    const dh = img.height * scale;
    ctx.drawImage(img, (cw - dw) / 2, imgY, dw, dh);

    // Table
    const ty = imgY + dh + pad;
    const cols = [pad, pad + cw * 0.3, pad + cw * 0.5, pad + cw * 0.7];

    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.font = "12px sans-serif";
    ctx.fillText("면", cols[0], ty);
    ctx.fillText("면적(m²)", cols[1], ty);
    ctx.fillText("타일 수", cols[2], ty);
    ctx.fillText("금액", cols[3], ty);

    ctx.fillStyle = "#eef3f0";
    ctx.font = "13px sans-serif";
    let cy = ty + rowH;
    for (const s of data.surfaceCosts) {
      ctx.fillText(LABELS[s.surfaceId] || s.surfaceId, cols[0], cy);
      ctx.fillText(s.areaM2.toFixed(2), cols[1], cy);
      ctx.fillText(`${s.tileCountWithLoss}장`, cols[2], cy);
      ctx.fillText(`${s.cost.toLocaleString()}원`, cols[3], cy);
      cy += rowH;
    }

    // Total
    cy += 10;
    ctx.strokeStyle = "rgba(255,255,255,0.2)";
    ctx.beginPath();
    ctx.moveTo(pad, cy - 5);
    ctx.lineTo(cw - pad, cy - 5);
    ctx.stroke();
    ctx.font = "bold 14px sans-serif";
    ctx.fillStyle = "#4fc3f7";
    ctx.fillText(
      `총 면적: ${data.totalAreaM2.toFixed(2)} m²  |  총 타일: ${data.totalTiles}장  |  총 비용: ${data.totalCost.toLocaleString()}원`,
      pad, cy + 15,
    );

    // Download
    const link = document.createElement("a");
    link.download = "견적서.png";
    link.href = canvas.toDataURL("image/png");
    link.click();
  }

  _loadImage(src) {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.src = src;
    });
  }
}
