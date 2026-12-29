// Posición de cada recorte dentro de las hojas de ilustraciones.
export function frame(id: number) {
  const n = id < 49 ? 7 : 6,
    j = id < 49 ? id : id - 49,
    s = 1254 / n;
  const [x, y, w, h] =
    id === 80
      ? [238, 1047, 186, 202]
      : id === 81
        ? [433, 1058, 164, 185]
        : id === 82
          ? [607, 1073, 222, 178]
          : [(j % n) * s, Math.floor(j / n) * s, s, s];
  return { x, y, w, h };
}
