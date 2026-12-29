export type Point = { x: number; l: number };
export const near = (a: Point, b: Point, r: number) =>
  Math.abs(a.x - b.x) <= r && Math.abs(a.l - b.l) <= r;
export const unit = (id: number, l: number, x: number, hp: number) => ({
  id,
  l,
  x,
  hp,
  max: hp,
  wait: 0,
  age: 0,
  hit: 0,
  act: 0,
  slow: 0,
  stop: 0,
  poison: 0,
  armor: 0,
  count: 0,
  dir: -1,
  phase: 0,
});
export type Unit = ReturnType<typeof unit>;
export type Shot = Point & {
  id: number;
  d: number;
  v: number;
  to: number;
  start: number;
  lit: boolean;
  stun: boolean;
};
export type Effect = Point & {
  t: number;
  color: number;
  label: string;
  sprite: number;
};
export function contacts(e: Unit, p: Unit, ranged: boolean) {
  const distance = (e.x - p.x) * -e.dir;
  return (
    p.hp > 0 &&
    p.l === e.l &&
    distance >= -0.38 &&
    distance <= (ranged ? 2.55 : 0.56)
  );
}
export function hit(e: Unit, d: number, id: number) {
  const armor = e.armor;
  if (id === 16 || id === 44) e.armor = 0;
  const absorb = Math.min(e.armor, d);
  e.armor -= absorb;
  e.hp -= d - absorb;
  e.hit = 0.16;
  if ([24, 14, 30, 3].includes(id) && ![7, 21].includes(e.id)) e.slow = 3;
  if ([25, 26, 28, 8].includes(id))
    e.stop = ([28, 26].includes(id) ? 2.4 : 0.85) * (e.id >= 26 ? 0.25 : 1);
  if (id === 11) e.poison = 5;
  return { absorb, broken: armor > 0 && !e.armor };
}
