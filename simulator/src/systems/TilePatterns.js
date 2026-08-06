/**
 * Tile pattern algorithms.
 * Each pattern draws onto a Canvas 2D context and reports its repeat unit size.
 */

// Draw a single tile (color or image)
function drawTile(ctx, x, y, w, h, tileColor, tileImage) {
  if (tileImage) {
    ctx.drawImage(tileImage, x, y, w, h);
  } else {
    ctx.fillStyle = tileColor;
    ctx.fillRect(x, y, w, h);
  }
}

// Darken a hex color by factor (0-1)
function darkenColor(hex, factor) {
  const r = Math.round(parseInt(hex.slice(1, 3), 16) * factor);
  const g = Math.round(parseInt(hex.slice(3, 5), 16) * factor);
  const b = Math.round(parseInt(hex.slice(5, 7), 16) * factor);
  return `#${r.toString(16).padStart(2, "0")}${g.toString(16).padStart(2, "0")}${b.toString(16).padStart(2, "0")}`;
}

export const PATTERNS = {
  // 통줄눈 (Grid / Stack Bond)
  grid: {
    name: "통줄눈",
    draw(ctx, cw, ch, tw, th, gw, tileColor, groutColor, tileImage) {
      ctx.fillStyle = groutColor;
      ctx.fillRect(0, 0, cw, ch);

      const cellW = tw + gw;
      const cellH = th + gw;
      const halfG = gw / 2;

      for (let y = 0; y < ch + cellH; y += cellH) {
        for (let x = 0; x < cw + cellW; x += cellW) {
          drawTile(ctx, x + halfG, y + halfG, tw, th, tileColor, tileImage);
        }
      }
    },
    getRepeatUnit(tw, th, gw) {
      return { width: tw + gw, height: th + gw };
    },
  },

  // 벽돌 1/2 (Running Bond)
  brick_half: {
    name: "벽돌(1/2)",
    draw(ctx, cw, ch, tw, th, gw, tileColor, groutColor, tileImage) {
      ctx.fillStyle = groutColor;
      ctx.fillRect(0, 0, cw, ch);

      const cellW = tw + gw;
      const cellH = th + gw;
      const halfG = gw / 2;
      const offset = cellW / 2;

      let rowIndex = 0;
      for (let y = 0; y < ch + cellH; y += cellH) {
        const rowOffset = (rowIndex % 2) * offset;
        for (let x = -cellW; x < cw + cellW * 2; x += cellW) {
          drawTile(ctx, x + rowOffset + halfG, y + halfG, tw, th, tileColor, tileImage);
        }
        rowIndex++;
      }
    },
    getRepeatUnit(tw, th, gw) {
      return { width: (tw + gw) * 2, height: (th + gw) * 2 };
    },
  },

  // 벽돌 1/3
  brick_third: {
    name: "벽돌(1/3)",
    draw(ctx, cw, ch, tw, th, gw, tileColor, groutColor, tileImage) {
      ctx.fillStyle = groutColor;
      ctx.fillRect(0, 0, cw, ch);

      const cellW = tw + gw;
      const cellH = th + gw;
      const halfG = gw / 2;
      const offset = cellW / 3;

      let rowIndex = 0;
      for (let y = 0; y < ch + cellH; y += cellH) {
        const rowOffset = (rowIndex % 3) * offset;
        for (let x = -cellW; x < cw + cellW * 2; x += cellW) {
          drawTile(ctx, x + rowOffset + halfG, y + halfG, tw, th, tileColor, tileImage);
        }
        rowIndex++;
      }
    },
    getRepeatUnit(tw, th, gw) {
      return { width: (tw + gw) * 3, height: (th + gw) * 3 };
    },
  },

  // 헤링본 (45° chevron)
  herringbone: {
    name: "헤링본",
    draw(ctx, cw, ch, tw, th, gw, tileColor, groutColor, tileImage) {
      ctx.fillStyle = groutColor;
      ctx.fillRect(0, 0, cw, ch);

      const s2 = Math.SQRT2;
      const dw = tw / s2;
      const dh = th / s2;
      const unitW = dw + dh + gw;
      const unitH = dw + dh + gw;

      for (let row = -2; row < ch / unitH + 2; row++) {
        for (let col = -2; col < cw / unitW + 2; col++) {
          const cx = col * unitW;
          const cy = row * unitH;

          // Tile A: -45°
          ctx.save();
          ctx.translate(cx + dw / 2, cy + dh);
          ctx.rotate(-Math.PI / 4);
          drawTile(ctx, -tw / 2, -th / 2, tw, th, tileColor, tileImage);
          ctx.restore();

          // Tile B: +45°
          ctx.save();
          ctx.translate(cx + dw + gw + dh / 2, cy + dw);
          ctx.rotate(Math.PI / 4);
          drawTile(ctx, -tw / 2, -th / 2, tw, th, tileColor, tileImage);
          ctx.restore();
        }
      }
    },
    getRepeatUnit(tw, th, gw) {
      const d = Math.ceil((tw + th) / Math.SQRT2 + gw);
      return { width: d, height: d };
    },
  },

  // 대각선 (45° rotated grid)
  diagonal: {
    name: "대각선",
    draw(ctx, cw, ch, tw, th, gw, tileColor, groutColor, tileImage) {
      ctx.fillStyle = groutColor;
      ctx.fillRect(0, 0, cw, ch);

      const diagW = (tw + gw) * Math.SQRT2;
      const diagH = (th + gw) * Math.SQRT2;

      for (let row = -2; row < ch / diagH + 2; row++) {
        for (let col = -2; col < cw / diagW + 2; col++) {
          ctx.save();
          ctx.translate(col * diagW, row * diagH);
          ctx.rotate(Math.PI / 4);
          drawTile(ctx, gw / 2, gw / 2, tw, th, tileColor, tileImage);
          ctx.restore();
        }
      }
    },
    getRepeatUnit(tw, th, gw) {
      const d = Math.ceil((tw + gw) * Math.SQRT2);
      return { width: d, height: d };
    },
  },

  // 2색 믹스 (checkerboard)
  two_color: {
    name: "2색 믹스",
    draw(ctx, cw, ch, tw, th, gw, tileColor, groutColor, tileImage) {
      ctx.fillStyle = groutColor;
      ctx.fillRect(0, 0, cw, ch);

      const cellW = tw + gw;
      const cellH = th + gw;
      const halfG = gw / 2;
      const altColor = darkenColor(tileColor, 0.65);

      let rowIndex = 0;
      for (let y = 0; y < ch + cellH; y += cellH) {
        let colIndex = 0;
        for (let x = 0; x < cw + cellW; x += cellW) {
          const useAlt = (rowIndex + colIndex) % 2 === 1;
          if (tileImage) {
            drawTile(ctx, x + halfG, y + halfG, tw, th, tileColor, tileImage);
          } else {
            drawTile(ctx, x + halfG, y + halfG, tw, th, useAlt ? altColor : tileColor, null);
          }
          colIndex++;
        }
        rowIndex++;
      }
    },
    getRepeatUnit(tw, th, gw) {
      return { width: (tw + gw) * 2, height: (th + gw) * 2 };
    },
  },
};
