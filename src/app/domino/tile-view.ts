import { Component, computed, input } from '@angular/core';

const DOTS: number[][] = [
  [],
  [4],
  [0, 8],
  [0, 4, 8],
  [0, 2, 6, 8],
  [0, 2, 4, 6, 8],
  [0, 2, 3, 5, 6, 8],
];

@Component({
  selector: 'app-tile',
  host: {
    class:
      'inline-flex flex-none rounded-[calc(var(--tile,34px)*.26)] bg-(--face,#ffe6d3) shadow-[inset_0_2px_0_#fff9,0_calc(var(--tile,34px)*.14)_0_var(--edge,#eaa98b),0_calc(var(--tile,34px)*.28)_calc(var(--tile,34px)*.3)_#7a4a3326]',
    '[class.flex-col]': 'vertical()',
    '[attr.aria-label]': '"pedra " + a() + "-" + b()',
    role: 'img',
  },
  template: `
    @for (half of halves(); track $index) {
      <span
        class="relative grid size-(--tile,34px) grid-cols-3 grid-rows-3 p-[calc(var(--tile,34px)*.1)]"
        [class]="$index ? (vertical() ? acrossLine : uprightLine) : ''"
      >
        @for (dot of cells; track dot) {
          <i
            class="aspect-square w-[calc(var(--tile,34px)*.2)] place-self-center rounded-full"
            [class]="half.includes(dot) ? pip : ''"
          ></i>
        }
      </span>
    }
  `,
})
export class TileView {
  readonly a = input.required<number>();
  readonly b = input.required<number>();
  readonly vertical = input(false);
  protected readonly pip =
    'bg-[radial-gradient(circle_at_35%_30%,#f07f9d,#c93a63_70%)] shadow-[0_1px_1px_#7a1f3855]';
  protected readonly acrossLine =
    'before:absolute before:-top-0.5 before:inset-x-[16%] before:h-[3px] before:rounded-full before:bg-(--edge,#eaa98b)';
  protected readonly uprightLine =
    'before:absolute before:-left-0.5 before:inset-y-[16%] before:w-[3px] before:rounded-full before:bg-(--edge,#eaa98b)';
  protected readonly cells = [0, 1, 2, 3, 4, 5, 6, 7, 8];
  protected readonly halves = computed(() => [DOTS[this.a()], DOTS[this.b()]]);
}
