
export interface Tile {
  a: number;
  b: number;
}
export type Player = 0 | 1 | 2 | 3;
export type Side = 'left' | 'right';

export interface GameEvent {
  player: Player;
  tile?: Tile;
  side?: Side;
  ends: [number, number] | null;
}

export interface Placed {
  left: number;
  right: number;
  player: Player;
}

export interface RoundResult {
  team: 0 | 1 | null;
  points: number;
  player: Player | null;
  reason: string;
}

export interface Round {
  hands: Tile[][];
  chain: Placed[];
  history: GameEvent[];
  turn: Player;
  forced: Tile | null;
  result: RoundResult | null;
}

export const PLAYERS: Player[] = [0, 1, 2, 3];
export const NUMBERS = [0, 1, 2, 3, 4, 5, 6];
export const ALL_TILES: Tile[] = NUMBERS.flatMap((a) =>
  NUMBERS.filter((b) => b >= a).map((b) => ({ a, b })),
);

export const has = (t: Tile, n: number) => t.a === n || t.b === n;
export const same = (x: Tile, y: Tile) => x.a === y.a && x.b === y.b;
export const label = (t: Tile) => `${t.a}-${t.b}`;
export const pips = (hand: Tile[]) => hand.reduce((s, t) => s + t.a + t.b, 0);

export function ends(chain: Placed[]): [number, number] | null {
  return chain.length ? [chain[0].left, chain[chain.length - 1].right] : null;
}

export function deal(starter: Player | null, random = Math.random): Round {
  const deck = [...ALL_TILES];
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  const hands = PLAYERS.map((p) =>
    deck.slice(p * 7, p * 7 + 7).sort((x, y) => x.a - y.a || x.b - y.b),
  );
  const forced = starter === null ? { a: 6, b: 6 } : null;
  const turn = starter ?? PLAYERS.find((p) => hands[p].some((t) => same(t, forced!)))!;
  return { hands, chain: [], history: [], turn, forced, result: null };
}

export function sidesFor(round: Round, tile: Tile): Side[] {
  const e = ends(round.chain);
  if (!e) return !round.forced || same(tile, round.forced) ? ['right'] : [];
  const sides: Side[] = [];
  if (has(tile, e[0])) sides.push('left');
  if (has(tile, e[1]) && !(sides.length && e[0] === e[1])) sides.push('right');
  return sides;
}

export const canPlay = (round: Round, p: Player) =>
  round.hands[p].some((t) => sidesFor(round, t).length > 0);

export function play(round: Round, tile: Tile, side: Side): Round {
  const p = round.turn;
  if (round.result || !round.hands[p].some((t) => same(t, tile))) throw new Error('jogada inválida');
  if (!sidesFor(round, tile).includes(side)) throw new Error('pedra não encaixa');

  const e = ends(round.chain);
  const other = (n: number) => (tile.a === n ? tile.b : tile.a);
  let chain: Placed[];
  if (!e) chain = [{ left: tile.a, right: tile.b, player: p }];
  else if (side === 'left')
    chain = [{ left: other(e[0]), right: e[0], player: p }, ...round.chain];
  else chain = [...round.chain, { left: e[1], right: other(e[1]), player: p }];

  const hands = round.hands.map((h, i) => (i === p ? h.filter((t) => !same(t, tile)) : h));
  const history = [...round.history, { player: p, tile, side, ends: e }];
  const next: Round = { ...round, hands, chain, history, turn: ((p + 1) % 4) as Player };
  if (hands[p].length === 0) next.result = beat(p, tile, e);
  else if (!PLAYERS.some((q) => canPlay(next, q))) next.result = blocked(hands);
  return next;
}

export function pass(round: Round): Round {
  const p = round.turn;
  if (round.result || canPlay(round, p)) throw new Error('não pode passar');
  const history = [...round.history, { player: p, ends: ends(round.chain) }];
  return { ...round, history, turn: ((p + 1) % 4) as Player };
}

function beat(player: Player, tile: Tile, e: [number, number] | null): RoundResult {
  const double = tile.a === tile.b;
  let points = double ? 2 : 1;
  let reason = double ? 'batida de carroça' : 'batida simples';
  if (e && double && e[0] === tile.a && e[1] === tile.a) {
    points = 4;
    reason = 'batida cruzada';
  } else if (e && !double && e[0] !== e[1] && has(tile, e[0]) && has(tile, e[1])) {
    points = 3;
    reason = 'lá-e-lô';
  }
  return { team: (player % 2) as 0 | 1, points, player, reason };
}

function blocked(hands: Tile[][]): RoundResult {
  const sums = hands.map(pips);
  const min = Math.min(...sums);
  const winners = PLAYERS.filter((p) => sums[p] === min);
  if (new Set(winners.map((p) => p % 2)).size > 1)
    return { team: null, points: 0, player: null, reason: 'jogo trancado, empate' };
  return {
    team: (winners[0] % 2) as 0 | 1,
    points: 1,
    player: winners[0],
    reason: 'jogo trancado',
  };
}
