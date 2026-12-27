import { Component, inject } from '@angular/core';
import { MatchStore, Mode } from '../match/match-store';
import { TileView } from '../domino/tile-view';

const MODES: { id: Mode; title: string; text: string; tile: [number, number]; color: string }[] = [
  {
    id: 'train',
    title: 'Treino',
    text: 'Conte as pedras, lembre os passes e confira suas inferências.',
    tile: [6, 6],
    color: 'bg-[#dcf6f4] shadow-[0_6px_0_#8fd6d1]',
  },
  {
    id: 'bots',
    title: 'Prática com bots',
    text: 'Uma partida valendo, sem perguntas e sem ajuda.',
    tile: [5, 3],
    color: 'bg-[#ffeadb] shadow-[0_6px_0_#eaa98b]',
  },
  {
    id: 'friends',
    title: 'Com amigos',
    text: 'Crie uma sala com vídeo e áudio e jogue em dupla.',
    tile: [4, 2],
    color: 'bg-[#fde4ea] shadow-[0_6px_0_#e795ab]',
  },
];

@Component({
  selector: 'app-menu',
  imports: [TileView],
  host: { class: 'grid justify-items-center gap-8 py-10 text-center' },
  template: `
    <div class="flex gap-2" aria-hidden="true">
      <app-tile class="-rotate-12 [--tile:34px]" [a]="6" [b]="4" [vertical]="true" />
      <app-tile
        class="-translate-y-3 [--edge:#6ecbc5] [--face:#b9f0ec] [--tile:34px]"
        [a]="6"
        [b]="6"
        [vertical]="true"
      />
      <app-tile class="rotate-12 [--tile:34px]" [a]="6" [b]="5" [vertical]="true" />
    </div>
    <div>
      <h1 class="text-6xl font-black">Carroça</h1>
      <p class="mt-1 text-lg text-muted">Dominó para treinar a cabeça</p>
    </div>
    <div class="grid w-full max-w-4xl gap-5 sm:grid-cols-3">
      @for (mode of modes; track mode.id) {
        <button
          type="button"
          class="grid content-start justify-items-center gap-3 rounded-[28px] p-6 transition-transform hover:-translate-y-2"
          [class]="mode.color"
          (click)="match.select(mode.id)"
        >
          <app-tile class="[--face:#fff] [--tile:40px]" [a]="mode.tile[0]" [b]="mode.tile[1]" />
          <span class="text-xl font-black">{{ mode.title }}</span>
          <span class="text-sm">{{ mode.text }}</span>
        </button>
      }
    </div>
  `,
})
export class Menu {
  protected readonly match = inject(MatchStore);
  protected readonly modes = MODES;
}
