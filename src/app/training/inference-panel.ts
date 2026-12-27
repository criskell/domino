import { Component, computed, inject } from '@angular/core';
import { NUMBERS, has, label } from '../domino/game';
import { odds, otherPlayers, playedTiles, voids } from '../domino/inference';
import { MatchStore } from '../match/match-store';
import { TileView } from '../domino/tile-view';

@Component({
  selector: 'app-inference-panel',
  imports: [TileView],
  host: { class: 'card block' },
  templateUrl: './inference-panel.html',
})
export class InferencePanel {
  protected readonly match = inject(MatchStore);
  protected readonly numbers = NUMBERS;
  protected readonly others = otherPlayers;
  protected readonly label = label;

  protected readonly counts = computed(() => {
    const played = playedTiles(this.match.round().history);
    return NUMBERS.map((n) => played.filter((t) => has(t, n)).length);
  });

  protected readonly missing = computed(() => {
    const blocked = voids(this.match.round().history);
    return otherPlayers.map((p) => [...blocked[p]].sort().join(', ') || 'nenhum');
  });

  protected readonly rows = computed(() => {
    const { hands, history } = this.match.round();
    return odds(hands[0], history);
  });

  protected cellClass(chance: number) {
    if (chance === 1) return 'font-bold text-teal';
    return chance === 0 ? 'text-[#c4b5aa]' : '';
  }
}
