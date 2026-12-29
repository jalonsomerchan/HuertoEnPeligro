import { frame } from "./atlas";
import {
  useEffect,
  useRef,
  useState,
  useEffectEvent,
  useCallback,
} from "react";
import {
  Pause,
  Shovel,
  Play,
  RotateCcw,
  House,
  Flag,
  FastForward,
  Trash2,
} from "lucide-react";
import type { renderer } from "./renderer";

import { dt, Game } from "./engine";
import { save, sound, useStore, finish, unlocked } from "./store";
import { plants, bugs, worlds } from "./catalog";
export function Icon({
  id,
  size = 64,
}: {
  id: number;
  size?: number | string;
}) {
  const n = id < 49 ? 7 : 6,
    { x, y, w, h } = frame(id);
  return (
    <i
      className="sprite"
      style={{
        width: size,
        height: size,
        backgroundImage: "url(/" + (n === 7 ? "plants" : "bugs") + ".webp)",
        backgroundSize: 125400 / w + "% " + 125400 / h + "%",
        backgroundPosition:
          (x * 100) / (1254 - w) + "% " + (y * 100) / (1254 - h) + "%",
      }}
    />
  );
}
export function Board({
  g,
  exit,
  restart,
  between,
  next,
}: {
  g: Game;
  exit: () => void;
  restart: () => void;
  between: () => void;
  next: () => void;
}) {
  const host = useRef<HTMLDivElement>(null),
    ctl = useRef({ paused: "", id: -1, point: { x: -5, l: -5 }, speed: 1 });
  const [hud, display] = useState({ paused: "", id: -1, speed: 1 });
  const nextRound = useEffectEvent(between);
  const refresh = useCallback(() => {
    const { paused, id, speed } = ctl.current;
    display({ paused, id, speed });
  }, []);
  const p = useStore((s) => s.profile),
    [failed, setFailed] = useState(false);
  const pause = useCallback(
    (v: string) => {
      ctl.current.paused = v;
      refresh();
    },
    [refresh],
  );
  useEffect(() => {
    const c = ctl.current;
    let alive = true,
      frame = 0,
      last = 0,
      acc = 0,
      ui = 0,
      checkpoint = 0;
    let view: Awaited<ReturnType<typeof renderer>> | undefined;
    const act = () => {
      const { x, l } = c.point;
      const i = g.suns.findIndex((s) => s.x === x && s.l === l);
      if (i >= 0) g.collect(i);
      else if (g.play(c.id, l, x)) {
        if (c.id !== -2 && g.mini !== 7 && !g.reverse) c.id = -1;
      }
      refresh();
    };
    function pointer(e: PointerEvent) {
      const r = host.current!.getBoundingClientRect();
      if (
        !view ||
        c.paused ||
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      )
        return;
      c.point = view.cell(e.clientX - r.left, e.clientY - r.top);
      if (e.type === "pointerup" && e.button === 0) act();
    }
    function key(e: KeyboardEvent) {
      if (g.state !== "play") return;
      if (e.key === "Escape") {
        pause(c.paused ? "" : "Pausa");
        return;
      }
      if (c.paused) return;
      const v = innerHeight > innerWidth;
      const dir = ["ArrowLeft", "ArrowUp", "ArrowRight", "ArrowDown"].indexOf(
        e.key,
      );
      if (dir >= 0) {
        const a = [-1, 0, 1, 0][dir],
          b = [0, -1, 0, 1][dir];
        c.point = {
          x: Math.max(0, Math.min(g.cols - 1, c.point.x + (v ? -b : a))),
          l: Math.max(0, Math.min(g.rows - 1, c.point.l + (v ? a : b))),
        };
      } else if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        act();
      } else if (e.key === "s") c.id = -2;
      else if (e.key === "q" || e.key === "e")
        c.id =
          g.deck[
            (g.deck.indexOf(c.id) + (e.key === "q" ? -1 : 1) + g.deck.length) %
              g.deck.length
          ] ?? -1;
      else if (g.deck[+e.key - 1] !== undefined) c.id = g.deck[+e.key - 1];
      refresh();
    }
    function hide() {
      if (document.hidden && g.state === "play") {
        pause("Pausa");
        save();
      }
    }
    function loop(now: number) {
      if (!alive || !view) return;
      if (!c.paused) {
        if (last) acc += Math.min(0.25, (now - last) / 1000) * c.speed;
        while (acc >= dt && g.state === "play") {
          g.tick();
          acc -= dt;
        }
        if (g.sound) {
          sound(g.sound);
          g.sound = "";
        }
        if (now - ui > 95) {
          refresh();
          ui = now;
        }
        if (g.state === "break") {
          save();
          nextRound();
          return;
        }
        if (g.state !== "play") {
          finish(g);
          if (g.state === "won" && p.animate)
            import("canvas-confetti").then(({ default: confetti }) =>
              confetti({
                particleCount: 95,
                spread: 90,
                origin: { y: 0.63 },
                colors: ["#ffd633", "#76c92f", "#ff6329"],
                disableForReducedMotion: true,
              }),
            );
          pause(g.state === "won" ? "¡Victoria!" : "Huerto invadido");
        } else if (now - checkpoint > 2500) {
          checkpoint = now;
          save();
        }
      }
      view.draw(c.id, c.point, p.animate, p.contrast);
      last = now;
      frame = requestAnimationFrame(loop);
    }
    import("./renderer")
      .then(({ renderer }) => renderer(host.current!, g))
      .then((r) => {
        if (!alive) {
          r.destroy();
          return;
        }
        view = r;
        frame = requestAnimationFrame(loop);
      })
      .catch((err) => {
        console.error(err);
        setFailed(true);
      });
    window.addEventListener("keydown", key);
    window.addEventListener("pointermove", pointer);
    window.addEventListener("pointerup", pointer);
    document.addEventListener("visibilitychange", hide);
    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      view?.destroy();
      window.removeEventListener("keydown", key);
      window.removeEventListener("pointermove", pointer);
      window.removeEventListener("pointerup", pointer);
      document.removeEventListener("visibilitychange", hide);
    };
  }, [g, p.animate, p.contrast, pause, refresh]);
  const boss = g.enemies.find((e) => e.id >= 26);
  const reward = unlocked(p).at(-1)!;
  const won = g.state === "won",
    ended = won || g.state === "lost",
    pair = g.mini === 8,
    clock = pair || g.mini === 13;
  const tutorial = g.c.mode === "Campaña" && g.c.level <= 2;
  const msg =
    g.until > g.time
      ? g.alert
      : tutorial && !g.seeds
        ? hud.id < 0
          ? "Elige una semilla"
          : "Toca una casilla iluminada"
        : tutorial && g.suns.length && !g.harvest
          ? "Toca el sol para recoger energía"
          : tutorial && g.c.level === 2 && !g.plants.some((p) => p.id === 0)
            ? "Planta un girasol para generar energía"
            : tutorial &&
                g.wave === 1 &&
                g.enemies.length &&
                !g.plants.some((p) => p.id === 5 && p.l === g.enemies[0].l)
              ? "Pon un tomate en el carril de la hormiga"
              : "";
  return (
    <main
      className="battle"
      data-world={g.c.world}
      style={{ "--world": g.c.world * 25 + "%" } as React.CSSProperties}
    >
      <header>
        <span>
          {boss ? bugs[boss.id].name : worlds[g.c.world]} ·{" "}
          {boss ? Math.ceil(boss.hp) : g.c.level}
        </span>
        <b>
          <Icon id={g.reverse ? 81 : 80} size={32} />
          {g.energy}
        </b>
        <span>
          <Flag size={19} />
          {clock
            ? Math.ceil((pair ? 70 : 60) - g.time) + " s"
            : g.reverse
              ? "Infiltración"
              : g.pots
                ? "Macetas " + Object.keys(g.boxes).length
                : g.c.mode === "Supervivencia"
                  ? "Ronda " + g.round
                  : g.wave
                    ? "Oleada " + g.wave
                    : "Inicio en " + Math.max(0, Math.ceil(6 - g.time))}
          {clock
            ? !pair && g.harvest + "/15"
            : !g.reverse &&
              !g.pots && (
                <progress max={g.total} value={g.total - g.queue.length} />
              )}
        </span>
        <button
          onClick={() => {
            ctl.current.speed = hud.speed === 1 ? 2 : 1;
            refresh();
          }}
          aria-label="Velocidad"
        >
          <FastForward />
          {hud.speed}×
        </button>
        <button
          aria-label="Pausa"
          onClick={() => {
            save();
            pause("Pausa");
          }}
        >
          <Pause />
        </button>
      </header>
      {!pair && (
        <div className="tray">
          <div>
            {g.deck.map((id, i) => (
              <button
                key={i}
                title={(g.reverse ? bugs : plants)[id].name}
                className={hud.id === id ? "selected" : ""}
                disabled={g.cool[id] > 0 || g.cost(id) > g.energy}
                onPointerDown={() => {
                  ctl.current.id = id;
                  refresh();
                }}
                onClick={(e) => {
                  if (!e.detail) {
                    ctl.current.id = id;
                    refresh();
                  }
                }}
              >
                <Icon id={id + (g.reverse ? 49 : 0)} size="100%" />
                <small>
                  {g.cool[id] > 0 ? Math.ceil(g.cool[id]) + "s" : g.cost(id)}
                </small>
                {g.cool[id] > 0 && (
                  <em
                    style={{ height: (100 * g.cool[id]) / plants[id].cd + "%" }}
                  />
                )}
              </button>
            ))}
          </div>
          {!g.reverse && g.mini !== 17 && (
            <button
              aria-label="Pala"
              className={hud.id === -2 ? "selected" : ""}
              onClick={() => {
                ctl.current.id = -2;
                refresh();
              }}
            >
              <Shovel />
            </button>
          )}
          {g.belt && (
            <button
              aria-label="Descartar primera"
              onClick={() => g.deck.shift()}
            >
              <Trash2 />
            </button>
          )}
        </div>
      )}
      <div className="field" ref={host} />
      {msg && <aside>{msg}</aside>}
      {(hud.paused || failed) && (
        <div className="shade">
          <section className="dialog">
            <h1>{failed ? "No se pudo iniciar WebGL" : hud.paused}</h1>
            {ended ? (
              <>
                {won && g.c.mode === "Campaña" && (
                  <div>
                    <Icon id={reward} size={69} />
                    <h3>Disponible · {plants[reward].name}</h3>
                  </div>
                )}
                <p>
                  {g.kills} plagas · +{won ? 50 + g.kills * 2 : g.kills} monedas
                </p>
                {won &&
                  ((g.c.mode === "Campaña" && g.c.level < 50) ||
                    (g.c.mode === "Puzles" && g.c.difficulty === 2)) && (
                    <button className="green" onClick={next}>
                      Continuar
                    </button>
                  )}
                <button onClick={restart}>Repetir</button>
                <button onClick={exit}>Inicio</button>
              </>
            ) : failed ? (
              <button onClick={exit}>Inicio</button>
            ) : hud.paused === "Pausa" ? (
              <>
                <button className="green" onClick={() => pause("")}>
                  <Play />
                  Reanudar
                </button>
                <button onClick={() => pause("¿Reiniciar?")}>
                  <RotateCcw />
                  Reiniciar
                </button>
                <button onClick={() => pause("¿Abandonar?")}>
                  <House />
                  Abandonar
                </button>
              </>
            ) : (
              <>
                <button onClick={hud.paused === "¿Reiniciar?" ? restart : exit}>
                  Confirmar
                </button>
                <button
                  onClick={() => {
                    save();
                    pause("Pausa");
                  }}
                >
                  Cancelar
                </button>
              </>
            )}
          </section>
        </div>
      )}
    </main>
  );
}
