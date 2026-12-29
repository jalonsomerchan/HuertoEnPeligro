import { Howler } from "howler";
import { useEffect, useState } from "react";
import { LazyMotion, domAnimation } from "motion/react";
import * as motion from "motion/react-m";
import {
  Settings,
  Volume2,
  VolumeX,
  ChevronLeft,
  BookOpen,
  Trophy,
  Sprout,
  Store,
  Play,
  Gamepad2,
  Lock,
  Check,
  Sun,
  Heart,
  Swords,
  Droplets,
  Star,
  Infinity as Endless,
  Shield,
  Map,
  Puzzle,
  Flower2,
} from "lucide-react";
import { Game, shuffle } from "./engine";
import { plants, bugs, worlds, terrain, games, rules } from "./catalog";
import { plan, type Mode, type Config } from "./waves";
import { change, save, music, useStore, unlocked, sound } from "./store";
import { Board, Icon } from "./Board";
const nav = [
  ["Huerto", Sprout],
  ["Tienda", Store],
  ["Enciclopedia", BookOpen],
  ["Logros", Trophy],
] as const;
const modes = ["Campaña", "Supervivencia", "Puzles", "Minijuegos"] as const;
const offers = [
  "Una ranura extra",
  "Otra ranura extra",
  "Recarga un 20 % más rápida",
  "25 % más de vida vegetal",
  "Aspersores de doble uso",
  "Flores decorativas",
];
const price = [100, 180, 200, 250, 350, 80];
const range = (n: number) => Array.from({ length: n }, (_, i) => i);
const initial: Config = {
  mode: "Campaña",
  world: 0,
  level: 1,
  difficulty: 0,
  lap: 0,
};
function controls() {
  let request = 0,
    last = "";
  const poll = () => {
    const pad = navigator.getGamepads?.().find(Boolean);
    const key = pad
      ? [
          "Enter",
          "Escape",
          "s",
          "",
          "q",
          "e",
          "",
          "",
          "",
          "Escape",
          "",
          "",
          "ArrowUp",
          "ArrowDown",
          "ArrowLeft",
          "ArrowRight",
        ][pad.buttons.findIndex((b) => b.pressed)]
      : "";
    if (key && key !== last) {
      if (document.querySelector(".field") && !document.querySelector(".shade"))
        window.dispatchEvent(new KeyboardEvent("keydown", { key }));
      else if (key === "Enter") {
        const active = document.activeElement;
        const action =
          active instanceof HTMLButtonElement
            ? active
            : document.querySelector<HTMLButtonElement>(
                ".dialog button,.big,.panel button:not(:disabled)",
              );
        action?.click();
      } else if (key === "Escape")
        document
          .querySelector<HTMLButtonElement>(".back,.dialog button")
          ?.click();
      else {
        const a = Array.from(
          document.querySelectorAll<HTMLButtonElement>(
            document.querySelector(".dialog")
              ? ".dialog button:not(:disabled)"
              : "button:not(:disabled)",
          ),
        );
        a[
          (a.indexOf(document.activeElement as HTMLButtonElement) +
            a.length +
            (["ArrowLeft", "ArrowUp"].includes(key) ? -1 : 1)) %
            a.length
        ]?.focus();
      }
    }
    last = key;
    request = requestAnimationFrame(poll);
  };
  poll();
  return () => cancelAnimationFrame(request);
}
export default function App() {
  const { profile: p, game, ready, error } = useStore();
  const [page, go] = useState("Inicio"),
    [c, set] = useState(initial),
    [deck, pick] = useState<number[]>([]),
    [forced, force] = useState<number[]>([]),
    [detail, show] = useState(5),
    [battle, run] = useState<Game | null>(null);
  const [muted, mute] = useState(false);
  useEffect(() => {
    const wake = () => {
      if (!music.playing()) music.play();
    };
    document.addEventListener("pointerdown", wake, { once: true });
    document.addEventListener("keydown", wake, { once: true });
    const stop = controls();
    return () => {
      stop();
      document.removeEventListener("pointerdown", wake);
      document.removeEventListener("keydown", wake);
    };
  }, []);
  const slots = 5 + Number(p.up.includes(0)) + Number(p.up.includes(1)),
    story = c.mode === "Campaña",
    available = story ? unlocked(p) : range(49);
  function mode(m: Mode) {
    set({ ...initial, mode: m, lap: m === "Campaña" ? p.lap : 0 });
    go(m);
  }
  function prepare(config: Config) {
    set(config);
    const ids = config.mode === "Campaña" ? unlocked(p) : range(49);
    const fixed = config.lap
      ? shuffle(
          ids.filter(
            (id) =>
              (id !== 39 || [2, 3].includes(config.world)) &&
              (id !== 43 || config.world === 4),
          ),
        ).slice(0, 2)
      : [];
    force(fixed);
    const pref = [
      [5, 0, 17, 32, 24],
      [2, 5, 8, 17, 0],
      [40, 39, 5, 0, 13],
      [42, 40, 5, 0, 39],
      [8, 43, 13, 0, 17],
    ][config.world];
    pick(
      [...new Set([...fixed, ...pref, ...ids])]
        .filter((i) => ids.includes(i))
        .slice(0, slots),
    );
    show(pref[0]);
    go("Preparación");
  }
  const special =
    c.mode === "Puzles" ||
    (story && c.level % 10 === 0) ||
    (c.mode === "Minijuegos" && [1, 7, 8].includes(c.level));
  function launch(config = c) {
    const g = new Game(config, deck, p.up);
    if (game?.state === "break" && page === "Cambio de semillas") {
      g.round = game.round + 1;
      g.queue = plan(config, g.round);
      g.total = g.queue.length;
      g.plants = game.plants;
      g.cool = game.cool;
      g.enemies = [];
      g.bases = game.bases;
      g.guards = game.guards;
      g.energy = game.energy + 125;
      g.kills = game.kills;
      g.seen = game.seen;
    }
    save(p, g);
    run(g);
    go("Juego");
  }
  function resume() {
    if (!game) return;
    set(game.c);
    pick(game.deck);
    if (game.state === "break") go("Cambio de semillas");
    else {
      run(game);
      go("Juego");
    }
  }
  function exit() {
    save(p, null);
    run(null);
    go("Inicio");
  }
  const back =
    page === "Niveles"
      ? "Campaña"
      : page === "Preparación"
        ? story
          ? "Niveles"
          : c.mode
        : page === "Cambio de semillas"
          ? "Inicio"
          : modes.slice(1).some((m) => m === page)
            ? "Modos"
            : "Inicio";
  const opponents = [
    ...new Set(
      plan(c, (game?.round ?? 0) + (page === "Cambio de semillas" ? 1 : 0))
        .map((q) => q.id)
        .concat(c.world === 1 ? [8] : []),
    ),
  ];
  const worldsView = worlds.map((w, i) => (
    <button
      className="scene"
      key={w}
      disabled={story && !p.cleared.includes(i * 10) && i > 0}
      style={{ backgroundPosition: "center " + i * 25 + "%" }}
      onClick={() => {
        const config = { ...c, world: i, level: i * 10 + 1 };
        if (story) {
          set(config);
          go("Niveles");
        } else prepare(config);
      }}
    >
      <span>{w}</span>
      {story && (
        <small>
          {p.cleared.filter((n) => Math.ceil(n / 10) === i + 1).length}/10
        </small>
      )}
    </button>
  ));
  const a = plants[detail],
    b = bugs[detail - 49];
  const limitation =
    a &&
    (a.id === 39
      ? "Solo en agua"
      : a.id === 43
        ? "Solo en terrazas"
        : a.id < 5
          ? "Necesita protección"
          : a.range === 0
            ? "Sin ataque a distancia"
            : a.range <= 3
              ? "Alcance corto"
              : a.rate >= 2
                ? "Recuperación lenta"
                : "Vulnerable al cuerpo a cuerpo");
  const info = a ? (
    <>
      <Icon id={detail} size={86} />
      <div>
        <h3>{a.name}</h3>
        {a.info} · {limitation}
        <p>
          <Sun />
          {a.cost} <Heart />
          {a.hp} <Swords />
          {a.damage} · Alcance {a.range} · Acción {a.rate}s · Recarga {a.cd}s
        </p>
      </div>
    </>
  ) : (
    <>
      <Icon id={detail} size={86} />
      <div>
        <h3>{b.name}</h3>
        {b.info} · Contraataque recomendado con {b.counter.toLowerCase()}
        <p>
          <Heart />
          {b.hp} <Swords />
          {b.damage} · Velocidad {b.speed} · Coraza {b.armor}
        </p>
      </div>
    </>
  );
  if (!ready) return <div className="home" />;
  if (battle)
    return (
      <Board
        key={JSON.stringify(battle.c) + battle.round}
        g={battle}
        restart={() => {
          save(p, null);
          run(null);
          prepare(c);
        }}
        exit={exit}
        between={() => {
          run(null);
          go("Cambio de semillas");
        }}
        next={() => {
          run(null);
          const n = story
            ? c.level + 1
            : (c.level % 10) + 1 + (c.level > 10 ? 10 : 0);
          prepare({
            ...c,
            level: n,
            world: story ? Math.floor((n - 1) / 10) : 0,
            round: (c.round || 1) + 1,
          });
        }}
      />
    );
  const desc =
    c.mode === "Minijuegos"
      ? rules[c.level - 1]
      : c.mode === "Puzles"
        ? c.level <= 10
          ? "Abre todas las macetas. Planta gratis las semillas que encuentres y elimina a las plagas."
          : "Elige una plaga y toca un carril. Una debe cruzar el huerto antes de agotar tu ejército."
        : terrain[c.world] +
          (story && c.level % 10 === 5
            ? " " +
              [
                "Reserva fija de 1200 soles.",
                "Las rocas esconden refuerzos.",
                "Corriente rápida en los canales.",
                "Niebla densa desde el inicio.",
                "Sin aspersores.",
              ][c.world]
            : "");
  const title =
    page === "Niveles"
      ? worlds[c.world]
      : page === "Preparación"
        ? story
          ? worlds[c.world] + " · " + (((c.level - 1) % 10) + 1)
          : c.mode === "Minijuegos"
            ? games[c.level - 1]
            : c.mode
        : page === "Huerto"
          ? "Huerto tranquilo"
          : page;
  return (
    <div
      className={
        "home" + (!p.animate ? " still" : "") + (p.contrast ? " contrast" : "")
      }
    >
      {error && <aside>No se pudo guardar en este navegador</aside>}
      {page === "Inicio" ? (
        <>
          <div className="tools">
            <button className="money" onClick={() => go("Tienda")}>
              <Icon id={81} size={39} />
              {p.coins}
            </button>
            <button
              aria-label="Sonido"
              onClick={() => {
                Howler.mute(!muted);
                mute(!muted);
              }}
            >
              {muted ? <VolumeX /> : <Volume2 />}
            </button>
            <button aria-label="Ajustes" onClick={() => go("Ajustes")}>
              <Settings />
            </button>
          </div>
          <div className="hero">
            <img className="logo" src="/logo.webp" alt="Huerto en peligro" />
            <button
              className="big green"
              onClick={() => (game ? resume() : mode("Campaña"))}
            >
              <Play fill="currentColor" />
              {game ? "Continuar" : "Campaña"}
            </button>
            <button className="more" onClick={() => go("Modos")}>
              <Gamepad2 />
              Más modos
            </button>
          </div>
          <nav>
            {nav.map(([name, I]) => (
              <button
                key={name}
                onClick={() => {
                  show(5);
                  go(name);
                }}
              >
                <I />
                {name}
              </button>
            ))}
          </nav>
        </>
      ) : (
        <div className="shade">
          <LazyMotion features={domAnimation}>
            <motion.section
              className="panel"
              key={page}
              initial={{ opacity: 0, y: p.animate ? 20 : 0 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="heading">
                <button
                  aria-label="Volver"
                  className="back"
                  onClick={() => go(back)}
                >
                  <ChevronLeft />
                </button>
                <h1>{title}</h1>
                <b>
                  <Icon id={81} size={32} />
                  {p.coins}
                </b>
              </div>
              <article>
                {page === "Modos" && (
                  <div className="grid modes">
                    {modes.map((m, i) => {
                      const I = [Map, Shield, Puzzle, Gamepad2][i];
                      return (
                        <button key={m} onClick={() => mode(m)}>
                          <I />
                          {m}
                        </button>
                      );
                    })}
                  </div>
                )}
                {page === "Campaña" && (
                  <>
                    {p.cleared.length === 50 && (
                      <button
                        className="green"
                        onClick={() => {
                          change({ lap: p.lap + 1, cleared: [] });
                          mode("Campaña");
                          set({ ...c, lap: p.lap + 1 });
                        }}
                      >
                        Nueva vuelta · Dos semillas al azar
                      </button>
                    )}
                    {worldsView}
                  </>
                )}
                {page === "Niveles" && (
                  <div className="grid levels">
                    {range(10).map((i) => {
                      const n = c.world * 10 + i + 1;
                      return (
                        <button
                          key={n}
                          disabled={n !== 1 && !p.cleared.includes(n - 1)}
                          onClick={() => prepare({ ...c, level: n })}
                        >
                          {p.cleared.includes(n) ? (
                            <Check />
                          ) : n !== 1 && !p.cleared.includes(n - 1) ? (
                            <Lock />
                          ) : i === 9 ? (
                            <Icon id={75 + c.world} size={38} />
                          ) : i === 4 ? (
                            <Star />
                          ) : null}
                          {i + 1}
                        </button>
                      );
                    })}
                  </div>
                )}
                {page === "Supervivencia" && (
                  <>
                    <div className="row">
                      {["Normal · 5", "Difícil · 10", "Infinita"].map(
                        (m, i) => (
                          <button
                            key={m}
                            className={c.difficulty === i ? "green" : ""}
                            onClick={() => set({ ...c, difficulty: i })}
                          >
                            {m}
                          </button>
                        ),
                      )}
                    </div>
                    {worldsView}
                  </>
                )}
                {page === "Minijuegos" && (
                  <div className="grid modes">
                    {games.map((m, i) => (
                      <button
                        key={m}
                        onClick={() => prepare({ ...c, level: i + 1 })}
                      >
                        <Icon
                          id={
                            [
                              6, 0, 13, 50, 68, 17, 17, 9, 20, 24, 31, 12, 1,
                              75, 82, 80, 19, 66, 79, 81,
                            ][i]
                          }
                          size={46}
                        />
                        {m}
                      </button>
                    ))}
                  </div>
                )}
                {page === "Puzles" &&
                  ["Macetas misteriosas", "Ataque inverso"].map((n, j) => (
                    <div key={n}>
                      <h2>{n}</h2>
                      <div className="grid levels">
                        {range(11).map((i) => (
                          <button
                            key={i}
                            onClick={() =>
                              prepare({
                                ...c,
                                level: 10 * j + 1 + (i % 10),
                                difficulty: i === 10 ? 2 : 0,
                              })
                            }
                          >
                            {i === 10 ? <Endless /> : i + 1}
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                {["Cambio de semillas", "Preparación"].includes(page) && (
                  <>
                    <p>
                      {desc}{" "}
                      {story && special
                        ? "La cinta entrega semillas gratis. Derrota al jefe."
                        : ""}
                    </p>
                    {c.mode !== "Puzles" &&
                      !(
                        c.mode === "Minijuegos" && [8, 13].includes(c.level)
                      ) && (
                        <div className="row">
                          Plagas{" "}
                          {opponents.map((id) => (
                            <button
                              key={id}
                              title={bugs[id].name}
                              className="plain"
                              onClick={() => show(id + 49)}
                            >
                              <Icon id={id + 49} size={48} />
                            </button>
                          ))}
                        </div>
                      )}
                    {!special && (
                      <>
                        <div className="info">{info}</div>
                        <h3>
                          Semillas · {deck.length}/{slots}
                        </h3>
                        {deck.length === slots && available.length > slots && (
                          <p>Quita una semilla marcada para hacer sitio.</p>
                        )}
                        <div className="seeds">
                          {available.map((id) => (
                            <button
                              key={id}
                              aria-label={plants[id].name}
                              className={deck.includes(id) ? "selected" : ""}
                              onClick={() => {
                                show(id);
                                if (!forced.includes(id))
                                  pick(
                                    deck.includes(id)
                                      ? deck.filter((n) => n !== id)
                                      : deck.length < slots
                                        ? [...deck, id]
                                        : deck,
                                  );
                              }}
                            >
                              <Icon id={id} size={51} />
                              <small>
                                {forced.includes(id) ? "Fija" : plants[id].cost}
                              </small>
                            </button>
                          ))}
                        </div>
                      </>
                    )}
                    {special && b && <div className="info">{info}</div>}
                    <footer>
                      <button
                        className="green"
                        disabled={!special && !deck.length}
                        onClick={() => {
                          if (
                            game &&
                            page !== "Cambio de semillas" &&
                            !confirm("¿Sustituir la partida guardada?")
                          )
                            return;
                          launch();
                        }}
                      >
                        <Play />
                        Jugar
                      </button>
                    </footer>
                  </>
                )}
                {page === "Tienda" &&
                  offers.map((name, i) => (
                    <div className="item" key={name}>
                      <Icon id={[5, 6, 9, 21, 82, 45][i]} size={52} />
                      {name}
                      <button
                        disabled={p.coins < price[i] || p.up.includes(i)}
                        onClick={() => {
                          sound("sun");
                          change({
                            coins: p.coins - price[i],
                            up: [...p.up, i],
                          });
                        }}
                      >
                        {p.up.includes(i) ? (
                          <Check />
                        ) : (
                          <>
                            <Icon id={81} size={22} />
                            {price[i]}
                          </>
                        )}
                      </button>
                    </div>
                  ))}
                {page === "Huerto" && (
                  <>
                    <p>
                      Riega cada planta tres veces para cosechar 10 monedas.
                    </p>
                    <div
                      className={
                        "grid garden" + (p.up.includes(5) ? " bloom" : "")
                      }
                    >
                      {p.garden.map((id) => (
                        <button
                          key={id}
                          onClick={() => {
                            const v = ((p.water[id] || 0) + 1) % 3;
                            change({
                              water: { ...p.water, [id]: v },
                              coins: p.coins + (v ? 0 : 10),
                            });
                            sound(v ? "plant" : "sun");
                          }}
                        >
                          {p.up.includes(5) && <Flower2 />}
                          <Icon id={id} size={66 + (p.water[id] || 0) * 11} />
                          {plants[id].name}
                          <span>
                            <Droplets />
                            {p.water[id] || 0}/3
                          </span>
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {page === "Enciclopedia" && (
                  <>
                    <div className="info sticky">{info}</div>
                    <div className="seeds">
                      {range(80).map((i) => (
                        <button
                          key={i}
                          disabled={
                            i < 49
                              ? !unlocked(p).includes(i)
                              : !p.seen.includes(i - 49)
                          }
                          onClick={() => show(i)}
                        >
                          <Icon id={i} size={56} />
                        </button>
                      ))}
                    </div>
                  </>
                )}
                {page === "Logros" && (
                  <>
                    <h2>
                      {p.won} victorias · {p.lost} derrotas
                    </h2>
                    <p>
                      {p.kills} plagas derrotadas · {unlocked(p).length}/49
                      plantas · {p.best} oleadas máximas · Vuelta {p.lap + 1}
                    </p>
                    {worlds.map((w, i) => (
                      <div className="item" key={w}>
                        {w}
                        <progress
                          max="10"
                          value={
                            p.cleared.filter((n) => Math.ceil(n / 10) === i + 1)
                              .length
                          }
                        />
                      </div>
                    ))}
                    {[
                      "Primera victoria",
                      "Cien plagas",
                      "Coleccionista",
                      "Guardián del huerto",
                    ].map((n, i) => (
                      <div className="item" key={n}>
                        <Trophy />
                        {n}
                        {[
                          p.won > 0,
                          p.kills >= 100,
                          p.garden.length >= 10,
                          p.cleared.length === 50 || p.lap > 0,
                        ][i] ? (
                          <Check />
                        ) : (
                          <Lock />
                        )}
                      </div>
                    ))}
                    <h2>Récords</h2>
                    {Object.entries(p.records).map(([k, v]) => (
                      <p key={k}>
                        {k.split(",")[0]} · {worlds[+k.split(",")[1]]} ·{" "}
                        {k.split(",")[2]} · {v} rondas superadas
                      </p>
                    ))}
                  </>
                )}
                {page === "Ajustes" && (
                  <>
                    {(["music", "effects", "animate", "contrast"] as const).map(
                      (k, i) => (
                        <label className="item" key={k}>
                          {
                            [
                              "Música",
                              "Efectos",
                              "Animaciones",
                              "Alto contraste",
                            ][i]
                          }
                          {i < 2 ? (
                            <input
                              type="range"
                              min="0"
                              max="1"
                              step=".05"
                              value={Number(p[k])}
                              onChange={(e) => {
                                change({ [k]: +e.target.value });
                                if (i === 0) music.volume(+e.target.value);
                                else sound("plant");
                              }}
                            />
                          ) : (
                            <input
                              type="checkbox"
                              checked={!!p[k]}
                              onChange={() => change({ [k]: !p[k] })}
                            />
                          )}
                        </label>
                      ),
                    )}
                    <p>
                      Flechas o cruceta para moverte. Elige semillas con 1–9,
                      Q/E o los botones laterales del mando. Espacio o A para
                      actuar. S o X para la pala. Esc o Start para pausar.
                    </p>
                  </>
                )}
              </article>
            </motion.section>
          </LazyMotion>
        </div>
      )}
    </div>
  );
}
