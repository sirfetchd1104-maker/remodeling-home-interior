const SURFACE_LABELS = {
  floor: "바닥",
  wallNorth: "북벽",
  wallSouth: "남벽",
  wallEast: "동벽",
  wallWest: "서벽",
};

export class EstimatePanel {
  constructor({ calculator }) {
    this.calculator = calculator;
    this.modal = this._createModal();
    document.body.appendChild(this.modal);
  }

  _createModal() {
    const modal = document.createElement("div");
    modal.className = "estimate-modal";
    modal.innerHTML = `
      <div class="estimate-content">
        <div class="estimate-header">
          <h2>수량 / 견적 계산</h2>
          <button class="estimate-close" id="estimateClose">&times;</button>
        </div>
        <div class="field-row" style="margin-bottom:12px">
          <div class="field">
            <label class="field-label">로스율(%)</label>
            <input id="estLossRate" type="number" class="field-control" value="5" min="0" max="30" step="1" />
          </div>
          <div class="field">
            <label class="field-label">타일 단가(원)</label>
            <input id="estUnitPrice" type="number" class="field-control" value="5000" min="0" step="100" />
          </div>
        </div>
        <div id="estimateBody"></div>
        <div style="margin-top:16px">
          <button id="estimateImageBtn" class="action-btn">견적 이미지 저장</button>
        </div>
      </div>
    `;
    modal.style.display = "none";

    modal.querySelector("#estimateClose").addEventListener("click", () => this.hide());
    modal.addEventListener("click", (e) => { if (e.target === modal) this.hide(); });

    const recalc = () => this.refresh();
    modal.querySelector("#estLossRate").addEventListener("input", recalc);
    modal.querySelector("#estUnitPrice").addEventListener("input", recalc);

    return modal;
  }

  show() {
    this.modal.style.display = "flex";
    this.refresh();
  }

  hide() {
    this.modal.style.display = "none";
  }

  refresh() {
    const lossRate = (Number(this.modal.querySelector("#estLossRate").value) || 5) / 100;
    const unitPrice = Number(this.modal.querySelector("#estUnitPrice").value) || 0;
    const est = this.calculator.calculateAll(lossRate);
    const data = this.calculator.calculateCost(est, unitPrice);
    this._render(data);
  }

  _render(data) {
    const body = this.modal.querySelector("#estimateBody");
    let html = '<table class="estimate-table"><thead><tr>'
      + "<th>면</th><th>면적(m²)</th><th>타일 수</th><th>금액</th>"
      + "</tr></thead><tbody>";

    for (const s of data.surfaceCosts) {
      html += `<tr>
        <td>${SURFACE_LABELS[s.surfaceId] || s.surfaceId}</td>
        <td>${s.areaM2.toFixed(2)}</td>
        <td>${s.tileCountWithLoss}장</td>
        <td>${s.cost.toLocaleString()}원</td>
      </tr>`;
    }

    html += "</tbody></table>";
    html += `<div class="estimate-total">
      총 면적: <strong>${data.totalAreaM2.toFixed(2)}</strong> m² &nbsp;|&nbsp;
      총 타일: <strong>${data.totalTiles}</strong>장 (로스율 ${(data.lossRate * 100).toFixed(0)}%) &nbsp;|&nbsp;
      총 비용: <strong>${data.totalCost.toLocaleString()}원</strong>
    </div>`;

    body.innerHTML = html;
  }

  getEstimateData() {
    const lossRate = (Number(this.modal.querySelector("#estLossRate").value) || 5) / 100;
    const unitPrice = Number(this.modal.querySelector("#estUnitPrice").value) || 0;
    const est = this.calculator.calculateAll(lossRate);
    return this.calculator.calculateCost(est, unitPrice);
  }

  onImageBtn(handler) {
    this.modal.querySelector("#estimateImageBtn").addEventListener("click", handler);
  }
}
