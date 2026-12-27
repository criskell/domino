import { Component, input } from '@angular/core';
import { Player } from '../../domino/game';
import { TileView } from '../../domino/tile-view';

@Component({
  selector: 'app-turn-marker',
  imports: [TileView],
  host: {
    class:
      'pointer-events-none absolute -top-[22px] left-0 z-10 transition-transform duration-700 ease-[cubic-bezier(.45,-.25,.25,1.3)]',
    'aria-hidden': 'true',
    '[style.transform]': '"translate(" + position().x + "px, " + position().y + "px)"',
  },
  template: `
    @for (current of [turn()]; track current) {
      <span
        class="block rotate-12 animate-hop [--edge:#8a6fa8] [--face:var(--color-ink)] [--tile:17px]"
      >
        <app-tile [a]="0" [b]="0" [vertical]="true" />
      </span>
    }
  `,
})
export class TurnMarker {
  readonly turn = input.required<Player>();
  readonly position = input.required<{ x: number; y: number }>();
}
