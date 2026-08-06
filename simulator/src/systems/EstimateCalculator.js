export class EstimateCalculator {
  constructor({ surfaceManager, doorManager, getSurfaceSizeMM }) {
    this.surfaceManager = surfaceManager;
    this.doorManager = doorManager;
    this.getSurfaceSizeMM = getSurfaceSizeMM;
  }

  calculateAll(lossRate = 0.05) {
    const surfaces = [];

    for (const surfaceId of Object.keys(this.surfaceManager.configs)) {
      const config = this.surfaceManager.getConfig(surfaceId);
      if (!config) continue;

      const size = this.getSurfaceSizeMM(surfaceId);
      let areaMM2 = size.w * size.h;

      // Subtract door openings
      if (surfaceId !== "floor") {
        const doors = this.doorManager.getDoorsForWall(surfaceId);
        for (const door of doors) {
          areaMM2 -= door.widthMM * door.heightMM;
        }
        areaMM2 = Math.max(0, areaMM2);
      }

      const tileAreaMM2 = config.tileSizeMM.w * config.tileSizeMM.h;
      const tileCountExact = areaMM2 / tileAreaMM2;
      const tileCountWithLoss = Math.ceil(tileCountExact * (1 + lossRate));

      surfaces.push({
        surfaceId,
        areaM2: areaMM2 / 1_000_000,
        tileCountExact,
        tileCountWithLoss,
        tileSizeMM: { ...config.tileSizeMM },
      });
    }

    const totalAreaM2 = surfaces.reduce((s, c) => s + c.areaM2, 0);
    const totalTiles = surfaces.reduce((s, c) => s + c.tileCountWithLoss, 0);

    return { surfaces, totalAreaM2, totalTiles, lossRate };
  }

  calculateCost(estimate, unitPrice) {
    return {
      ...estimate,
      unitPrice,
      totalCost: estimate.totalTiles * unitPrice,
      surfaceCosts: estimate.surfaces.map((s) => ({
        ...s,
        cost: s.tileCountWithLoss * unitPrice,
      })),
    };
  }
}
