import { PLAYERS, deal, play, sidesFor } from './game';
import { scoreFor, viewFor } from './view';

describe('visão de cada jogador', () => {
  const start = deal(0);
  const round = play(start, start.hands[0][0], sidesFor(start, start.hands[0][0])[0]);

  it('entrega só a própria mão, sempre no lugar 0', () => {
    for (const viewer of PLAYERS) {
      const view = viewFor(round, viewer);
      expect(view.hands[0]).toEqual(round.hands[viewer]);
      expect(
        view.hands
          .slice(1)
          .flat()
          .every((t) => t.a === -1),
      ).toBe(true);
      expect(view.hands.map((h) => h.length)).toEqual(
        PLAYERS.map((p) => round.hands[(p + viewer) % 4].length),
      );
      expect((view.turn + viewer) % 4).toBe(round.turn);
      expect((view.history[0].player + viewer) % 4).toBe(0);
    }
  });

  it('inverte o placar e o vencedor para a dupla adversária', () => {
    const over = {
      ...round,
      result: { team: 0 as const, points: 1, player: 0 as const, reason: '' },
    };
    expect(viewFor(over, 1).result).toMatchObject({ team: 1, player: 3 });
    expect(scoreFor([4, 2], 1)).toEqual([2, 4]);
  });
});
