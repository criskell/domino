import {
  Component,
  afterRenderEffect,
  computed,
  inject,
  signal,
  viewChild,
  viewChildren,
} from '@angular/core';
import { Player } from '../../domino/game';
import { Room } from '../../room/room';
import { MatchStore } from '../match-store';
import { TrainingStore } from '../../training/training-store';
import { Board } from './board';
import { flyTile } from './fly-tile';
import { Hand } from './hand';
import { Seat } from './seat';
import { TurnMarker } from './turn-marker';

const SEATS: { player: Player; area: string }[] = [
  { player: 2, area: 'top' },
  { player: 3, area: 'left' },
  { player: 1, area: 'right' },
];

@Component({
  selector: 'app-table',
  imports: [Board, Hand, Seat, TurnMarker],
  host: {
    class:
      "relative grid grid-cols-[132px_minmax(0,1fr)_132px] items-center gap-3 rounded-[32px] bg-white px-4.5 py-5.5 shadow-[0_6px_0_var(--color-sand),0_24px_48px_#7a4a3317] [grid-template-areas:'._top_.'_'left_board_right'_'me_me_me'] max-sm:grid-cols-3 max-sm:rounded-3xl max-sm:px-2 max-sm:py-3.5 max-sm:[--tile:24px]! max-sm:[grid-template-areas:'left_top_right'_'board_board_board'_'me_me_me']",
    '[style.--tile.px]': 'tileSize()',
    '(window:resize)': 'updateWidth()',
  },
  template: `
    @for (seat of seats; track seat.player) {
      <app-seat [player]="seat.player" [area]="seat.area" />
    }
    @if (!match.over()) {
      <app-turn-marker [turn]="match.round().turn" [position]="marker()" />
    }
    <app-board />
    <app-hand />
  `,
})
export class Table {
  protected readonly match = inject(MatchStore);
  private readonly training = inject(TrainingStore);
  private readonly room = inject(Room);
  private readonly seatViews = viewChildren(Seat);
  private readonly hand = viewChild.required(Hand);
  private readonly board = viewChild.required(Board);

  protected readonly seats = SEATS;
  protected readonly marker = signal({ x: 0, y: 0 });
  protected readonly tileSize = computed(() =>
    Math.round(Math.max(32, 64 - this.match.round().chain.length * 1.3)),
  );

  private readonly width = signal(window.innerWidth);
  private animatedMoves = 0;

  constructor() {
    afterRenderEffect(() => this.animateLastMove());
    afterRenderEffect(() => this.placeMarker());
  }

  protected updateWidth() {
    this.width.set(window.innerWidth);
  }

  private animateLastMove() {
    const { history } = this.match.round();
    const tile = this.board().lastTileElement();
    if (history.length < this.animatedMoves) this.animatedMoves = 0;
    if (!tile || history.length === this.animatedMoves) return;
    this.animatedMoves = history.length;

    const move = history[history.length - 1];
    if (!move?.tile) return;
    const origin =
      move.player === 0 ? this.hand().rackElement() : this.seatOf(move.player)?.backsElement();
    if (origin) flyTile(tile, origin);
  }

  private placeMarker() {
    this.width();
    this.training.level();
    this.training.question();
    this.room.videos();
    const { turn } = this.match.round();
    if (turn === 0) {
      const actions = this.hand().actionsElement();
      this.marker.set({ x: actions.offsetLeft - 46, y: actions.offsetTop + 22 });
      return;
    }
    const badge = this.seatOf(turn)?.badgeElement();
    if (badge) this.marker.set({ x: badge.offsetLeft + badge.offsetWidth + 4, y: badge.offsetTop });
  }

  private seatOf(player: Player) {
    return this.seatViews().find((seat) => seat.player() === player);
  }
}
