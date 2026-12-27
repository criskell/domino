import { Component, input, output } from '@angular/core';

export interface Option<T> {
  value: T;
  label: string;
  hint?: string;
}

@Component({
  selector: 'app-segmented',
  host: { class: 'grid gap-1.5', role: 'group', '[attr.aria-label]': 'label()' },
  template: `
    <span class="group-label">{{ label() }}</span>
    <div class="seg">
      @for (option of options(); track option.value) {
        <button
          type="button"
          [title]="option.hint ?? ''"
          [attr.aria-pressed]="selected() === option.value"
          (click)="choose.emit(option.value)"
        >
          {{ option.label }}
        </button>
      }
    </div>
  `,
})
export class Segmented<T> {
  readonly label = input.required<string>();
  readonly options = input.required<Option<T>[]>();
  readonly selected = input.required<T>();
  readonly choose = output<T>();
}
