import { plants as P, bugs as B } from "./catalog";
import { dimensions, plan, type Config } from "./waves";
export const dt = 1 / 30;
import {
  near,
  unit,
  contacts,
  hit,
  type Point,
  type Unit,
  type Shot,
  type Effect,
} from "./entities";
export { near, type Point, type Unit } from "./entities";
export function shuffle<T>(list: T[]) {
  for (let i = list.length - 1; i > 0; i--) {
    let j = Math.floor(Math.random() * (i + 1));
    [list[i], list[j]] = [list[j], list[i]];
  }
  return list;
}
export class Game {
  c: Config;
  randomState: number;
  // Se guarda el estado para que una recarga no cambie la próxima semilla o sol.
  random() {
    this.randomState =
      (Math.imul(this.randomState, 1664525) + 1013904223) >>> 0;
    return this.randomState / 4294967296;
  }
  rows: number;
  cols: number;
  mini: number;
  reverse = false;
  pots = false;
  belt = false;
  deck: number[];
  energy = 225;
  cool: Record<number, number> = {};
  time = 0;
  mist = 0;
  sky = 2;
  next = 3;
  round = 1;
  wave = 0;
  queue: ReturnType<typeof plan>;
  total: number;
  state: "play" | "won" | "lost" | "break" = "play";
  plants: Unit[] = [];
  enemies: Unit[] = [];
  shots: Shot[] = [];
  pool: Shot[] = [];
  suns: (Point & { ttl: number; value: number })[] = [];
  effects: Effect[] = [];
  particles: Effect[] = [];
  bases: Record<string, number> = {};
  guards: number[];
  sprays: Point[] = [];
  boxes: Record<string, number> = {};
  opened: string[] = [];
  turn = 0;
  harvest = 0;
  seeds = 0;
  kills = 0;
  up: number[];
  seen: number[] = [];
  sound = "";
  alert = "";
  until = 0;
  constructor(c: Config, deck: number[], up: number[] = []) {
    this.c = c;
    this.up = up;
    this.deck = [...deck];
    const board = dimensions(c);
    this.cols = board.cols;
    this.rows = board.rows;
    this.randomState = c.seed ?? Math.floor(Math.random() * 4294967296);
    this.mini = c.mode === "Minijuegos" ? c.level : 0;
    this.pots = c.mode === "Puzles" && c.level <= 10;
    this.reverse = c.mode === "Puzles" && !this.pots;
    this.belt = (c.mode === "Campaña" && c.level % 10 === 0) || this.mini === 1;
    this.queue = plan(c);
    this.total = this.queue.length;
    if (this.reverse || this.pots || [8, 13].includes(this.mini))
      this.queue = [];
    this.guards = Array(this.rows).fill(
      this.reverse || this.mini === 15 || this.challenge(4)
        ? 0
        : up.includes(4)
          ? 2
          : 1,
    );
    if (c.world === 1) {
      this.energy = 350;
      for (let i = 0; i < this.rows; i++) {
        let x = 3 + ((i + c.level) % 5);
        this.bases[[i, x].join()] = 84;
        if (this.challenge(1) || (i + c.level) % 3 === 0) this.spawn(8, i, x);
      }
    }
    if (c.world === 4 || this.rows === 6) this.energy = 325;
    if (this.challenge(0) || this.mini === 2) this.energy = 1200;
    if (this.belt) this.deck = [5, 8, 17, 13, 10];
    if (this.mini === 7) this.deck = [17];
    if (this.mini === 8 || this.pots) {
      this.deck = [];
      const pairs = this.mini === 8;
      const ids = pairs
        ? shuffle([...Array(16)].map((_, i) => i % 8))
        : this.puzzle(c.level);
      ids.forEach((v, i) => {
        this.boxes[[i % 4, Math.floor(i / 4) + (pairs ? 2 : 4)].join()] = v;
      });
    }
    if (this.reverse) {
      this.deck = [0, 1, 4, 14, 2, 18];
      this.energy = 600 + 30 * (c.level - 11);
      for (let l = 0; l < this.rows; l++) {
        this.add([5, 6, 24, 5, 8][(l + c.level) % 5], l, 1);
        if (l !== c.level % 5) this.add(c.level > 15 ? 20 : 17, l, 4);
        if (c.level > 13) this.add(5, l, 2);
        if (c.difficulty === 2 && (c.round ?? 1) > 1)
          this.add([17, 20, 27, 46][((c.round ?? 1) + l) % 4], l, 5);
      }
    }
  }
  puzzle(n: number) {
    // Cada tablero contiene una defensa por carril y recompensas adicionales.
    const ids = [
      5,
      6,
      5,
      6,
      34,
      17,
      ...Array.from({ length: n + 3 }, (_, i) =>
        i < 3 + Math.floor(n / 2)
          ? 49 + [0, 1, 4, 2, 7][(i + n) % 5]
          : [13, 17, 24, 34][i % 4],
      ),
    ];
    let seed = n * 173 + (this.c.round ?? 1) * 137;
    for (let i = ids.length - 1; i > 0; i--) {
      seed = (seed * 16807) % 2147483647;
      const j = seed % (i + 1);
      [ids[i], ids[j]] = [ids[j], ids[i]];
    }
    return ids;
  }
  challenge(w: number) {
    return (
      this.c.mode === "Campaña" && this.c.world === w && this.c.level % 10 === 5
    );
  }
  msg(s: string) {
    this.alert = s;
    this.until = this.time + 2.6;
  }
  water(l: number) {
    const mid = Math.floor(this.rows / 2);
    return [2, 3].includes(this.c.world) && (l === mid - 1 || l === mid);
  }
  cost(id: number) {
    return this.reverse
      ? [50, 60, 90, 120, 105, 145][this.deck.indexOf(id)]
      : this.belt || this.pots || this.mini === 7
        ? 0
        : P[id].cost + (this.mini === 20 ? this.seeds * 5 : 0);
  }
  add(id: number, l: number, x: number) {
    const p = unit(
      id,
      l,
      x,
      P[id].hp * (this.mini === 3 ? 2 : 1) * (this.up.includes(3) ? 1.25 : 1),
    );
    p.wait = id < 5 ? 4 : [32, 34, 38].includes(id) ? P[id].rate : 0;
    this.plants.push(p);
    return p;
  }
  spawn(id: number, l: number, x = this.cols - 0.55) {
    const b = B[id],
      e = unit(
        id,
        l,
        x,
        b.hp * (1 + 0.24 * this.c.lap + 0.09 * (this.round - 1)),
      );
    e.armor = b.armor;
    e.wait = 1;
    if (this.mini === 12 && (this.kills + this.enemies.length) % 2) {
      e.x = -0.35;
      e.dir = 1;
    }
    this.enemies.push(e);
    if (!this.seen.includes(id)) this.seen.push(id);
    return e;
  }
  valid(id: number, l: number, x: number) {
    if (l < 0 || l >= this.rows || x < 0 || x >= this.cols) return false;
    const key = [l, x].join(),
      p = this.plants.find((a) => a.l === l && a.x === x),
      base = this.bases[key];
    if (key in this.boxes) return true;
    if (id === -2)
      return (
        this.mini !== 17 && !this.reverse && !!(p || base === 39 || base === 43)
      );
    if (
      id < 0 ||
      !this.deck.includes(id) ||
      this.cool[id] > 0 ||
      this.energy < this.cost(id)
    )
      return false;
    if (this.reverse || this.mini === 7) return true;
    if (
      p ||
      base === 84 ||
      (this.mini === 3 && x % 2 === 1) ||
      (this.mini === 6 && l !== 2)
    )
      return false;
    if (id === 39) return this.water(l) && !base;
    if (id === 43) return this.c.world === 4 && x >= 3 && !base;
    return (
      !!base ||
      this.belt ||
      ((!this.water(l) || id === 40 || id === 41) &&
        (this.c.world !== 4 || x < 3))
    );
  }
  play(id: number, l: number, x: number) {
    if (this.state !== "play") return false;
    const k = [l, x].join(),
      a = this.plants.find((p) => p.x === x && p.l === l);
    if (a && a.stop > 0 && this.mini === 10) {
      a.stop = 0;
      return true;
    }
    if (!this.valid(id, l, x)) return false;
    if (k in this.boxes) {
      const n = this.boxes[k];
      if (this.pots) {
        delete this.boxes[k];
        if (n >= 49) this.spawn(n - 49, l, x);
        else this.deck.push(n);
      } else if (!this.opened.includes(k) && this.opened.length < 2) {
        this.opened.push(k);
        if (this.opened.length === 2) this.turn = 0.7;
      }
      return true;
    }
    if (id === -2) {
      if (a) this.plants.splice(this.plants.indexOf(a), 1);
      else delete this.bases[k];
      return true;
    }
    if (!this.pots) this.energy -= this.cost(id);
    this.seeds++;
    this.sound = "plant";
    if (this.reverse) {
      this.spawn(id, l);
      return true;
    }
    if (this.belt || this.pots) this.deck.splice(this.deck.indexOf(id), 1);
    else
      this.cool[id] =
        this.mini === 7 ? 1.5 : P[id].cd * (this.up.includes(2) ? 0.8 : 1);
    if (this.mini === 7) this.sprays.push({ l, x: -0.4 });
    else if ([39, 43].includes(id)) this.bases[k] = id;
    else if (this.mini === 9) {
      for (let i = 0; i < this.rows; i++)
        if (!this.plants.some((p) => p.l === i && p.x === x))
          this.add(id, i, x);
    } else this.add(id, l, x);
    return true;
  }
  collect(i: number) {
    const s = this.suns.splice(i, 1)[0];
    if (s) {
      this.energy += s.value;
      this.harvest++;
      this.fx(s, 0xffdd33, "+" + s.value);
      this.sound = "sun";
    }
  }
  fx({ x, l }: Point, color: number, label = "", sprite = -1) {
    this.effects.push(
      Object.assign(this.particles.pop() ?? {}, {
        x,
        l,
        t: 0.48,
        color,
        label,
        sprite,
      }),
    );
  }
  sun(x: number, l: number, value: number) {
    if (!this.challenge(0) && this.mini !== 2 && !this.reverse && !this.pots)
      this.suns.push({
        x,
        l,
        value: value * (this.mini === 16 ? 2 : 1),
        ttl: 9,
      });
  }
  hurt(e: Unit, d: number, id: number) {
    if (e.hp <= 0) return;
    const { absorb, broken } = hit(e, d, id);
    if (broken) this.fx(e, 0xacebff, "¡Sin coraza!");
    if (id === 29 && e.id < 26) e.x = Math.min(this.cols - 0.5, e.x + 0.72);
    if (d) this.fx(e, absorb ? 0xddddff : 0xff9744, String(Math.round(d)));
  }
  tick() {
    if (this.state !== "play") return;
    this.time += dt;
    this.mist -= dt;
    for (const k in this.cool) this.cool[k] = Math.max(0, this.cool[k] - dt);
    this.effects = this.effects.filter((f) => {
      if ((f.t -= dt) > 0) return true;
      this.particles.push(f);
      return false;
    });
    this.suns = this.suns.filter((s) => (s.ttl -= dt) > 0);
    if (this.mini === 8) {
      if (this.turn > 0 && (this.turn -= dt) <= 0) {
        const [a, b] = this.opened;
        if (this.boxes[a] === this.boxes[b]) {
          delete this.boxes[a];
          delete this.boxes[b];
          this.sound = "sun";
        }
        this.opened = [];
      }
      if (!Object.keys(this.boxes).length) this.state = "won";
      else if (this.time >= 70) this.state = "lost";
      return;
    }
    if (this.mini === 13) {
      if (this.harvest >= 15) this.state = "won";
      else if (this.time >= 60) this.state = "lost";
    }
    if (!this.belt && this.c.world !== 1 && this.time >= this.sky) {
      this.sky += this.mini === 13 ? 3 : 6;
      this.sun(
        Math.floor(this.random() * this.cols),
        Math.floor(this.random() * this.rows),
        50,
      );
    }
    if (this.time >= this.next) {
      this.next += this.belt ? 2.8 : 9;
      if (this.belt && this.deck.length < 7)
        this.deck.push(
          [5, 8, 10, 13, 17, 34, 14, 12][Math.floor(this.random() * 8)],
        );
      if (this.mini === 10 && this.plants.length)
        this.plants[Math.floor(this.random() * this.plants.length)].stop = 90;
    }
    while (this.queue.length && this.queue[0].time <= this.time) {
      const q = this.queue.shift()!;
      if (this.wave !== q.wave) {
        this.wave = q.wave;
        this.msg(
          q.wave === (this.queue.at(-1)?.wave ?? q.wave)
            ? "¡Gran oleada!"
            : "Oleada " + q.wave,
        );
      }
      this.spawn(q.id, q.lane);
    }
    for (const s of this.sprays) {
      s.x += dt * 6;
      for (const e of this.enemies) if (near(e, s, 0.65)) e.hp = 0;
    }
    this.sprays = this.sprays.filter((s) => s.x < this.cols + 0.5);
    for (const a of [...this.plants, ...this.enemies]) {
      a.age += dt;
      a.act -= dt;
      a.hit -= dt;
      a.stop -= dt;
      a.slow -= dt;
      if (a.poison > 0) {
        a.poison -= dt;
        a.hp -= dt * 10;
      }
    }
    const lanes = Array.from({ length: this.rows }, (_, l) =>
      this.enemies.filter((e) => e.l === l).sort((a, b) => a.x - b.x),
    );
    for (const p of this.plants)
      if (p.hp > 0 && p.stop <= 0) this.grow(p, lanes);
    for (const s of this.shots) {
      s.x += dt * s.v;
      if (!s.lit && this.plants.some((p) => p.id === 23 && near(p, s, 0.3))) {
        s.d *= 1.6;
        s.lit = true;
      }
      const arc = [8, 13, 14].includes(s.id);
      const target = lanes[s.l].find(
        (e) => e.hp > 0 && near(e, s, 0.32) && (!this.buried(e) || s.id === 36),
      );
      if (arc ? Math.abs(s.x - s.to) < 0.18 : target) {
        const r =
          s.id === 13
            ? 1.45
            : s.id === 14
              ? 1.1
              : s.id === 15
                ? 1.25
                : s.id === 25
                  ? 1
                  : 0;
        for (const e of this.enemies)
          if (r ? near(s, e, r) && (s.id !== 15 || s.l === e.l) : e === target)
            this.hurt(
              e,
              s.d * (s.id === 10 && B[e.id].fly ? 3 : 1),
              s.id === 8 && !s.stun ? 5 : s.id,
            );
        if (r) this.fx(s, 0xffca33);
        s.v = 0;
      }
    }
    this.shots = this.shots.filter((s) => {
      if (s.v && s.x > -0.8 && s.x < this.cols + 0.5) return true;
      this.pool.push(s);
      return false;
    });
    for (const e of [...this.enemies]) if (e.hp > 0) this.move(e);
    for (const e of this.enemies.filter((e) => e.hp <= 0)) {
      this.kills++;
      this.fx(e, 0xb4ee47, "", 49 + e.id);
      this.sound = "pop";
      if ([8, 25].includes(e.id) && !this.sprays.some((s) => s.l === e.l))
        for (let i = 0; i < 2; i++)
          this.spawn(e.id === 8 ? 0 : 1, e.l, e.x + i * 0.4);
    }
    this.enemies = this.enemies.filter((e) => e.hp > 0);
    this.plants = this.plants.filter((p) => {
      if (p.hp > 0) return true;
      this.fx(p, 0xffcc44, "", p.id);
      if (p.id === 19)
        this.enemies
          .filter((e) => near(e, p, 1))
          .forEach((e) => this.hurt(e, 85, 19));
      return false;
    });
    if (this.state !== "play" || this.mini === 13) return;
    if (this.reverse) {
      if (this.energy < 50 && !this.enemies.length) this.state = "lost";
      return;
    }
    if (
      !this.queue.length &&
      !this.enemies.length &&
      !Object.keys(this.boxes).length
    ) {
      this.state =
        this.c.mode === "Supervivencia" &&
        (this.c.difficulty === 2 || this.round < (this.c.difficulty ? 10 : 5))
          ? "break"
          : "won";
    }
  }
  buried(e: Unit) {
    return (e.id === 11 && e.x > 4) || (e.id === 12 && e.x > 2);
  }
  grow(p: Unit, lanes: Unit[][]) {
    const id = p.id,
      a = P[id],
      around = (n: number) =>
        this.plants.some((q) => q.id === n && near(q, p, 1));
    if (
      (p.wait -= dt * (around(31) ? 1.4 : 1) * (p.slow > 0 ? 0.5 : 1)) > 0 ||
      !a.rate
    )
      return;
    let targets = (
      [12, 25, 26, 27, 37, 38, 41, 44, 47].includes(id)
        ? this.enemies
        : lanes[p.l]
    ).filter(
      (e) =>
        e.hp > 0 &&
        near(e, p, id === 41 ? 20 : a.range) &&
        (!this.buried(e) || id === 36 || id === 32) &&
        (e.x >= p.x - 0.5 ||
          this.mini === 12 ||
          [26, 27, 32, 35, 37, 38, 47].includes(id)) &&
        (id !== 12 || Math.abs(e.l - p.l) <= 1) &&
        (id !== 44 || e.armor) &&
        (id !== 36 || this.buried(e)),
    );
    if (this.c.world === 4 && p.x < 3 && ![8, 13, 14, 34, 41].includes(id))
      targets = targets.filter((e) => e.x < 5);
    if (id === 10) targets.sort((a, b) => +B[b.id].fly - +B[a.id].fly);
    if (!targets.length && id >= 5 && ![18, 21, 34, 38, 48].includes(id))
      return;
    p.wait = a.rate;
    p.act = 0.28;
    p.count++;
    const d =
      a.damage *
      (around(45) ? 1.5 : 1) *
      (this.mini === 3 ? 2 : 1) *
      (id === 40 && this.water(p.l) ? 2 : 1);
    if (id < 5) {
      this.sun(
        p.x,
        p.l,
        [
          50,
          25,
          this.c.world === 1 ? 50 : 15,
          75,
          25 + 25 * this.plants.filter((q) => near(q, p, 2)).length,
        ][id],
      );
      if (id === 1 && p.count >= 4) p.hp = 0;
      if (id === 3 && this.c.world === 1)
        lanes[p.l].forEach((e) => this.hurt(e, 0, id));
    } else if ([18, 21, 48].includes(id)) {
      const hurt = this.plants
        .filter((q) => near(p, q, a.range) && q.hp < q.max)
        .sort((a, b) => a.hp - b.hp);
      for (const q of id === 21 ? hurt.slice(0, 1) : hurt)
        q.hp = Math.min(q.max, q.hp + 40);
    } else if ([26, 27, 30, 32, 34, 35, 36, 37, 38, 44, 47].includes(id)) {
      for (const e of [35, 44].includes(id) ? targets.slice(0, 1) : targets)
        this.hurt(e, d, id);
      if ([32, 34, 35, 38].includes(id)) {
        p.hp = 0;
        this.fx(p, 0xff6532);
      }
    } else {
      if (id === 9) p.hp = Math.min(p.max, p.hp + 6);
      const list =
        id === 12
          ? targets.filter(
              (e, i) => targets.findIndex((t) => t.l === e.l) === i,
            )
          : targets.slice(0, 1);
      for (const e of list)
        for (let j = 0; j < (id === 6 ? 2 : 1); j++) {
          const v = e.x < p.x - 0.1 ? -5 : 5;
          this.shots.push(
            Object.assign(this.pool.pop() ?? {}, {
              x: p.x - j * 0.36,
              l: e.l,
              id,
              d,
              v,
              to: e.x,
              start: p.x,
              lit: false,
              stun: id === 8 && p.count % 3 === 0,
            }),
          );
        }
    }
  }
  move(e: Unit) {
    const id = e.id,
      b = B[id];
    if (e.stop > 0) return;
    if (id >= 26 && e.phase < 3 && e.hp / e.max <= 1 - e.phase / 3) {
      e.phase++;
      this.msg(b.name + " · Fase " + e.phase);
      e.act = 0.7;
      this.fx(e, [0xf5712c, 0x99ccff, 0xff995d, 0xc582ff, 0xffdf00][id - 26]);
      this.spawn([2, 19, 22, 24, 12][id - 26], (e.l + e.phase) % this.rows);
      if (id === 28) e.armor += 140;
      if (id === 29) this.mist = 7;
      if (id === 27 || id === 29)
        this.plants.filter((p) => p.l === e.l).forEach((p) => (p.stop = 3));
      if (id === 30) this.energy = Math.max(0, this.energy - 50);
    }
    if (id === 18 && e.x < 3 && e.phase === 0) {
      e.phase = 1;
      e.act = 0.6;
      e.x -= 0.4;
    }
    if (id === 3 && e.age > 6 + e.phase * 9 && e.phase < 3) {
      this.spawn(0, e.l, e.x);
      e.phase++;
      e.act = 0.4;
    }
    e.wait -= dt;
    const p = this.plants.find(
      (p) =>
        contacts(e, p, [16, 17, 24].includes(id)) &&
        (!b.fly || p.id === 20 || p.x < 2) &&
        !this.buried(e),
    );
    if (p) {
      if (
        [14, 15, 23].includes(id) &&
        p.id !== 20 &&
        e.count < (id === 15 ? 2 : 1)
      ) {
        e.count++;
        e.x += e.dir * 1.25;
        e.act = 0.6;
        return;
      }
      if (e.wait <= 0) {
        e.act = 0.35;
        e.wait = 1;
        p.hp -=
          b.damage *
          ([6, 22].includes(id) && p.max > 400 ? 2 : 1) *
          (this.plants.some((q) => q.id === 22 && near(q, p, 1)) ? 0.55 : 1);
        p.hit = 0.2;
        if (p.id === 46) this.hurt(e, 28, 46);
        if (p.id === 33) e.l = (e.l + 1) % this.rows;
        if (id === 13) this.energy = Math.max(0, this.energy - 5);
        if ([9, 24].includes(id)) p.slow = 3;
        if (id === 20) e.hp = Math.min(e.max, e.hp + 12);
      }
      return;
    }
    e.x +=
      e.dir *
      b.speed *
      dt *
      (this.reverse ? 1.7 : 1) *
      (e.slow > 0 ? 0.43 : 1) *
      (this.mini === 4 || (this.challenge(2) && this.water(e.l)) ? 2 : 1) *
      ((id === 10 && e.hp < 90) || (id === 26 && e.phase > 1) ? 1.6 : 1) *
      (1 + this.c.lap * 0.15);
    if (this.mini === 11 && e.x < 4 && e.phase === 0) {
      e.phase++;
      e.l = (e.l + 2) % this.rows;
    }
    if (e.x < -0.55 || e.x > this.cols - 0.4) {
      if (this.reverse) {
        this.state = "won";
        return;
      }
      if (!this.guards[e.l]) this.state = "lost";
      else {
        this.guards[e.l]--;
        this.sprays.push({ x: -0.55, l: e.l });
        this.enemies.filter((a) => a.l === e.l).forEach((a) => (a.hp = 0));
        this.sound = "sun";
      }
    }
  }
}
