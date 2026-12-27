import { ALL_TILES, GameEvent, NUMBERS, PLAYERS, Player, Tile, has, same } from './game';

export function voids(history: GameEvent[]): Set<number>[] {
  const out = PLAYERS.map(() => new Set<number>());
  for (const ev of history) {
    if (!ev.tile && ev.ends) ev.ends.forEach((n) => out[ev.player].add(n));
  }
  return out;
}

export const playedTiles = (history: GameEvent[]) => history.flatMap((e) => (e.tile ? [e.tile] : []));

export function unseen(myHand: Tile[], history: GameEvent[]): Tile[] {
  const seen = [...myHand, ...playedTiles(history)];
  return ALL_TILES.filter((t) => !seen.some((s) => same(s, t)));
}

export interface TileOdds {
  tile: Tile;
  odds: [number, number, number];
}

export function odds(myHand: Tile[], history: GameEvent[]): TileOdds[] {
  const tiles = unseen(myHand, history);
  const blocked = voids(history);
  const sizes = [1, 2, 3].map(
    (p) => 7 - history.filter((e) => e.player === p && e.tile).length,
  );
  const allowed = tiles.map((t) =>
    [1, 2, 3].map((p) => !NUMBERS.some((n) => blocked[p].has(n) && has(t, n))),
  );
  const step = [1, 8, 64];
  const room = (state: number, k: number) => Math.floor(state / step[k]) % 8;
  const start = sizes.reduce((s, size, k) => s + size * step[k], 0);

  const memo = new Map<number, number>();
  const completions = (i: number, state: number): number => {
    if (i === tiles.length) return state === 0 ? 1 : 0;
    const key = i * 512 + state;
    let total = memo.get(key);
    if (total === undefined) {
      total = 0;
      for (let k = 0; k < 3; k++) {
        if (allowed[i][k] && room(state, k)) total += completions(i + 1, state - step[k]);
      }
      memo.set(key, total);
    }
    return total;
  };

  const all = completions(0, start);
  let frontier = new Map([[start, 1]]);
  return tiles.map((tile, i) => {
    const next = new Map<number, number>();
    const count: [number, number, number] = [0, 0, 0];
    for (const [state, ways] of frontier) {
      for (let k = 0; k < 3; k++) {
        if (!allowed[i][k] || !room(state, k)) continue;
        const s = state - step[k];
        count[k] += ways * completions(i + 1, s);
        next.set(s, (next.get(s) ?? 0) + ways);
      }
    }
    frontier = next;
    return { tile, odds: count.map((c) => c / all) as [number, number, number] };
  });
}

export const otherPlayers: Player[] = [1, 2, 3];
