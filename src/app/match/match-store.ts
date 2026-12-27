import { DestroyRef, Service, computed, inject, linkedSignal, signal } from '@angular/core';
import { chooseMove } from '../domino/bot';
import {
  GameEvent,
  Player,
  Round,
  Side,
  Tile,
  canPlay,
  deal,
  ends,
  label,
  pass,
  play,
  same,
  sidesFor,
} from '../domino/game';
import { NAMES } from '../domino/seats';
import { scoreFor, viewFor } from '../domino/view';
import { Action, Room, State } from '../room/room';
import { Pacer } from './pacer';
import { TrainingStore } from '../training/training-store';

export type Mode = 'train' | 'bots' | 'friends';

export const TARGET_SCORE = 6;
const DEFAULT_FRIENDS_DELAY = 2200;

const invitedCode = () => new URLSearchParams(location.hash.slice(1)).get('sala') ?? '';

@Service()
export class MatchStore {
  private readonly training = inject(TrainingStore);
  private readonly pacer = new Pacer();

  private readonly room = inject(Room);

  readonly invite = signal(invitedCode());
  readonly mode = signal<Mode | null>(invitedCode() ? 'friends' : null);
  readonly started = signal(false);
  readonly round = signal<Round>(deal(null));
  readonly score = signal<[number, number]>([0, 0]);
  readonly pendingTile = linkedSignal<Round, Tile | null>({
    source: this.round,
    computation: () => null,
  });
  readonly highlight = signal(true);
  readonly delay = this.pacer.delay;
  readonly waiting = computed(() => this.pacer.pending() !== null);

  readonly isTraining = computed(() => this.mode() === 'train');
  readonly isGuest = computed(() => this.mode() === 'friends' && !this.room.isHost());
  readonly atTable = computed(() =>
    this.mode() === 'friends' ? this.started() : this.mode() !== null,
  );

  readonly over = computed(() => this.round().result);
  readonly ends = computed(() => ends(this.round().chain));
  readonly myTurn = computed(() => !this.over() && this.round().turn === 0);
  readonly mustPass = computed(() => this.myTurn() && !canPlay(this.round(), 0));
  readonly champion = computed(() => this.score().findIndex((s) => s >= TARGET_SCORE));

  readonly lastActions = computed(() => {
    const last: (GameEvent | undefined)[] = [];
    for (const event of this.round().history) last[event.player] = event;
    return last;
  });

  readonly lastTile = computed(() => {
    const tile = this.round()
      .history.filter((e) => e.tile)
      .at(-1)?.tile;
    return tile ? label(tile) : null;
  });

  readonly justPassed = computed(() => {
    const event = this.round().history.at(-1);
    if (!event || event.tile || !event.ends) return null;
    const [a, b] = event.ends;
    return { player: event.player, text: a === b ? `não tem ${a}` : `não tem ${a} nem ${b}` };
  });

  readonly names = computed(() => (this.mode() === 'friends' ? this.room.names() : NAMES));

  constructor() {
    this.room.connect({
      state: (state) => this.receive(state),
      action: (seat, action) => this.applyRemote(seat, action),
      seats: () => this.onSeatsChanged(),
    });
    inject(DestroyRef).onDestroy(() => this.pacer.cancel());
  }

  select(mode: Mode | null) {
    this.room.leave();
    this.room.error.set('');
    this.mode.set(mode);
    this.restart();
  }

  backToMenu() {
    this.invite.set('');
    history.replaceState(null, '', location.pathname);
    this.select(null);
  }

  startMatch() {
    this.restart();
    this.started.set(true);
    this.advance();
    this.broadcast();
  }

  newRound() {
    if (this.isGuest()) return;
    const previous = this.over();
    if (this.champion() >= 0) {
      this.score.set([0, 0]);
      this.round.set(deal(null));
    } else {
      const starter = previous?.player ?? (Math.floor(Math.random() * 4) as Player);
      this.round.set(deal(previous ? starter : null));
    }
    this.resetRound();
    this.advance();
    this.broadcast();
  }

  readonly canAct = computed(() => this.myTurn() && !this.training.question() && !this.waiting());

  fits(tile: Tile) {
    return sidesFor(this.round(), tile).length > 0;
  }

  choose(tile: Tile) {
    const sides = sidesFor(this.round(), tile);
    if (sides.length > 1) this.pendingTile.set(tile);
    else this.move(tile, sides[0]);
  }

  move(tile: Tile, side: Side) {
    this.pendingTile.set(null);
    this.act({ type: 'play', tile, side });
  }

  passTurn() {
    this.act({ type: 'pass' });
  }

  resume() {
    this.pacer.resume();
  }

  setSpeed(ms: number) {
    this.pacer.setDelay(ms);
  }

  private act(action: Action) {
    if (this.isGuest()) this.room.send(action);
    else this.apply(this.roundAfter(action));
  }

  private roundAfter(action: Action) {
    const round = this.round();
    if (action.type === 'pass') return pass(round);
    const tile = round.hands[round.turn].find((t) => same(t, action.tile));
    if (!tile) throw new Error('pedra fora da mão');
    return play(round, tile, action.side);
  }

  private apply(next: Round) {
    this.round.set(next);
    const result = next.result;
    if (result && result.team !== null) {
      this.score.update(([us, them]) =>
        result.team === 0 ? [us + result.points, them] : [us, them + result.points],
      );
    }
    this.advance();
    this.broadcast();
  }

  private advance() {
    this.pacer.cancel();
    if (this.over() || this.isGuest() || !this.atTable()) return;
    const turn = this.round().turn;
    if (turn === 0) this.maybeAsk();
    else if (!this.isHuman(turn)) this.schedule(() => this.playBot());
  }

  private maybeAsk() {
    if (!this.isTraining() || !this.training.countTurn(this.round())) return;
    this.schedule(() => this.training.ask(this.round()));
  }

  private schedule(step: () => void) {
    const last = this.round().history.at(-1);
    this.pacer.schedule(step, !!last && !last.tile);
  }

  private playBot() {
    const choice = chooseMove(this.round());
    this.act(choice ? { type: 'play', ...choice } : { type: 'pass' });
  }

  private isHuman(seat: Player) {
    return this.mode() === 'friends' && this.room.members().some((m) => m.seat === seat);
  }

  private restart() {
    if (this.mode() === 'friends' && !this.delay()) this.delay.set(DEFAULT_FRIENDS_DELAY);
    this.pacer.cancel();
    this.started.set(false);
    this.score.set([0, 0]);
    this.round.set(deal(null));
    this.resetRound();
    if (this.mode() !== 'friends') this.advance();
  }

  private resetRound() {
    this.pacer.cancel();
    this.training.startRound();
  }

  private broadcast() {
    if (this.mode() !== 'friends' || !this.room.isHost() || !this.started()) return;
    for (const member of this.room.members().slice(1)) {
      this.room.sendState(member, {
        type: 'state',
        round: viewFor(this.round(), member.seat),
        score: scoreFor(this.score(), member.seat),
      });
    }
  }

  private receive({ round, score }: State) {
    if (!this.started() || round.history.length === 0) this.resetRound();
    this.round.set(round);
    this.score.set(score);
    this.started.set(true);
  }

  private applyRemote(seat: Player, action: Action) {
    const round = this.round();
    if (!this.started() || round.turn !== seat || round.result) return;
    try {
      this.apply(this.roundAfter(action));
    } catch {
      this.broadcast();
    }
  }

  private onSeatsChanged() {
    if (!this.started()) return;
    this.advance();
    this.broadcast();
  }
}
