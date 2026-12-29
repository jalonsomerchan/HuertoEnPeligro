import Dexie from "dexie";
import { create } from "zustand";
import { Howl } from "howler";
import { Game } from "./engine";
import { unlock } from "./catalog";
const defaults = {
  coins: 0,
  won: 0,
  lost: 0,
  best: 0,
  kills: 0,
  cleared: [] as number[],
  lap: 0,
  seen: [] as number[],
  garden: [0],
  up: [] as number[],
  water: {} as Record<number, number>,
  records: {} as Record<string, number>,
  music: 0.34,
  effects: 0.6,
  animate: true,
  contrast: false,
};
export type Profile = typeof defaults;
const db = new Dexie("HuertoEnPeligro");
db.version(1).stores({ data: "" });
const data = db.table("data");
export const music = new Howl({
  src: ["/music.mp3"],
  loop: true,
  volume: 0.34,
});
const sfx = new Howl({
  src: ["/fx.wav"],
  sprite: {
    sun: [0, 270],
    plant: [300, 260],
    pop: [320, 115],
    win: [600, 600],
    lose: [1250, 520],
  },
});
export function sound(k: string) {
  sfx.volume(useStore.getState().profile.effects);
  sfx.play(k);
}
export const useStore = create(() => ({
  profile: defaults,
  game: null as Game | null,
  ready: false,
  error: false,
}));
export function unlocked(p: Profile) {
  return unlock.slice(0, p.lap ? 49 : 5 + p.cleared.length);
}
export function save(
  profile = useStore.getState().profile,
  game = useStore.getState().game,
) {
  useStore.setState({ profile, game });
  return data
    .put(structuredClone({ profile, game }), "current")
    .catch(() => useStore.setState({ error: true }));
}
export async function restore() {
  try {
    const item = await data.get("current");
    if (item) {
      const profile = { ...defaults, ...item.profile };
      music.volume(profile.music);
      useStore.setState({
        profile,
        game: item.game
          ? Object.assign(Object.create(Game.prototype), item.game)
          : null,
      });
    }
  } catch {
    useStore.setState({ error: true });
  }
  useStore.setState({ ready: true });
}
export function change(p: Partial<Profile>) {
  return save({ ...useStore.getState().profile, ...p });
}
export function finish(g: Game) {
  const p = structuredClone(useStore.getState().profile),
    win = g.state === "won",
    c = g.c;
  p.seen = [...new Set([...p.seen, ...g.seen])];
  p.kills += g.kills;
  p.best = Math.max(p.best, (g.round - 1) * 3 + g.wave);
  const key = [c.mode, c.world, c.level, c.difficulty].join();
  p.records[key] = Math.max(
    p.records[key] || 0,
    win ? (c.mode === "Puzles" ? (c.round ?? 1) : g.round) : g.round - 1,
  );
  if (win) {
    p.won++;
    p.coins += 50 + g.kills * 2;
    if (c.mode === "Campaña" && !p.cleared.includes(c.level))
      p.cleared.push(c.level);
    const reward = unlocked(p).find((id) => !p.garden.includes(id));
    if (reward !== undefined) p.garden.push(reward);
  } else {
    p.lost++;
    p.coins += g.kills;
  }
  sound(win ? "win" : "lose");
  save(p, null);
}
