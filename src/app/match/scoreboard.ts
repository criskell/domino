import { Component, computed, inject } from '@angular/core';
import { MatchStore } from './match-store';
import { TrainingStore } from '../training/training-store';

@Component({
  selector: 'app-scoreboard',
  host: { class: 'mt-5 mb-4 flex items-center gap-2.5 max-sm:flex-wrap', 'aria-label': 'Placar' },
  template: `
    <span class="score bg-[#bfeeea] shadow-[0_4px_0_#8fd6d1]"
      >Nós <b>{{ match.score()[0] }}</b></span
    >
    <span class="score bg-[#f9c3d0] shadow-[0_4px_0_#e795ab]"
      >Eles <b>{{ match.score()[1] }}</b></span
    >
    <span class="score ml-auto bg-white shadow-[0_4px_0_var(--color-sand)]">
      Pontas
      <b>{{ openEnds() }}</b>
    </span>
  `,
})
export class Scoreboard {
  protected readonly match = inject(MatchStore);
  private readonly training = inject(TrainingStore);

  protected readonly openEnds = computed(() => {
    const ends = this.match.ends();
    const covered = this.training.question() && !this.training.countingOnly();
    return ends && !covered ? `${ends[0]} e ${ends[1]}` : '–';
  });
}
