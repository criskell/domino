import { Service, computed, linkedSignal, signal } from '@angular/core';
import { Round } from '../domino/game';
import { COUNTING, KINDS, Kind, Question, Stats, isRight, makeQuestion } from './quiz';

export type Level = 'easy' | 'medium' | 'hard';

const STATS_KEY = 'domino-treino-stats';
const MIN_HISTORY_TO_ASK = 3;

function loadStats(): Stats {
  try {
    return JSON.parse(localStorage.getItem(STATS_KEY) ?? '{}');
  } catch {
    return {};
  }
}

@Service()
export class TrainingStore {
  readonly level = signal<Level>('medium');
  readonly quizEvery = signal(2);
  readonly countingOnly = signal(true);

  readonly question = signal<Question | null>(null);
  readonly chosen = linkedSignal<Question | null, string[]>({
    source: this.question,
    computation: () => [],
  });
  readonly answered = linkedSignal<Question | null, boolean | null>({
    source: this.question,
    computation: () => null,
  });

  readonly peeking = signal(false);
  readonly peeks = signal(0);

  private readonly stats = signal<Stats>(loadStats());
  private turns = 0;

  readonly statRows = computed(() =>
    (Object.keys(KINDS) as Kind[]).map((kind) => {
      const stat = this.stats()[kind];
      const text = stat
        ? `${stat.right}/${stat.total} (${Math.round((100 * stat.right) / stat.total)}%)`
        : '—';
      return { name: KINDS[kind], text };
    }),
  );

  startRound() {
    this.turns = 0;
    this.peeks.set(0);
    this.peeking.set(false);
    this.question.set(null);
  }

  countTurn(round: Round) {
    this.turns++;
    const every = this.quizEvery();
    return every > 0 && round.history.length >= MIN_HISTORY_TO_ASK && this.turns % every === 0;
  }

  ask(round: Round) {
    this.peeking.set(false);
    const kinds = this.countingOnly() ? COUNTING : undefined;
    this.question.set(makeQuestion(round, this.stats(), Math.random, kinds));
  }

  toggleOption(option: string) {
    const question = this.question();
    if (!question || this.answered() !== null) return;
    this.chosen.update((chosen) => {
      if (!question.multiple) return [option];
      return chosen.includes(option) ? chosen.filter((c) => c !== option) : [...chosen, option];
    });
  }

  answer() {
    const question = this.question();
    if (!question) return;
    const right = isRight(question, this.chosen());
    this.answered.set(right);
    const stat = this.stats()[question.kind] ?? { right: 0, total: 0 };
    this.stats.update((all) => ({
      ...all,
      [question.kind]: { right: stat.right + Number(right), total: stat.total + 1 },
    }));
    localStorage.setItem(STATS_KEY, JSON.stringify(this.stats()));
  }

  closeQuestion() {
    this.question.set(null);
  }

  togglePeek() {
    if (!this.peeking()) this.peeks.update((n) => n + 1);
    this.peeking.update((open) => !open);
  }

  resetStats() {
    this.stats.set({});
    localStorage.removeItem(STATS_KEY);
  }
}
