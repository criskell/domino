import { Component, inject } from '@angular/core';
import { label } from '../domino/game';
import { MatchStore } from './match-store';

@Component({
  selector: 'app-history-panel',
  host: { class: 'card block' },
  template: `
    <h2 class="heading mb-3">Histórico</h2>
    <ol class="flex flex-wrap gap-x-5 gap-y-1 text-sm text-muted">
      @for (event of match.round().history; track $index) {
        <li>
          {{ match.names()[event.player] }}
          @if (event.tile) {
            <b class="text-ink">{{ label(event.tile) }}</b>
          } @else {
            passou em <b class="text-ink">{{ event.ends?.[0] }} e {{ event.ends?.[1] }}</b>
          }
        </li>
      }
    </ol>
  `,
})
export class HistoryPanel {
  protected readonly match = inject(MatchStore);
  protected readonly label = label;
}
