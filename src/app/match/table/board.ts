import { Component, computed, inject, viewChild } from '@angular/core';
import { MatchStore } from '../match-store';
import { TrainingStore } from '../../training/training-store';
import { Chain } from './chain';
import { QuizPanel } from '../../training/quiz-panel';
import { ResultPanel } from './result-panel';

type View = 'result' | 'quiz' | 'empty' | 'ends' | 'chain';

@Component({
  selector: 'app-board',
  imports: [Chain, QuizPanel, ResultPanel],
  host: {
    class: 'grid min-h-64 place-items-center content-center gap-4.5 [grid-area:board]',
    'aria-label': 'Mesa',
  },
  template: `
    @if (chainAbovePanel()) {
      <app-chain />
    }
    @if (passAlert(); as alert) {
      <p
        class="rounded-2xl bg-[#fde4ea] px-5 py-2.5 text-lg font-extrabold text-raspberry-dark shadow-[0_4px_0_#e795ab]"
        role="status"
      >
        <b>{{ match.names()[alert.player] }}</b> passou: {{ alert.text }}
      </p>
    }
    @switch (view()) {
      @case ('result') {
        <app-result-panel />
      }
      @case ('quiz') {
        <app-quiz-panel />
      }
      @case ('empty') {
        <p class="text-sm text-muted">Aguardando a saída…</p>
      }
      @case ('ends') {
        <div class="flex gap-10">
          @for (end of match.ends(); track $index) {
            <span
              class="grid size-[90px] place-items-center rounded-3xl bg-[#fbeee4] text-5xl font-black shadow-[0_6px_0_#eaa98b]"
              >{{ end }}</span
            >
          }
        </div>
      }
      @case ('chain') {
        <app-chain />
      }
    }
  `,
})
export class Board {
  protected readonly match = inject(MatchStore);
  private readonly training = inject(TrainingStore);
  private readonly chain = viewChild(Chain);

  protected readonly view = computed<View>(() => {
    if (this.match.over()) return 'result';
    if (this.training.question()) return 'quiz';
    if (!this.match.ends()) return 'empty';
    return this.match.isTraining() && this.training.level() === 'hard' ? 'ends' : 'chain';
  });

  protected readonly chainAbovePanel = computed(
    () => this.view() === 'result' || (this.view() === 'quiz' && this.training.countingOnly()),
  );

  protected readonly passAlert = computed(() =>
    this.training.question() || this.match.over() ? null : this.match.justPassed(),
  );

  lastTileElement() {
    return this.chain()?.lastTileElement();
  }
}
