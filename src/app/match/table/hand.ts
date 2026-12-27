import { Component, ElementRef, computed, inject, viewChild } from '@angular/core';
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

  protected readonly status = computed(() => {
    if (this.match.over()) return 'Fim da mão';
    if (!this.match.myTurn()) return 'Aguarde…';
    if (this.training.question()) return 'Responda para jogar';
    return this.match.waiting() ? 'Olhe a mesa…' : 'Sua vez';
  });

  protected readonly canContinue = computed(() => this.match.waiting() && !this.match.delay());

  protected readonly showPass = computed(
    () => this.match.mustPass() && !this.training.question() && !this.match.waiting(),
  );

  protected tileClass(tile: Tile) {
    if (!this.match.canSelect(tile)) return this.match.myTurn() ? 'opacity-80 saturate-55' : '';
    return this.match.pendingTile() === tile
      ? '-translate-y-3.5'
      : '-translate-y-2 hover:-translate-y-3.5';
  }

  actionsElement() {
    return this.actions().nativeElement;
  }

  rackElement() {
    return this.rack().nativeElement;
  }
}
