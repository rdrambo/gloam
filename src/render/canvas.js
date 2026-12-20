// Paints a palette buffer onto a canvas. Browser only.
import { SCREEN_W, SCREEN_H, PALETTE, rgb } from '../machine/palette.js';

const RGB = PALETTE.map((_, i) => rgb(i));

export function createScreen(canvas) {
  canvas.width = SCREEN_W;
  canvas.height = SCREEN_H;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(SCREEN_W, SCREEN_H);
  return {
    draw(buf) {
      const d = img.data;
      for (let i = 0; i < buf.length; i++) {
        const c = RGB[buf[i]] || RGB[0];
        d[i * 4] = c[0]; d[i * 4 + 1] = c[1]; d[i * 4 + 2] = c[2]; d[i * 4 + 3] = 255;
      }
      ctx.putImageData(img, 0, 0);
    },
  };
}
