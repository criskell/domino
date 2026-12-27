import { ALL_TILES, Round, canPlay, deal, has, pass, play, same } from './game';
import { chooseMove } from './bot';
import { odds, voids } from './inference';
import { makeQuestion } from '../training/quiz';

function seeded(seed: number) {
  return () => (seed = (seed * 48271) % 2147483647) / 2147483647;
}

function step(round: Round): Round {
  const move = chooseMove(round);
  return move ? play(round, move.tile, move.side) : pass(round);
}

describe('motor do dominó', () => {
  it('distribui as 28 pedras sem repetir', () => {
    const tiles = deal(null, seeded(1)).hands.flat();
    expect(tiles.length).toBe(28);
    expect(ALL_TILES.every((t) => tiles.some((x) => same(x, t)))).toBe(true);
  });

  it('partidas completas terminam e a inferência nunca contradiz as mãos reais', () => {
    for (let seed = 1; seed <= 200; seed++) {
      let round = deal(seed % 2 ? null : 0, seeded(seed));
      let turns = 0;
      while (!round.result) {
        round = step(round);
        expect(++turns).toBeLessThan(120);
        if (round.turn !== 0 || round.result) continue;

        const result = odds(round.hands[0], round.history);
        const blocked = voids(round.history);
        for (const { tile, odds: o } of result) {
          const owner = round.hands.findIndex((h) => h.some((t) => same(t, tile)));
          expect(o[owner - 1]).toBeGreaterThan(0);
          expect(o[0] + o[1] + o[2]).toBeCloseTo(1);
          expect([...blocked[owner]].some((n) => has(tile, n))).toBe(false);
        }
        for (let k = 0; k < 3; k++) {
          expect(result.reduce((s, r) => s + r.odds[k], 0)).toBeCloseTo(round.hands[k + 1].length);
        }
        const q = makeQuestion(round, {}, seeded(seed + turns));
        expect(q.answer.every((a) => q.options.includes(a))).toBe(true);
      }
      expect(round.history.length).toBeGreaterThan(0);
    }
  });

  it('não deixa passar quem tem pedra para jogar', () => {
    const round = deal(0, seeded(3));
    expect(canPlay(round, 0)).toBe(true);
    expect(() => pass(round)).toThrow();
  });
});
