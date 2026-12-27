import { Player, Round, Side, Tile, ends, has, play, sidesFor } from './game';
import { voids } from './inference';

export function chooseMove(round: Round): { tile: Tile; side: Side } | null {
  const me = round.turn;
  const blocked = voids(round.history);
  let best: { tile: Tile; side: Side; score: number } | null = null;
  for (const tile of round.hands[me]) {
    for (const side of sidesFor(round, tile)) {
      const after = play(round, tile, side);
      const e = ends(after.chain)!;
      const keeps = after.hands[me].filter((t) => has(t, e[0]) || has(t, e[1])).length;
      let score = (tile.a === tile.b ? 6 : 0) + (tile.a + tile.b) / 2 + keeps * 3;
      for (const n of e) {
        if (blocked[((me + 1) % 4) as Player].has(n)) score += 4;
        if (blocked[((me + 3) % 4) as Player].has(n)) score += 2;
        if (blocked[((me + 2) % 4) as Player].has(n)) score -= 4;
      }
      score += Math.random();
      if (!best || score > best.score) best = { tile, side, score };
    }
  }
  return best;
}
