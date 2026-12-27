import { Component, ElementRef, computed, inject, input, viewChild } from '@angular/core';
import { Player, label } from '../../domino/game';
import { Room } from '../../room/room';
import { MatchStore } from '../match-store';
import { TrainingStore } from '../../training/training-store';
import { VideoView } from '../../room/video-view';

const PARTNER: Player = 2;

@Component({
  selector: 'app-seat',
  imports: [VideoView],
  host: {
    class: 'group grid justify-items-center gap-1 text-center',
    '[style.grid-area]': 'area()',
    '[attr.data-active]': 'active() ? "" : null',
  },
  templateUrl: './seat.html',
})
export class Seat {
  readonly player = input.required<Player>();
  readonly area = input.required<string>();

  protected readonly match = inject(MatchStore);
  private readonly room = inject(Room);
  protected readonly training = inject(TrainingStore);
  private readonly badge = viewChild.required<ElementRef<HTMLElement>>('badge');
  private readonly backs = viewChild.required<ElementRef<HTMLElement>>('backs');

  protected readonly partner = computed(() => this.player() === PARTNER);
  protected readonly hand = computed(() => this.match.round().hands[this.player()]);
  protected readonly video = computed(() => this.room.videos()[this.player()]);
  protected readonly active = computed(
    () => !this.match.over() && this.match.round().turn === this.player(),
  );
  protected readonly lastAction = computed(() => {
    if (this.training.question() || this.match.over()) return null;
    const event = this.match.lastActions()[this.player()];
    if (!event) return null;
    return { passed: !event.tile, text: event.tile ? `jogou ${label(event.tile)}` : 'passou' };
  });

  badgeElement() {
    return this.badge().nativeElement;
  }

  backsElement() {
    return this.backs().nativeElement;
  }
}
