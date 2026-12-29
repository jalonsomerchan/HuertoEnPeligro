import { describe, it, expect } from "vitest";
import { Game, dt } from "../src/engine";
import { plants, bugs, unlock } from "../src/catalog";
import { type Mode } from "../src/waves";
import { layout } from "../src/view";
const create = (level = 1, mode: Mode = "Campaña", deck = unlock.slice(0, 5)) =>
  new Game(
    {
      mode,
      level,
      world: mode === "Campaña" ? Math.floor((level - 1) / 10) : 0,
      difficulty: 0,
      lap: 0,
    },
    deck,
  );
const advance = (g: Game, seconds: number) => {
  for (let i = 0; i < seconds / dt; i++) g.tick();
};
describe("Motor", () => {
  it("economía, ocupación, recarga, retirada y caducidad", () => {
    const g = create();
    expect(g.play(5, 0, 0)).toBe(true);
    expect(g.energy).toBe(150);
    expect(g.play(5, 1, 1)).toBe(false);
    expect(g.play(0, 0, 0)).toBe(false);
    advance(g, 2.1);
    expect(g.play(5, 1, 1)).toBe(true);
    expect(g.play(-2, 1, 1)).toBe(true);
    g.collect(0);
    expect(g.energy).toBe(125);
    g.sun(2, 2, 27);
    advance(g, 10);
    expect(g.suns.every((s) => s.value !== 27)).toBe(true);
  });
  it("colisiones y ralentización", () => {
    const g = create();
    g.add(24, 0, 0);
    const e = g.spawn(0, 0, 3);
    advance(g, 1);
    expect(e.slow).toBeGreaterThan(0);
    expect(e.hp).toBeLessThan(e.max);
  });
  it("aspersor y derrota", () => {
    const g = create();
    g.spawn(0, 1, -0.56);
    g.tick();
    expect(g.guards[1]).toBe(0);
    advance(g, 2);
    g.spawn(0, 1, -0.56);
    g.tick();
    expect(g.state).toBe("lost");
  });
  it("victoria al vaciar oleadas", () => {
    const g = create();
    g.queue = [];
    g.tick();
    expect(g.state).toBe("won");
  });
  it("orientaciones invertibles", () => {
    for (const [w, h] of [
      [320, 600],
      [844, 320],
      [820, 1100],
      [1440, 790],
    ])
      for (const rows of [5, 6]) {
        const m = layout(w, h, rows, 9, h > w);
        for (let x = 0; x < 9; x++)
          for (let l = 0; l < rows; l++) {
            const [a, b] = m.pos(x, l);
            expect(m.cell(a, b)).toEqual({ x, l });
          }
      }
  });
  it("todos los arquetipos", () => {
    for (const p of plants) {
      const g = create();
      g.add(p.id, 1, 1);
      g.spawn(2, 1, 2);
      advance(g, 6);
      expect(g.plants.every((a) => Number.isFinite(a.hp))).toBe(true);
    }
    for (const b of bugs) {
      const g = create();
      g.add(17, 1, 1);
      g.spawn(b.id, 1, 2);
      advance(g, 7);
      expect(g.enemies.every((a) => Number.isFinite(a.x + a.hp))).toBe(true);
    }
  });
  it("puzles de ataque inverso", () => {
    for (let n = 11; n <= 20; n++) {
      let won = false;
      for (const id of [1, 4, 0, 2, 14, 18]) {
        for (let l = 0; l < 5 && !won; l++) {
          const g = create(n, "Puzles");
          while (g.play(id, l, 8)) {}
          advance(g, 120);
          won = g.state === "won";
        }
      }
      expect(won, String(n)).toBe(true);
    }
  });
  it("modos y oleadas", () => {
    for (let n = 1; n <= 20; n++) {
      const g = create(n, "Minijuegos");
      advance(g, 95);
      expect(Number.isFinite(g.energy)).toBe(true);
    }
    const g = create(1, "Supervivencia");
    g.queue = [];
    g.tick();
    expect(g.state).toBe("break");
  });
});
function defend(g: Game) {
  for (let tick = 0; tick < 7500 && g.state === "play"; tick++) {
    if (tick % 9 === 0) {
      while (g.suns.length) g.collect(0);
      const lanes = [
        ...new Set(
          [...g.enemies, ...g.queue.map((q) => ({ l: q.lane }))].map(
            (e) => e.l,
          ),
        ),
      ];
      const sow = (id: number, l: number, x: number) => g.play(id, l, x);
      if (g.belt) {
        const id = g.deck[0];
        if (id !== undefined) {
          const l =
            lanes.sort(
              (a, b) =>
                g.plants.filter((p) => p.l === a).length -
                g.plants.filter((p) => p.l === b).length,
            )[0] ?? 0;
          for (const x of id === 17 ? [4, 5, 6] : [0, 1, 2, 3, 4, 5, 6, 7])
            if (sow(id, l, x)) break;
        }
      } else {
        if (g.time < 15 && g.plants.filter((p) => p.id === 0).length < 3)
          for (let l = 0; l < g.rows; l++) if (sow(0, l, 0)) break;
        for (let x = 1; x < 5; x++)
          for (const l of lanes) {
            if (g.water(l)) sow(40, l, x);
            else if (g.c.world === 4) {
              if (x === 3) sow(43, l, x);
              sow(8, l, x);
            } else sow(5, l, x);
          }
      }
    }
    g.tick();
  }
}
it("estrategia de campaña", () => {
  const failures = [];
  for (let i = 1; i <= 50; i++) {
    const g = create(
      i,
      "Campaña",
      [0, 5, 40, 8, 43].filter((id) => unlock.slice(0, 4 + i).includes(id)),
    );
    defend(g);
    if (g.state !== "won") failures.push(i);
  }
  expect(failures).toEqual([]);
});
it("macetas, solución legal para los diez diseños", () => {
  for (let n = 1; n <= 10; n++) {
    const g = create(n, "Puzles");
    for (const k of Object.keys(g.boxes)) {
      const [l, x] = k.split(",").map(Number);
      g.play(-1, l, x);
    }
    for (let l = 0; l < 4; l++)
      g.play(
        g.deck.find((id) => [5, 6, 13].includes(id))!,
        l,
        0,
      );
    for (const id of [...g.deck]) {
      const lane = [0, 1, 2, 3].sort(
        (a, b) =>
          g.enemies.filter((e) => e.l === b).length -
          g.enemies.filter((e) => e.l === a).length,
      )[0];
      for (let x = 1; x < 5; x++) if (g.play(id, lane, x)) break;
    }
    advance(g, 100);
    expect(g.state, String(n)).toBe("won");
  }
});
it("conserva todo el estado al cambiar de orientación y al restaurar", () => {
  const g = create();
  g.play(5, 2, 1);
  g.spawn(0, 2);
  advance(g, 0.75);
  expect(g.shots.length).toBeGreaterThan(0);
  const copy = structuredClone(g);
  layout(390, 750, g.rows, g.cols, true);
  layout(750, 390, g.rows, g.cols, false);
  expect(structuredClone(g)).toEqual(copy);
  const restored = Object.assign(Object.create(Game.prototype), copy);
  advance(restored, 0.25);
  advance(g, 0.25);
  expect(restored).toEqual(g);
});
it("minijuegos con objetivos especiales", () => {
  const g = create(8, "Minijuegos");
  for (let i = 0; i < 8; i++) {
    for (const key of Object.keys(g.boxes).filter((k) => g.boxes[k] === i)) {
      const [l, x] = key.split(",").map(Number);
      g.play(-1, l, x);
    }
    advance(g, 1);
  }
  expect(g.state).toBe("won");
  const sun = create(13, "Minijuegos");
  for (let i = 0; i < 55; i++) {
    advance(sun, 1);
    sun.collect(0);
  }
  expect(sun.state).toBe("won");
  const ball = create(7, "Minijuegos");
  for (let i = 0; i < 100; i++) {
    advance(ball, 1);
    if (ball.enemies.length) ball.play(17, ball.enemies[0].l, 1);
  }
  expect(ball.state).toBe("won");
});
it("minijuegos de combate", () => {
  const failures = [];
  for (let i = 1; i <= 20; i++) {
    if ([7, 8, 13].includes(i)) continue;
    const g = create(i, "Minijuegos", [0, 5, 8, 13, 17]);
    defend(g);
    if (g.state !== "won") failures.push(i);
  }
  expect(failures).toEqual([]);
});
it("economía nocturna, agua, terraza y niebla", () => {
  const night = create(11);
  advance(night, 7);
  expect(night.suns).toHaveLength(0);
  const water = create(21, "Campaña", [5, 39, 40]);
  expect(water.play(5, 2, 1)).toBe(false);
  expect(water.play(39, 2, 1)).toBe(true);
  expect(water.play(5, 2, 1)).toBe(true);
  const hill = create(41, "Campaña", [8, 43]);
  expect(hill.play(8, 0, 4)).toBe(false);
  expect(hill.play(43, 0, 4)).toBe(true);
  expect(hill.play(8, 0, 4)).toBe(true);
  expect(create(35).challenge(3)).toBe(true);
});
it("supervivencia normal, difícil e infinita", () => {
  for (let world = 0; world < 5; world++)
    for (let difficulty = 0; difficulty < 3; difficulty++) {
      const g = new Game(
        { mode: "Supervivencia", level: 1, world, difficulty, lap: 0 },
        [5, 0, 8],
      );
      g.enemies = [];
      g.queue = [];
      g.round = difficulty ? 10 : 5;
      g.tick();
      expect(g.state).toBe(difficulty === 2 ? "break" : "won");
    }
});
it("conserva la salud de ambos bandos durante la pausa lógica", () => {
  const g = create();
  const p = g.add(17, 0, 3);
  const e = g.spawn(2, 0, 3.4);
  advance(g, 1.3);
  g.state = "break";
  const hp = [p.hp, e.hp, g.time];
  advance(g, 4);
  expect([p.hp, e.hp, g.time]).toEqual(hp);
});
it("inmunidad, coraza, veneno, regeneración y mina", () => {
  const g = create();
  const armored = g.spawn(5, 1, 7);
  g.hurt(armored, 25, 5);
  expect(armored.hp).toBe(armored.max);
  g.hurt(armored, 25, 16);
  expect(armored.armor).toBe(0);
  const snail = g.spawn(7, 3, 7);
  g.hurt(snail, 10, 24);
  expect(snail.slow).toBe(0);
  const target = g.spawn(0, 0, 6);
  g.hurt(target, 1, 11);
  const wall = g.add(18, 1, 0);
  wall.hp -= 85;
  advance(g, 1);
  expect(wall.hp).toBeGreaterThan(wall.max - 85);
  expect(target.hp).toBeLessThan(88);
  const mine = g.add(32, 2, 2);
  advance(g, 5.1);
  const foe = g.spawn(0, 2, 2.4);
  g.tick();
  expect(mine.hp).toBe(0);
  expect(foe.hp).toBeLessThanOrEqual(0);
});
it("dimensiones ampliadas y continuidad de eventos aleatorios", () => {
  const g = new Game(
    {
      mode: "Campaña",
      world: 0,
      level: 1,
      lap: 0,
      difficulty: 0,
      rows: 7,
      cols: 12,
      seed: 77,
    },
    [0, 5],
  );
  expect(g.play(5, 6, 11)).toBe(true);
  const resumed = Object.assign(
    Object.create(Game.prototype),
    structuredClone(g),
  );
  advance(g, 10);
  advance(resumed, 10);
  expect(g.suns).toEqual(resumed.suns);
  expect(g.guards.length).toBe(7);
});
it("cinco jefes con tres fases y refuerzos", () => {
  for (let id = 26; id <= 30; id++) {
    const g = create();
    const boss = g.spawn(id, 1);
    for (let phase = 1; phase <= 3; phase++) {
      boss.hp = boss.max * (1 - (phase - 1) * 0.34);
      g.tick();
      expect(boss.phase).toBe(phase);
    }
    expect(g.enemies.length).toBeGreaterThanOrEqual(4);
  }
});
