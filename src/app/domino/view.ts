import { PLAYERS, Player, Round, Tile } from './game';

const HIDDEN: Tile = { a: -1, b: -1 };

export const relative = (seat: Player, viewer: Player) => ((seat - viewer + 4) % 4) as Player;

export function viewFor(round: Round, viewer: Player): Round {
  const turned = (p: Player) => relative(p, viewer);
  const result = round.result;
  return {
    hands: PLAYERS.map((p) => {
      const seat = ((p + viewer) % 4) as Player;
      const hand = round.hands[seat];
      return p === 0 || result ? hand : hand.map(() => HIDDEN);
    }),
    chain: round.chain.map((t) => ({ ...t, player: turned(t.player) })),
    history: round.history.map((e) => ({ ...e, player: turned(e.player) })),
    turn: turned(round.turn),
    forced: round.forced,
    result: result && {
      ...result,
      team: result.team === null ? null : (((result.team + viewer) % 2) as 0 | 1),
      player: result.player === null ? null : turned(result.player),
    },
  };
}

export const scoreFor = (score: [number, number], viewer: Player): [number, number] =>
  viewer % 2 ? [score[1], score[0]] : score;
