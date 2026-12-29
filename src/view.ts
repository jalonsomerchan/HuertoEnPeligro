export function layout(
  w: number,
  h: number,
  rows: number,
  cols: number,
  vertical: boolean,
) {
  const a = vertical ? h : w,
    b = vertical ? w : h;
  const size = Math.min(a / (cols + 1), b / rows);
  const u = Math.min(a / (cols + 1), size * 1.25),
    v = Math.min(b / rows, size * 1.25);
  const left = (a - u * (cols + 1)) / 2,
    top = (b - v * rows) / 2;
  function pos(x: number, l: number) {
    const A = left + u * (x + 1.5),
      B = top + v * (l + 0.5);
    return vertical ? [B, h - A] : [A, B];
  }
  function cell(X: number, Y: number) {
    return {
      x: Math.floor(((vertical ? h - Y : X) - left) / u) - 1,
      l: Math.floor(((vertical ? X : Y) - top) / v),
    };
  }
  return {
    pos,
    cell,
    size,
    width: vertical ? v : u,
    height: vertical ? u : v,
    left: vertical ? top : left,
    top: vertical ? left : top,
    w: vertical ? v * rows : u * (cols + 1),
    h: vertical ? u * (cols + 1) : v * rows,
  };
}
