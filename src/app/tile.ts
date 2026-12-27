import { Component, computed, input } from '@angular/core';

const DOTS: number[][] = [[], [4], [0, 8], [0, 4, 8], [0, 2, 6, 8], [0, 2, 4, 6, 8], [0, 2, 3, 5, 6, 8]];

@Component({
  selector: 'app-tile',
  host: { '[class.vertical]': 'vertical()', '[attr.aria-label]': '"pedra " + a() + "-" + b()', role: 'img' },
  template: `
    @for (half of halves(); track $index) {
      <span class="half">
        @for (dot of cells; track dot) {
          <i [class.on]="half.includes(dot)"></i>
        }
      </span>
    }
  `,
  styles: `
    :host {
      --u: var(--tile, 34px);
      --face: #ffe6d3;
      --edge: #eaa98b;
      display: inline-flex;
      flex: none;
      border-radius: calc(var(--u) * .26);
      background: var(--face);
      box-shadow:
        inset 0 2px 0 #fff9,
        0 calc(var(--u) * .14) 0 var(--edge),
        0 calc(var(--u) * .28) calc(var(--u) * .3) #7a4a3326;
    }
    :host(.vertical) { flex-direction: column; }
    .half {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      grid-template-rows: repeat(3, 1fr);
      width: var(--u);
      height: var(--u);
      padding: calc(var(--u) * .1);
      box-sizing: border-box;
      position: relative;
    }
    .half + .half::before {
      content: '';
      position: absolute;
      left: -2px;
      top: 16%;
      bottom: 16%;
      width: 3px;
      border-radius: 3px;
      background: var(--edge);
    }
    :host(.vertical) .half + .half::before {
      top: -2px;
      bottom: auto;
      left: 16%;
      right: 16%;
      width: auto;
      height: 3px;
    }
    i { place-self: center; width: calc(var(--u) * .2); aspect-ratio: 1; border-radius: 50%; }
    i.on { background: radial-gradient(circle at 35% 30%, #f07f9d, #c93a63 70%); box-shadow: 0 1px 1px #7a1f3855; }
  `,
})
export class TileView {
  readonly a = input.required<number>();
  readonly b = input.required<number>();
  readonly vertical = input(false);
  protected readonly cells = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  protected readonly halves = computed(() => [DOTS[this.a()], DOTS[this.b()]]);
}
