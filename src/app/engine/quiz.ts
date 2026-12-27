import { ALL_TILES, NUMBERS, Round, Tile, has, label } from './game';
import { odds, otherPlayers, playedTiles, unseen, voids } from './inference';

export const NAMES = ['Você', 'Direita', 'Parceiro', 'Esquerda'];

export const KINDS = {
  count: 'Contagem de um número',
  missing: 'Quais pedras faltam',
  voids: 'Quem passou no quê',
  who: 'Quem jogou a pedra',
  holder: 'Quem pode ter a pedra',
} as const;
export type Kind = keyof typeof KINDS;
export type Stats = Partial<Record<Kind, { right: number; total: number }>>;

export interface Question {
  kind: Kind;
  text: string;
  options: string[];
  multiple: boolean;
  answer: string[];
}

type Random = () => number;
const pick = <T>(list: T[], random: Random) => list[Math.floor(random() * list.length)];

const builders: Record<Kind, (r: Round, random: Random) => Question | null> = {
  count(round, random) {
    const n = pick(NUMBERS, random);
    const count = playedTiles(round.history).filter((t) => has(t, n)).length;
    return {
      kind: 'count',
      text: `Quantas pedras com ${n} já foram para a mesa?`,
      options: ['0', '1', '2', '3', '4', '5', '6', '7'],
      multiple: false,
      answer: [String(count)],
    };
  },
  missing(round, random) {
    const n = pick(NUMBERS, random);
    const hidden = unseen(round.hands[0], round.history).filter((t) => has(t, n));
    return {
      kind: 'missing',
      text: `Quais pedras com ${n} ainda estão nas mãos dos outros? (nenhuma marcada = nenhuma)`,
      options: ALL_TILES.filter((t) => has(t, n)).map(label),
      multiple: true,
      answer: hidden.map(label),
    };
  },
  voids(round, random) {
    const blocked = voids(round.history);
    const passed = otherPlayers.filter((p) => blocked[p].size);
    if (!passed.length) return null;
    const p = pick(passed, random);
    return {
      kind: 'voids',
      text: `Pelos passes, quais números ${NAMES[p]} não tem?`,
      options: NUMBERS.map(String),
      multiple: true,
      answer: [...blocked[p]].sort().map(String),
    };
  },
  who(round, random) {
    const moves = round.history.filter((e) => e.tile);
    if (!moves.length) return null;
    const move = pick(moves, random);
    return {
      kind: 'who',
      text: `Quem jogou a pedra ${label(move.tile as Tile)}?`,
      options: NAMES,
      multiple: false,
      answer: [NAMES[move.player]],
    };
  },
  holder(round, random) {
    if (!round.history.some((e) => !e.tile)) return null;
    const narrowed = odds(round.hands[0], round.history).filter((o) => o.odds.includes(0));
    if (!narrowed.length) return null;
    const o = pick(narrowed, random);
    return {
      kind: 'holder',
      text: `Quem ainda pode estar com a pedra ${label(o.tile)}?`,
      options: otherPlayers.map((p) => NAMES[p]),
      multiple: true,
      answer: otherPlayers.filter((_, k) => o.odds[k] > 0).map((p) => NAMES[p]),
    };
  },
};

export const COUNTING: Kind[] = ['count', 'missing'];

export function makeQuestion(
  round: Round,
  stats: Stats,
  random: Random = Math.random,
  kinds = Object.keys(KINDS) as Kind[],
): Question {
  const candidates = kinds.flatMap((kind) => {
    const q = builders[kind](round, random);
    const s = stats[kind];
    const errorRate = s ? (s.total - s.right + 1) / (s.total + 2) : 0.5;
    return q ? [{ q, weight: 0.2 + errorRate }] : [];
  });
  let r = random() * candidates.reduce((s, c) => s + c.weight, 0);
  return (candidates.find((c) => (r -= c.weight) <= 0) ?? candidates[candidates.length - 1]).q;
}

export const isRight = (q: Question, chosen: string[]) =>
  chosen.length === q.answer.length && q.answer.every((a) => chosen.includes(a));
