import { Component, computed, inject, signal } from '@angular/core';
import { FormField, form, maxLength } from '@angular/forms/signals';
import { Player } from '../domino/game';
import { MatchStore } from '../match/match-store';
import { Room } from './room';
import { VideoView } from './video-view';

const GUEST_SEATS: { seat: Player; name: string }[] = [
  { seat: 2, name: 'meu parceiro' },
  { seat: 1, name: 'adversário à direita' },
  { seat: 3, name: 'adversário à esquerda' },
];

@Component({
  selector: 'app-lobby',
  imports: [FormField, VideoView],
  host: { class: 'card mt-5 block' },
  templateUrl: './lobby.html',
})
export class Lobby {
  protected readonly match = inject(MatchStore);
  protected readonly room = inject(Room);
  private readonly profile = signal({ name: '' });
  protected readonly profileForm = form(this.profile, (path) => maxLength(path.name, 16));
  protected readonly copied = signal(false);
  protected readonly positions: Player[] = [0, 1, 2, 3];

  protected readonly link = computed(
    () => `${location.origin}${location.pathname}#sala=${this.room.code()}`,
  );

  protected readonly freeSeats = computed(() => {
    const taken = this.room.members().map((m) => m.seat);
    return GUEST_SEATS.filter((s) => !taken.includes(s.seat));
  });

  protected enterRoom(event: Event) {
    event.preventDefault();
    const { name } = this.profile();
    if (this.match.invite()) this.room.join(this.match.invite(), name);
    else this.room.host(name);
  }

  protected async copyLink() {
    await navigator.clipboard.writeText(this.link());
    this.copied.set(true);
  }
}
