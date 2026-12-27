import { Component, DestroyRef, ElementRef, afterRenderEffect, computed, inject, signal } from '@angular/core';
import { chooseMove } from './engine/bot';
import { GameEvent, NUMBERS, Player, Round, Side, Tile, canPlay, deal, ends, has, label, pass, play, sidesFor } from './engine/game';
import { odds, otherPlayers, playedTiles, voids } from './engine/inference';
import { COUNTING, KINDS, Kind, NAMES, Question, Stats, isRight, makeQuestion } from './engine/quiz';
import { TileView } from './tile';

type Level = 'easy' | 'medium' | 'hard';
const STATS_KEY = 'domino-treino-stats';
const TARGET = 6;

const LEVELS: [Level, string, string][] = [
  ['easy', 'Fácil', 'Mesa e histórico'],
  ['medium', 'Médio', 'Só a mesa'],
  ['hard', 'Difícil', 'Só as pontas'],
];
const QUIZ: [number, string][] = [[0, 'Não'], [4, '4ª'], [2, '2ª'], [1, 'Toda']];
const SPEEDS: [number, string][] = [[0, 'No clique'], [3500, 'Lento'], [2200, 'Normal'], [1200, 'Rápido']];

function loadStats(): Stats {
  try {
    return JSON.parse(localStorage.getItem(STATS_KEY) ?? '{}');
  } catch {
    return {};
  }
}

@Component({
  selector: 'app-root',
  imports: [TileView],
  templateUrl: './app.html',
  host: {
    class: 'mx-auto block max-w-[1500px] px-4 pt-5 pb-12',
    '(window:resize)': 'resized()',
  },
})
export class App {
  protected readonly names = NAMES;
  protected readonly numbers = NUMBERS;
  protected readonly others = otherPlayers;
  protected readonly label = label;
  protected readonly target = TARGET;
  protected readonly levels = LEVELS;
  protected readonly quizOptions = QUIZ;
  protected readonly speeds = SPEEDS;
  protected readonly seats: { player: Player; place: string }[] = [
    { player: 2, place: 'top' },
    { player: 3, place: 'left' },
    { player: 1, place: 'right' },
  ];

  protected readonly level = signal<Level>('medium');
  protected readonly quizEvery = signal(2);
  protected readonly delay = signal(3500);
  protected readonly countingOnly = signal(true);
  protected readonly next = signal<(() => void) | null>(null);

  protected readonly round = signal<Round>(deal(null));
  protected readonly score = signal<[number, number]>([0, 0]);
  protected readonly stats = signal<Stats>(loadStats());

  protected readonly question = signal<Question | null>(null);
  protected readonly chosen = signal<string[]>([]);
  protected readonly answered = signal<boolean | null>(null);
  protected readonly pendingTile = signal<Tile | null>(null);
  protected readonly peeking = signal(false);
  protected readonly peeks = signal(0);

  protected readonly marker = signal({ x: 0, y: 0 });
  protected readonly width = signal(window.innerWidth);
  private readonly host: ElementRef<HTMLElement> = inject(ElementRef);

  private myTurns = 0;
  private flown = 0;
  private timer?: ReturnType<typeof setTimeout>;

  protected readonly over = computed(() => this.round().result);
  protected readonly ends = computed(() => ends(this.round().chain));
  protected readonly myTurn = computed(() => !this.over() && this.round().turn === 0);
  protected readonly mustPass = computed(() => this.myTurn() && !canPlay(this.round(), 0));
  protected readonly champion = computed(() => this.score().findIndex((s) => s >= TARGET));
  protected readonly lastActions = computed(() => {
    const last: (GameEvent | undefined)[] = [];
    for (const ev of this.round().history) last[ev.player] = ev;
    return last;
  });
  protected readonly lastTile = computed(() => {
    const tile = this.round().history.filter((e) => e.tile).at(-1)?.tile;
    return tile ? label(tile) : null;
  });
  protected readonly tableTile = computed(() => {
    const n = this.round().chain.length;
    return Math.round(Math.max(32, 64 - n * 1.3));
  });
  protected readonly review = computed(() => {
    const { hands, history } = this.round();
    const blocked = voids(history);
    const played = playedTiles(history);
    return {
      counts: NUMBERS.map((n) => played.filter((t) => has(t, n)).length),
      voids: otherPlayers.map((p) => [...blocked[p]].sort().join(', ') || 'nenhum'),
      odds: odds(hands[0], history),
    };
  });
  protected readonly statRows = computed(() =>
    (Object.keys(KINDS) as Kind[]).map((kind) => {
      const s = this.stats()[kind];
      return { name: KINDS[kind], text: s ? `${s.right}/${s.total} (${Math.round((100 * s.right) / s.total)}%)` : '—' };
    }),
  );

  constructor() {
    afterRenderEffect(() => {
      const { history } = this.round();
      const tile = this.host.nativeElement.querySelector<HTMLElement>('.chain app-tile.last');
      if (history.length < this.flown) this.flown = 0;
      if (!tile || history.length === this.flown) return;
      this.flown = history.length;
      const move = history[history.length - 1];
      if (move?.tile) this.fly(tile, move.player);
    });
    afterRenderEffect(() => {
      this.width();
      this.level();
      this.question();
      const { turn, history } = this.round();
      const target = this.host.nativeElement.querySelector<HTMLElement>(`[data-turn="${turn}"]`);
      if (target && history) {
        this.marker.set(
          turn === 0
            ? { x: target.offsetLeft - 36, y: target.offsetTop + 22 }
            : { x: target.offsetLeft + target.offsetWidth + 4, y: target.offsetTop },
        );
      }
    });
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
    this.advance();
  }

  protected newRound() {
    const previous = this.over();
    if (this.champion() >= 0) {
      this.score.set([0, 0]);
      this.round.set(deal(null));
    } else {
      const starter = previous?.player ?? (Math.floor(Math.random() * 4) as Player);
      this.round.set(deal(previous ? starter : null));
    }
    this.myTurns = 0;
    this.peeks.set(0);
    this.peeking.set(false);
    this.question.set(null);
    this.pendingTile.set(null);
    this.advance();
  }

  protected readonly justPassed = computed(() => {
    const ev = this.round().history.at(-1);
    if (!ev || ev.tile) return null;
    const [a, b] = ev.ends!;
    return { player: ev.player, text: a === b ? `não tem ${a}` : `não tem ${a} nem ${b}` };
  });

  protected setSpeed(ms: number) {
    this.delay.set(ms);
    if (ms) this.resume();
  }

  protected resume() {
    const run = this.next();
    if (!run) return;
    clearTimeout(this.timer);
    this.next.set(null);
    run();
  }

  private pause(run: () => void) {
    this.next.set(run);
    const last = this.round().history.at(-1);
    const ms = this.delay() * (last && !last.tile ? 1.6 : 1);
    if (ms) this.timer = setTimeout(() => this.resume(), ms);
  }

  private fly(tile: HTMLElement, player: Player) {
    if (!tile.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const selector = player === 0 ? '.rack' : `[data-turn="${player}"] ~ .backs`;
    const from = this.host.nativeElement.querySelector(selector)?.getBoundingClientRect();
    if (!from) return;
    const to = tile.getBoundingClientRect();
    const x = from.left + from.width / 2 - (to.left + to.width / 2);
    const y = from.top + from.height / 2 - (to.top + to.height / 2);
    tile.animate(
      [
        { transform: `translate(${x}px, ${y}px) scale(.5) rotate(-200deg)`, zIndex: 3 },
        { transform: `translate(${x * 0.35}px, ${y * 0.35 - 50}px) scale(1.5) rotate(-40deg)`, zIndex: 3, offset: 0.6 },
        { transform: 'translate(0, 6px) scale(1.08, .9)', zIndex: 3, offset: 0.85 },
        { transform: 'none', zIndex: 3 },
      ],
      { duration: 750, easing: 'cubic-bezier(.3, .7, .3, 1)' },
    );
  }

  protected resized() {
    this.width.set(window.innerWidth);
  }

  protected isLast(left: number, right: number) {
    return this.lastTile() === label({ a: Math.min(left, right), b: Math.max(left, right) });
  }

  protected playable(tile: Tile) {
    return this.myTurn() && !this.question() && !this.next() && sidesFor(this.round(), tile).length > 0;
  }

  protected select(tile: Tile) {
    const sides = sidesFor(this.round(), tile);
    if (sides.length > 1) this.pendingTile.set(tile);
    else this.move(tile, sides[0]);
  }

  protected move(tile: Tile, side: Side) {
    this.pendingTile.set(null);
    this.apply(play(this.round(), tile, side));
  }

  protected passTurn() {
    this.apply(pass(this.round()));
  }

  protected togglePeek() {
    if (!this.peeking()) this.peeks.update((n) => n + 1);
    this.peeking.update((v) => !v);
  }

  protected toggle(option: string) {
    if (this.answered() !== null) return;
    const q = this.question()!;
    this.chosen.update((c) =>
      !q.multiple ? [option] : c.includes(option) ? c.filter((x) => x !== option) : [...c, option],
    );
  }

  protected answer() {
    const q = this.question()!;
    const right = isRight(q, this.chosen());
    this.answered.set(right);
    const s = this.stats()[q.kind] ?? { right: 0, total: 0 };
    this.stats.update((all) => ({ ...all, [q.kind]: { right: s.right + Number(right), total: s.total + 1 } }));
    localStorage.setItem(STATS_KEY, JSON.stringify(this.stats()));
  }

  protected closeQuestion() {
    this.question.set(null);
  }

  protected resetStats() {
    this.stats.set({});
    localStorage.removeItem(STATS_KEY);
  }

  private apply(next: Round) {
    this.round.set(next);
    const result = next.result;
    if (result && result.team !== null) {
      this.score.update((s) => s.map((v, i) => (i === result.team ? v + result.points : v)) as [number, number]);
    }
    this.advance();
  }

  private advance() {
    clearTimeout(this.timer);
    this.next.set(null);
    if (this.over()) return;
    if (this.round().turn !== 0) {
      this.pause(() => {
        const choice = chooseMove(this.round());
        this.apply(choice ? play(this.round(), choice.tile, choice.side) : pass(this.round()));
      });
      return;
    }
    this.myTurns++;
    const every = this.quizEvery();
    if (every && this.round().history.length >= 3 && this.myTurns % every === 0) {
      this.pause(() => {
        this.peeking.set(false);
        this.chosen.set([]);
        this.answered.set(null);
        const kinds = this.countingOnly() ? COUNTING : undefined;
        this.question.set(makeQuestion(this.round(), this.stats(), Math.random, kinds));
      });
    }
  }
}
