import { Component, computed, inject } from '@angular/core';
import { MatchStore } from './match/match-store';
import { TrainingStore } from './training/training-store';
import { Header } from './match/header';
import { Lobby } from './room/lobby';
import { Menu } from './menu/menu';
import { HistoryPanel } from './match/history-panel';
import { InferencePanel } from './training/inference-panel';
import { StatsPanel } from './training/stats-panel';
import { Scoreboard } from './match/scoreboard';
import { Table } from './match/table/table';

@Component({
  selector: 'app-root',
  imports: [Header, HistoryPanel, InferencePanel, Lobby, Menu, Scoreboard, StatsPanel, Table],
  host: { class: 'mx-auto block max-w-[1500px] px-4 pt-5 pb-12' },
  templateUrl: './app.html',
})
export class App {
  protected readonly match = inject(MatchStore);
  protected readonly training = inject(TrainingStore);

  protected readonly canPeek = computed(
    () => this.match.isTraining() && !this.training.question() && !this.match.over(),
  );

  protected readonly showInferences = computed(
    () => this.match.isTraining() && this.training.peeking() && !this.training.question(),
  );

  protected readonly showHistory = computed(() => {
    const revealed = this.match.isTraining() && this.training.level() === 'easy';
    return this.match.atTable() && !this.training.question() && (revealed || !!this.match.over());
  });
}
