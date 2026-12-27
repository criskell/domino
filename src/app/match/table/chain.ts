import { Component, ElementRef, inject, viewChildren } from '@angular/core';
import { Placed, label } from '../../domino/game';
import { MatchStore } from '../match-store';
import { TileView } from '../../domino/tile-view';

const sorted = ({ left, right }: Placed) =>
  label({ a: Math.min(left, right), b: Math.max(left, right) });

@Component({
  selector: 'app-chain',
  imports: [TileView],
  host: { class: 'flex flex-wrap items-center justify-center gap-x-[3px] gap-y-2.5' },
  template: `
    @for (tile of match.round().chain; track key(tile)) {
      <app-tile
        class="relative [&.last]:[--edge:#6ecbc5] [&.last]:[--face:#b9f0ec]"
        [a]="tile.left"
        [b]="tile.right"
        [vertical]="tile.left === tile.right"
        [class.last]="match.lastTile() === key(tile)"
      />
    }
  `,
})
export class Chain {
  protected readonly match = inject(MatchStore);
  private readonly tiles = viewChildren(TileView, { read: ElementRef });
  protected readonly key = sorted;

  lastTileElement(): HTMLElement | undefined {
    const last = this.match.round().chain.findIndex((t) => sorted(t) === this.match.lastTile());
    return this.tiles()[last]?.nativeElement;
  }
}
