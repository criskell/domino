import { Component, computed, inject, signal } from '@angular/core';
import { MatchStore } from './match-store';
import { Level, TrainingStore } from '../training/training-store';
import { Option, Segmented } from '../shared/segmented';
import { TileView } from '../domino/tile-view';

const LEVELS: Option<Level>[] = [
  { value: 'easy', label: 'Fácil', hint: 'Mesa e histórico' },
  { value: 'medium', label: 'Médio', hint: 'Só a mesa' },
  { value: 'hard', label: 'Difícil', hint: 'Só as pontas' },
];
const DRILLS: Option<boolean>[] = [
  { value: true, label: 'Contagem', hint: 'Perguntas de contagem com a mesa à vista' },
  { value: false, label: 'Memória', hint: 'Todas as perguntas com a mesa coberta' },
];
const FREQUENCIES: Option<number>[] = [
  { value: 0, label: 'Não' },
  { value: 4, label: '4ª' },
  { value: 2, label: '2ª' },
  { value: 1, label: 'Toda' },
];
const HIGHLIGHTS: Option<boolean>[] = [
  { value: true, label: 'Sim', hint: 'Marca as pedras que encaixam' },
  { value: false, label: 'Não', hint: 'Você descobre quais encaixam' },
];
const ON_CLICK: Option<number> = { value: 0, label: 'No clique' };
const SPEEDS: Option<number>[] = [
  { value: 3500, label: 'Lento' },
  { value: 2200, label: 'Normal' },
  { value: 1200, label: 'Rápido' },
];

@Component({
  selector: 'app-header',
  imports: [Segmented, TileView],
  host: { class: 'flex flex-wrap items-center justify-between gap-3' },
  template: `
    <button type="button" class="flex items-center gap-3" (click)="match.backToMenu()">
      <app-tile class="-rotate-12 [--tile:18px]" [a]="6" [b]="6" [vertical]="true" />
      <span class="text-2xl font-black">Carroça</span>
    </button>
    <div class="flex gap-2">
      <button type="button" class="pill" [attr.aria-expanded]="open()" (click)="open.set(!open())">
        Ajustes
      </button>
      <button type="button" class="pill" (click)="match.backToMenu()">Menu</button>
    </div>
    @if (open()) {
      <div class="flex w-full flex-wrap justify-end gap-3.5">
        @if (match.isTraining()) {
          <app-segmented
            label="Dificuldade"
            [options]="levels"
            [selected]="training.level()"
            (choose)="training.level.set($event)"
          />
          <app-segmented
            label="Treino"
            [options]="drills"
            [selected]="training.countingOnly()"
            (choose)="training.countingOnly.set($event)"
          />
          <app-segmented
            label="Pergunta a cada vez"
            [options]="frequencies"
            [selected]="training.quizEvery()"
            (choose)="training.quizEvery.set($event)"
          />
        }
        <app-segmented
          label="Destacar jogadas"
          [options]="highlights"
          [selected]="match.highlight()"
          (choose)="match.highlight.set($event)"
        />
        @if (!match.isGuest()) {
          <app-segmented
            label="Ritmo"
            [options]="speeds()"
            [selected]="match.delay()"
            (choose)="match.setSpeed($event)"
          />
        }
      </div>
    }
  `,
})
export class Header {
  protected readonly match = inject(MatchStore);
  protected readonly training = inject(TrainingStore);
  protected readonly open = signal(false);
  protected readonly levels = LEVELS;
  protected readonly drills = DRILLS;
  protected readonly frequencies = FREQUENCIES;
  protected readonly highlights = HIGHLIGHTS;
  protected readonly speeds = computed(() =>
    this.match.mode() === 'friends' ? SPEEDS : [ON_CLICK, ...SPEEDS],
  );
}
