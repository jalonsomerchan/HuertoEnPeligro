import { frame } from "./atlas";
import {
  Application,
  Assets,
  Graphics,
  Rectangle,
  Sprite,
  Texture,
  Text,
} from "pixi.js";
import { Game, near, type Unit, type Point } from "./engine";
import { layout } from "./view";
import { bugs } from "./catalog";
export async function renderer(host: HTMLElement, g: Game) {
  const app = new Application();
  await app.init({
    width: 1,
    height: 1,
    resolution: Math.min(devicePixelRatio, 2),
    autoDensity: true,
    antialias: true,
    backgroundAlpha: 0,
    autoStart: false,
  });
  const [p, b, grass] = await Promise.all(
    ["plants", "bugs", "field"].map((n) =>
      Assets.load<Texture>("/" + n + ".webp"),
    ),
  );
  const atlas = Array.from({ length: 85 }, (_, i) => {
    const a = i < 49 ? p : b,
      { x, y, w, h } = frame(i);
    return new Texture({ source: a.source, frame: new Rectangle(x, y, w, h) });
  });
  host.append(app.canvas);
  const ground = app.stage.addChild(new Sprite(grass)),
    tiles = app.stage.addChild(new Graphics()),
    shadow = app.stage.addChild(new Graphics());
  const sprites: Sprite[] = [],
    texts: Text[] = [];
  const overlay = new Graphics();
  let w = 0,
    h = 0,
    vertical = false,
    m = layout(1, 1, g.rows, g.cols, false);
  function draw(
    selected: number,
    cursor: Point,
    animate: boolean,
    contrast: boolean,
  ) {
    const W = host.clientWidth,
      H = host.clientHeight,
      V = innerHeight > innerWidth;
    if (!W || !H) return;
    if (w !== W || h !== H || vertical !== V) {
      w = W;
      h = H;
      vertical = V;
      app.renderer.resize(w, h);
      m = layout(w, h, g.rows, g.cols, V);
      Object.assign(ground, {
        x: m.left,
        y: m.top,
        width: m.w,
        height: m.h,
        tint: [0xffffff, 0x6479bc, 0xc0ffcb, 0x92c9b9, 0xffcb81][g.c.world],
      });
    }
    const { size: s, width: dx, height: dy, pos } = m;
    let i = 0,
      j = 0;
    const t = animate ? g.time : 0;
    tiles.clear();
    shadow.clear();
    overlay.clear();
    function drawIcon(
      id: number,
      x: number,
      l: number,
      scale = 1,
      raise = 0,
      angle = 0,
      alpha = 1,
      tint = 0xffffff,
    ) {
      const sp = sprites[i] ?? (sprites[i] = app.stage.addChild(new Sprite()));
      i++;
      sp.texture = atlas[id];
      sp.anchor.set(0.5);
      const [X, Y] = pos(x, l);
      sp.position.set(X, Y - s * raise);
      sp.width = s * scale;
      sp.height = s * scale;
      sp.rotation = angle;
      sp.alpha = alpha;
      sp.tint = tint;
      sp.visible = true;
      return sp;
    }
    function label(str: string, x: number, y: number) {
      const a =
        texts[j] ??
        (texts[j] = new Text({
          style: {
            fontFamily: "Lilita One",
            fontSize: 26,
            fill: 0xffffff,
            stroke: { color: 0x493018, width: 5 },
          },
        }));
      j++;
      app.stage.addChild(a);
      a.visible = true;
      a.anchor.set(0.5);
      a.text = str;
      a.position.set(x, y);
      a.scale.set(s / 95);
    }
    for (let l = 0; l < g.rows; l++) {
      for (let x = -1; x < g.cols; x++) {
        const [X, Y] = pos(x, l),
          key = [l, x].join(),
          base = g.bases[key],
          valid = selected !== -1 && g.valid(selected, l, x),
          hover = cursor.l === l && cursor.x === x;
        const box = () =>
          tiles.roundRect(
            X - dx / 2 + 1,
            Y - dy / 2 + 1,
            dx - 2,
            dy - 2,
            s * 0.12,
          );
        box().fill({
          color:
            x < 0
              ? 0x673818
              : g.water(l)
                ? 0x139fde
                : g.c.world === 4 && x >= 3
                  ? 0x984338
                  : (l + x) % 2
                    ? 0x26570c
                    : 0xfff883,
          alpha: x < 0 || g.water(l) ? 0.67 : 0.19,
        });
        if (valid || hover)
          box().stroke({
            color: hover ? 0xffffff : contrast ? 0x0650ab : 0xffed66,
            width: hover ? 4 : 2,
            alpha: hover ? 1 : 0.72,
          });
        if (valid && hover && selected >= 0)
          drawIcon(selected + (g.reverse ? 49 : 0), x, l, 0.85, 0, 0, 0.53);
        if (base) drawIcon(base, x, l, 0.9);
        if (key in g.boxes)
          drawIcon(g.opened.includes(key) ? g.boxes[key] : 83, x, l, 0.86);
        if (g.c.world === 4 && x === 3) {
          if (vertical)
            tiles.moveTo(X - dx / 2, Y + dy / 2).lineTo(X + dx / 2, Y + dy / 2);
          else
            tiles.moveTo(X - dx / 2, Y - dy / 2).lineTo(X - dx / 2, Y + dy / 2);
          tiles.stroke({ color: 0x86451a, width: 6 });
        }
        if (g.water(l) && x >= 0)
          for (let i = 0; i < 2; i++)
            tiles
              .ellipse(
                X + dx * (i - 0.5) * 0.45,
                Y + dy * (i - 0.5) * 0.6,
                s * (0.09 + 0.02 * Math.sin(t + x)),
                s * 0.024,
              )
              .fill({ color: 0xceffff, alpha: 0.5 });
        if (g.mini === 11 && x === 4)
          tiles
            .ellipse(X, Y, dx * 0.32, dy * 0.24)
            .stroke({ color: 0x9939fa, width: 5 });
      }
      if (g.guards[l]) drawIcon(82, -1, l, 0.82);
    }
    // Se señala el carril de entrada con antelación sin cambiar el tamaño del campo.
    for (const q of g.queue) {
      if (q.time - g.time > 3) break;
      const [x, y] = pos(g.cols - 1, q.lane),
        d = s * 0.16;
      const pulse = 0.68 + 0.25 * Math.sin(t * 7);
      const points = vertical
        ? [x - d, y - d, x + d, y - d, x, y + d]
        : [x + d, y - d, x + d, y + d, x - d, y];
      overlay
        .poly(points)
        .fill({ color: contrast ? 0x13277d : 0xf3491b, alpha: pulse })
        .stroke({ width: 2, color: 0xfff6b8 });
    }
    const lit = (e: Point) =>
      g.plants.some((p) => p.id === 42 && near(p, e, 3));
    function entity(e: Unit, enemy: boolean) {
      const [X, Y] = pos(e.x, e.l),
        boss = enemy && e.id >= 26,
        walk = animate
          ? Math.sin(
              t * (enemy ? 6 + bugs[e.id].speed * 27 : 2.8 + (e.id % 4)) +
                e.l +
                e.x,
            )
          : 0,
        scale =
          (boss ? 1.26 : !enemy && g.mini === 3 ? 1.1 : 0.88) *
          (animate ? Math.min(1, 0.4 + e.age * 4) : 1);
      shadow
        .ellipse(X, Y + s * 0.31, s * 0.35, s * 0.105)
        .fill({ color: 0x25350d, alpha: 0.3 });
      if (
        enemy &&
        ((g.mini === 5 && !lit(e)) ||
          g.buried(e) ||
          (g.bases[[e.l, Math.round(e.x)].join()] === 84 && !lit(e)))
      )
        return;
      const jump =
        enemy && bugs[e.id].fly
          ? 0.18
          : enemy && [14, 15, 23].includes(e.id) && e.act > 0
            ? 0.36
            : 0;
      const sp = drawIcon(
        e.id + (enemy ? 49 : 0),
        e.x,
        e.l,
        scale,
        jump + Math.abs(walk) * 0.045 + (e.act > 0 ? 0.08 : 0),
        walk * (enemy ? 0.09 : 0.046) +
          (e.act > 0 ? 0.16 : 0) +
          (vertical ? (enemy ? -0.38 : -0.22) : 0),
        1,
        e.hit > 0
          ? 0xff7357
          : e.stop > 0 || e.slow > 0
            ? 0x80eaff
            : e.hp < e.max * 0.33
              ? 0xd4b387
              : 0xffffff,
      );
      sp.height *= 1 + walk * 0.04 + (e.act > 0 ? 0.1 : 0);
      if (animate && e.act > 0) {
        const lunge = (enemy ? e.dir : 1) * s * 0.13 * Math.sin(e.act * 8);
        if (vertical) sp.y -= lunge;
        else sp.x += lunge;
        if (!enemy && e.id < 5)
          shadow
            .circle(X, Y, s * (0.42 + e.act * 0.6))
            .fill({ color: 0xffe851, alpha: 0.5 });
        if (enemy && [16, 17, 24].includes(e.id)) {
          const [a, b] = pos(e.x + e.dir * (0.35 - e.act) * 6, e.l);
          overlay
            .circle(a, b, s * 0.09)
            .fill(e.id === 24 ? 0xffffff : 0xc2f147);
        }
      }
      if (enemy && e.dir > 0) sp.scale.x *= -1;
      if (e.armor) {
        overlay
          .arc(X, Y, s * 0.44, Math.PI * 0.77, Math.PI * 1.83)
          .stroke({ color: 0xb8edff, width: 3, alpha: 0.85 });
      }
      if (e.poison > 0)
        overlay.circle(X + s * 0.28, Y - s * 0.24, s * 0.08).fill(0xa439dc);
      if (e.hp < e.max || e.armor || boss) {
        overlay
          .roundRect(X - s * 0.33, Y - s * 0.45, s * 0.66, 6, 3)
          .fill(0x48251b)
          .roundRect(
            X - s * 0.32,
            Y - s * 0.45 + 1,
            s * 0.64 * Math.max(0.01, e.hp / e.max),
            4,
            2,
          )
          .fill(e.armor ? 0x9fe0ff : enemy ? 0xff6353 : 0x9ff433);
      }
    }
    g.plants.forEach((e) => entity(e, false));
    g.enemies.forEach((e) => entity(e, true));
    for (const a of g.sprays)
      drawIcon(g.mini === 7 ? 17 : 82, a.x, a.l, 1, 0, t * 6);
    for (const q of g.shots) {
      let [x, y] = pos(q.x, q.l);
      if ([8, 13, 14].includes(q.id)) {
        const arc =
          Math.sin((Math.PI * (q.x - q.start)) / (q.to - q.start || 1)) *
          s *
          0.68;
        if (vertical) x += arc;
        else y -= arc;
      }
      overlay
        .circle(x, y, s * ([13, 14].includes(q.id) ? 0.17 : 0.095))
        .fill(
          q.lit
            ? 0xff6037
            : [24, 14].includes(q.id)
              ? 0x50ebff
              : q.id === 13
                ? 0x78b513
                : q.id === 11
                  ? 0x9f4ab3
                  : 0xffe041,
        )
        .stroke({ color: 0x734311, width: 2 });
    }
    if (g.c.world === 3)
      for (let l = 0; l < g.rows; l++)
        for (let x = g.mist > 0 ? 1 : g.challenge(3) ? 2 : 5; x < g.cols; x++)
          if (!lit({ x, l })) {
            const [X, Y] = pos(x, l);
            overlay
              .roundRect(X - dx / 2, Y - dy / 2, dx, dy, 4)
              .fill({ color: 0xd9e4f2, alpha: 0.76 });
            for (let n = 0; n < 3; n++)
              overlay
                .ellipse(
                  X + dx * 0.27 * Math.cos(n * 2 + t * 0.9 + x),
                  Y + dy * 0.3 * Math.sin(n * 2 + t * 0.6 + l),
                  dx * 0.33,
                  dy * 0.28,
                )
                .fill({ color: 0xf0faff, alpha: 0.38 });
          }
    for (const a of g.suns)
      drawIcon(
        80,
        a.x,
        a.l,
        0.72 + 0.04 * Math.sin(t * 5),
        0.05,
        t * 0.3,
        a.ttl < 2 ? 0.65 : 1,
      );
    for (const f of g.effects) {
      const [x, y] = pos(f.x, f.l),
        r = (0.5 - f.t) * s;
      if (animate && f.sprite >= 0)
        drawIcon(f.sprite, f.x, f.l, 1.7 * f.t, r / s, f.t * 6, f.t * 2);
      if (animate)
        for (let n = 0; n < 7; n++)
          overlay
            .circle(
              x + Math.sin((n * 6.28) / 7) * r,
              y + Math.cos((n * 6.28) / 7) * r,
              s * f.t * 0.12,
            )
            .fill(f.color);
      if (f.label) label(f.label, x, y - r - s * 0.22);
    }
    for (; i < sprites.length; i++) sprites[i].visible = false;
    for (; j < texts.length; j++) texts[j].visible = false;
    app.stage.addChild(overlay);
    app.render();
  }
  return {
    draw,
    cell: (x: number, y: number) => m.cell(x, y),
    destroy: () => app.destroy(true, { children: true }),
  };
}
