import { Component, computed, inject } from '@angular/core';
import { label } from '../../domino/game';
import { otherPlayers } from '../../domino/inference';
import { MatchStore } from '../match-store';
import { TrainingStore } from '../../training/training-store';
import { TileView } from '../../domino/tile-view';

@Component({
  selector: 'app-result-panel',
  imports: [TileView],
  host: { class: 'panel [--tile:22px]' },
  template: `
    @if (match.over(); as result) {
      <span class="text-sm text-muted">
        {{ result.reason }}
        @if (result.player !== null) {
          · {{ match.names()[result.player] }}
        }
      </span>
      <h2 class="heading">{{ title() }}</h2>
      @for (player of others; track player) {
        <div class="flex flex-wrap items-center justify-center gap-1">
          <span class="mr-1 w-18 text-right text-[.8rem] text-muted">
            {{ match.names()[player] }}
          </span>
          @for (tile of match.round().hands[player]; track label(tile)) {
            <app-tile [a]="tile.a" [b]="tile.b" />
          } @empty {
            <em class="text-sm text-muted">bateu</em>
          }
        </div>
      }
      @if (match.isTraining()) {
        <p class="text-sm text-muted">
          Você conferiu as inferências {{ training.peeks() }} vez(es).
        </p>
      }
      @if (match.isGuest()) {
        <p class="text-sm text-muted">Aguardando o anfitrião.</p>
      } @else {
        <button type="button" class="primary" (click)="match.newRound()">
          {{ match.champion() >= 0 ? 'Nova partida' : 'Próxima mão' }}
        </button>
      }
    }
  `,
})
export class ResultPanel {
  protected readonly match = inject(MatchStore);
  protected readonly training = inject(TrainingStore);
  protected readonly others = otherPlayers;
  protected readonly label = label;

  protected readonly title = computed(() => {
    const result = this.match.over();
    const champion = this.match.champion();
    if (champion >= 0) {
      return champion === 0 ? 'Sua dupla venceu a partida!' : 'Os adversários venceram.';
    }
    if (!result || result.team === null) return 'Empate';
    const side = result.team === 0 ? 'Ponto da sua dupla' : 'Ponto dos adversários';
    return `${side} +${result.points}`;
  });
}
