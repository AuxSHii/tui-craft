/**
 * Integer-snapped vector stroke renderer for Unicode box-drawing characters.
 * Extends edge-to-edge across each cell so zero hairline gaps appear at any zoom or DPI.
 */
export function drawBoxGlyph(
  ctx: CanvasRenderingContext2D,
  ch: string,
  x: number,
  y: number,
  w: number,
  h: number,
  color: string,
  strokeWidth = 1.2,
): boolean {
  const cx = Math.floor(x + w / 2) + 0.5;
  const cy = Math.floor(y + h / 2) + 0.5;
  const left = x;
  const right = x + w;
  const top = y;
  const bottom = y + h;
  const r = Math.max(2, Math.min(w, h) * 0.36);
  const off = Math.max(1.5, strokeWidth * 1.4);

  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = strokeWidth;
  ctx.lineCap = 'square';
  ctx.lineJoin = 'round';
  ctx.beginPath();

  switch (ch) {
    case '─':
      ctx.moveTo(left, cy);
      ctx.lineTo(right, cy);
      break;
    case '│':
      ctx.moveTo(cx, top);
      ctx.lineTo(cx, bottom);
      break;
    case '┌':
      ctx.moveTo(cx, bottom);
      ctx.lineTo(cx, cy);
      ctx.lineTo(right, cy);
      break;
    case '┐':
      ctx.moveTo(left, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, bottom);
      break;
    case '└':
      ctx.moveTo(cx, top);
      ctx.lineTo(cx, cy);
      ctx.lineTo(right, cy);
      break;
    case '┘':
      ctx.moveTo(left, cy);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx, top);
      break;
    case '╭':
      ctx.moveTo(cx, bottom);
      ctx.lineTo(cx, cy + r);
      ctx.quadraticCurveTo(cx, cy, cx + r, cy);
      ctx.lineTo(right, cy);
      break;
    case '╮':
      ctx.moveTo(left, cy);
      ctx.lineTo(cx - r, cy);
      ctx.quadraticCurveTo(cx, cy, cx, cy + r);
      ctx.lineTo(cx, bottom);
      break;
    case '╰':
      ctx.moveTo(cx, top);
      ctx.lineTo(cx, cy - r);
      ctx.quadraticCurveTo(cx, cy, cx + r, cy);
      ctx.lineTo(right, cy);
      break;
    case '╯':
      ctx.moveTo(left, cy);
      ctx.lineTo(cx - r, cy);
      ctx.quadraticCurveTo(cx, cy, cx, cy - r);
      ctx.lineTo(cx, top);
      break;
    case '├':
      ctx.moveTo(cx, top);
      ctx.lineTo(cx, bottom);
      ctx.moveTo(cx, cy);
      ctx.lineTo(right, cy);
      break;
    case '┤':
      ctx.moveTo(cx, top);
      ctx.lineTo(cx, bottom);
      ctx.moveTo(left, cy);
      ctx.lineTo(cx, cy);
      break;
    case '┬':
      ctx.moveTo(left, cy);
      ctx.lineTo(right, cy);
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx, bottom);
      break;
    case '┴':
      ctx.moveTo(left, cy);
      ctx.lineTo(right, cy);
      ctx.moveTo(cx, top);
      ctx.lineTo(cx, cy);
      break;
    case '┼':
      ctx.moveTo(left, cy);
      ctx.lineTo(right, cy);
      ctx.moveTo(cx, top);
      ctx.lineTo(cx, bottom);
      break;
    case '═':
      ctx.moveTo(left, cy - off);
      ctx.lineTo(right, cy - off);
      ctx.moveTo(left, cy + off);
      ctx.lineTo(right, cy + off);
      break;
    case '║':
      ctx.moveTo(cx - off, top);
      ctx.lineTo(cx - off, bottom);
      ctx.moveTo(cx + off, top);
      ctx.lineTo(cx + off, bottom);
      break;
    case '╔':
      ctx.moveTo(cx - off, bottom);
      ctx.lineTo(cx - off, cy - off);
      ctx.lineTo(right, cy - off);
      ctx.moveTo(cx + off, bottom);
      ctx.lineTo(cx + off, cy + off);
      ctx.lineTo(right, cy + off);
      break;
    case '╗':
      ctx.moveTo(left, cy - off);
      ctx.lineTo(cx + off, cy - off);
      ctx.lineTo(cx + off, bottom);
      ctx.moveTo(left, cy + off);
      ctx.lineTo(cx - off, cy + off);
      ctx.lineTo(cx - off, bottom);
      break;
    case '╚':
      ctx.moveTo(cx - off, top);
      ctx.lineTo(cx - off, cy + off);
      ctx.lineTo(right, cy + off);
      ctx.moveTo(cx + off, top);
      ctx.lineTo(cx + off, cy - off);
      ctx.lineTo(right, cy - off);
      break;
    case '╝':
      ctx.moveTo(left, cy + off);
      ctx.lineTo(cx + off, cy + off);
      ctx.lineTo(cx + off, top);
      ctx.moveTo(left, cy - off);
      ctx.lineTo(cx - off, cy - off);
      ctx.lineTo(cx - off, top);
      break;
    default:
      ctx.restore();
      return false;
  }

  ctx.stroke();
  ctx.restore();
  return true;
}
