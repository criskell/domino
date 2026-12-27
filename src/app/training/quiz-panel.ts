import { Component, inject } from '@angular/core';
import { TrainingStore } from './training-store';

@Component({
  selector: 'app-quiz-panel',
  host: { class: 'panel', 'aria-live': 'polite' },
  template: `
    @if (training.question(); as question) {
      <span class="text-sm text-muted">
        {{ training.countingOnly() ? 'Conte olhando a mesa' : 'Mesa coberta · responda de cabeça' }}
      </span>
      <h2 class="heading">{{ question.text }}</h2>
      <div class="flex flex-wrap justify-center gap-1.5">
        @for (option of question.options; track option) {
          <button
            type="button"
            class="option"
            [class]="
              training.answered() !== null && question.answer.includes(option)
                ? 'outline-3 outline-teal'
                : ''
            "
            [attr.aria-pressed]="training.chosen().includes(option)"
            (click)="training.toggleOption(option)"
          >
            {{ option }}
          </button>
        }
      </div>
      @if (training.answered() === null) {
        <button
          type="button"
          class="primary"
          [disabled]="!question.multiple && !training.chosen().length"
          (click)="training.answer()"
        >
          Responder
        </button>
      } @else {
        <p
          class="font-extrabold"
          [class]="training.answered() ? 'text-teal' : 'text-raspberry-dark'"
        >
          {{
            training.answered()
              ? 'Acertou!'
              : 'Errou. Resposta: ' + (question.answer.join(', ') || 'nenhuma')
          }}
        </p>
        <button type="button" class="primary" (click)="training.closeQuestion()">Continuar</button>
      }
    }
  `,
})
export class QuizPanel {
  protected readonly training = inject(TrainingStore);
}
