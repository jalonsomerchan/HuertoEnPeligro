import { bugs, plants, unlock } from "./catalog";
export type Mode = "Campaña" | "Supervivencia" | "Puzles" | "Minijuegos";
export type Config = {
  mode: Mode;
  level: number;
  world: number;
  difficulty: number;
  lap: number;
  cols?: number;
  rows?: number;
  seed?: number;
  round?: number;
};
export const campaign: number[][][] = [
  [[0], [0], [0, 0]],
  [
    [0, 1],
    [1, 0],
    [0, 1, 1],
  ],
  [
    [4, 0],
    [0, 4],
    [4, 1, 0],
  ],
  [
    [2, 0],
    [1, 2],
    [2, 2, 0],
  ],
  [
    [1, 0],
    [4, 1],
    [2, 1, 1],
  ],
  [
    [7, 0],
    [7, 1],
    [4, 2, 7],
  ],
  [
    [3, 2],
    [1, 0],
    [3, 2, 1],
  ],
  [
    [4, 2],
    [7, 1],
    [3, 0, 2],
  ],
  [
    [7, 1],
    [3, 4],
    [2, 2, 7, 1],
  ],
  [[4, 1], [3, 2], [26]],
  [[8], [8, 0], [8, 1, 0]],
  [
    [9, 8],
    [1, 9],
    [9, 4, 8],
  ],
  [
    [10, 8],
    [9, 1],
    [10, 2, 8],
  ],
  [
    [11, 0],
    [8, 9],
    [11, 10, 1],
  ],
  [
    [8, 8],
    [10, 9],
    [11, 8, 2],
  ],
  [
    [12, 9],
    [8, 7],
    [12, 1, 9],
  ],
  [
    [16, 8],
    [16, 2],
    [12, 16, 7],
  ],
  [
    [14, 1],
    [14, 9],
    [14, 11, 8],
  ],
  [
    [12, 16],
    [11, 14],
    [10, 16, 9, 3],
  ],
  [[8, 9], [12, 14], [27]],
  [
    [22, 1],
    [22, 0],
    [22, 2, 1],
  ],
  [
    [23, 0],
    [14, 1],
    [23, 22, 1],
  ],
  [
    [17, 1],
    [22, 17],
    [23, 17, 2],
  ],
  [
    [18, 4],
    [17, 22],
    [18, 23, 1],
  ],
  [
    [22, 22],
    [23, 14],
    [18, 22, 17],
  ],
  [
    [19, 1],
    [19, 19],
    [19, 18, 3],
  ],
  [
    [20, 8],
    [20, 23],
    [17, 22, 20],
  ],
  [
    [21, 1],
    [21, 19],
    [21, 20, 22],
  ],
  [
    [23, 18],
    [22, 16],
    [21, 14, 23, 3],
  ],
  [[22, 23], [17, 21], [28]],
  [
    [24, 1],
    [24, 8],
    [24, 23, 2],
  ],
  [
    [15, 9],
    [15, 1],
    [15, 24, 7],
  ],
  [
    [13, 4],
    [13, 12],
    [13, 15, 9],
  ],
  [
    [25, 0],
    [25, 8],
    [25, 24, 1],
  ],
  [
    [24, 16],
    [16, 17],
    [24, 21, 16],
  ],
  [
    [5, 1],
    [5, 22],
    [5, 15, 24],
  ],
  [
    [25, 13],
    [13, 19],
    [25, 18, 23],
  ],
  [
    [24, 9],
    [12, 11],
    [24, 12, 25],
  ],
  [
    [5, 20],
    [25, 17],
    [5, 24, 21, 3],
  ],
  [[24, 15], [25, 9], [29]],
  [
    [6, 0],
    [6, 1],
    [6, 2, 4],
  ],
  [
    [5, 14],
    [6, 15],
    [5, 6, 14],
  ],
  [
    [12, 13],
    [11, 13],
    [6, 12, 13],
  ],
  [
    [16, 24],
    [5, 16],
    [6, 24, 17],
  ],
  [
    [6, 6],
    [5, 5],
    [6, 5, 3],
  ],
  [
    [25, 8],
    [8, 3],
    [25, 6, 3],
  ],
  [
    [18, 19],
    [21, 20],
    [6, 18, 21],
  ],
  [
    [15, 12],
    [24, 13],
    [5, 15, 12, 25],
  ],
  [
    [3, 5],
    [6, 24],
    [25, 21, 6, 3],
  ],
  [[5, 12], [6, 25], [30]],
];
export function dimensions(c: Config) {
  const rows = c.rows ?? ([2, 3].includes(c.world) ? 6 : 5),
    cols = c.cols ?? 9;
  if (
    !Number.isInteger(rows) ||
    rows < 5 ||
    !Number.isInteger(cols) ||
    cols < 9
  )
    throw Error("Dimensiones de tablero no válidas");
  return { rows, cols };
}
export function plan(c: Config, round = 1) {
  const n = c.level,
    w = c.world,
    story = c.mode === "Campaña",
    mini = c.mode === "Minijuegos" ? n : 0;
  const waves = story
    ? campaign[n - 1]
    : mini === 19
      ? [[26], [27], [28], [29], [30]]
      : mini === 14
        ? [[26]]
        : mini === 18
          ? [
              [17, 19],
              [18, 20],
              [21, 17, 18],
            ]
          : mini === 16
            ? [
                [5, 4],
                [5, 2],
                [5, 6],
              ]
            : campaign[w * 10 + ((round + 2) % 9)];
  const { rows } = dimensions(c);
  return waves.flatMap((ids, j) => {
    let count = ids.some((i) => i >= 26)
      ? ids.length
      : ids.length +
        (story ? Math.floor((n - 1) / 10) : Math.min(10, round)) +
        (j === waves.length - 1 ? 2 : 0);
    return Array.from({ length: count }, (_, i) => {
      const id = ids[i % ids.length],
        lane =
          mini === 6
            ? 2
            : [2, 3].includes(w) && [22, 23].includes(id)
              ? Math.floor(rows / 2) - 1 + ((i + j) % 2)
              : (i * (j === 1 ? rows - 1 : 1) + j * 2 + n + round) % rows;
      return {
        id,
        lane,
        wave: j + 1,
        time:
          6 +
          j * (story ? 22 + ((n * 7) % 5) : 24) +
          i * Math.min(17 / count, j === waves.length - 1 ? 1.7 : 5),
      };
    });
  });
}
export function validate() {
  if (
    new Set(unlock).size !== 49 ||
    plants.length !== 49 ||
    bugs.length !== 31 ||
    campaign.length !== 50 ||
    new Set(campaign.map((x) => JSON.stringify(x))).size !== 50
  )
    throw Error("Catálogo incompleto");
  campaign.forEach((waves, i) =>
    waves.forEach((group) =>
      group.forEach((id) => {
        if (!bugs[id] || (id >= 26 && i % 10 !== 9))
          throw Error("Nivel " + (i + 1) + " plaga " + id);
      }),
    ),
  );
  for (const b of bugs)
    if (
      !b.name ||
      !b.info ||
      ![b.hp, b.speed, b.damage, b.armor].every(
        (n) => Number.isFinite(n) && n >= 0,
      )
    )
      throw Error(b.name);
  for (const p of unlock) if (!plants[p]) throw Error("Desbloqueo no válido");
  for (const p of plants)
    if (
      !p.name ||
      !p.info ||
      ![p.hp, p.rate, p.cost, p.damage, p.range, p.cd].every(
        (n) => Number.isFinite(n) && n >= 0,
      )
    )
      throw Error(p.name);
}
validate();
