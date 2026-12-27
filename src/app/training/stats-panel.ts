import { Component, inject } from '@angular/core';
import { TrainingStore } from './training-store';

@Component({
  selector: 'app-stats-panel',
  host: { class: 'block' },
  template: `
    <details class="card">
      <summary class="cursor-pointer text-sm font-extrabold">Seu desempenho</summary>
      <table class="my-3">
        <tbody>
          @for (row of training.statRows(); track row.name) {
            <tr>
              <th class="cell font-normal text-muted">{{ row.name }}</th>
              <td class="cell">{{ row.text }}</td>
            </tr>
          }
        </tbody>
      </table>
      <button type="button" class="outlined" (click)="training.resetStats()">Zerar</button>
    </details>
  `,
})
export class StatsPanel {
  protected readonly training = inject(TrainingStore);
}
