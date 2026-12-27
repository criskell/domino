import { Component, ElementRef, computed, inject, linkedSignal, viewChild } from '@angular/core';
import { Tile, label } from '../../domino/game';
import { Room } from '../../room/room';
import { MatchStore } from '../match-store';
import { TrainingStore } from '../../training/training-store';
import { TileView } from '../../domino/tile-view';
import { VideoView } from '../../room/video-view';

@Component({
  selector: 'app-hand',
  imports: [TileView, VideoView],
  host: {
    class: 'grid justify-items-center gap-2.5 [--tile:62px] [grid-area:me] max-sm:[--tile:34px]!',
  },
  templateUrl: './hand.html',
})
export class Hand {
  protected readonly match = inject(MatchStore);
  private readonly training = inject(TrainingStore);
  protected readonly room = inject(Room);
  private readonly actions = viewChild.required<ElementRef<HTMLElement>>('actions');
  private readonly rack = viewChild.required<ElementRef<HTMLElement>>('rack');
  protected readonly label = label;

  protected readonly warning = linkedSignal({ source: this.match.round, computation: () => '' });
  protected readonly rejected = linkedSignal<unknown, Tile | null>({
    source: this.match.round,
    computation: () => null,
  });

  protected readonly status = computed(() => {
    if (this.match.over()) return 'Fim da mão';
    if (!this.match.myTurn()) return 'Aguarde…';
    if (this.training.question()) return 'Responda para jogar';
    if (this.match.waiting()) return 'Olhe a mesa…';
    return this.warning() || 'Sua vez';
  });

  protected readonly canContinue = computed(() => this.match.waiting() && !this.match.delay());

  protected readonly showPass = computed(
    () => this.match.canAct() && (!this.match.highlight() || this.match.mustPass()),
  );

  protected isDisabled(tile: Tile) {
    return !this.match.canAct() || (this.match.highlight() && !this.match.fits(tile));
  }

  protected tileClass(tile: Tile) {
    if (this.match.pendingTile() === tile) return '-translate-y-3.5';
    if (this.rejected() === tile) return 'animate-shake';
    if (!this.match.highlight()) return 'enabled:hover:-translate-y-2';
    if (!this.match.myTurn()) return '';
    return this.isDisabled(tile)
      ? 'opacity-80 saturate-55'
      : '-translate-y-2 hover:-translate-y-3.5';
  }

  protected chooseTile(tile: Tile) {
    if (!this.match.fits(tile)) {
      this.rejected.set(tile);
      this.warning.set('Essa não encaixa.');
      return;
    }
    this.warning.set('');
    this.match.choose(tile);
  }

  protected tryPass() {
    if (this.match.mustPass()) this.match.passTurn();
    else this.warning.set('Você tem pedra que encaixa.');
  }

  actionsElement() {
    return this.actions().nativeElement;
  }

  rackElement() {
    return this.rack().nativeElement;
  }
}
