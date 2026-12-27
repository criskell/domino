import { Component, input } from '@angular/core';

@Component({
  selector: 'app-video',
  host: { class: 'block overflow-hidden rounded-xl bg-ink' },
  template: `
    <video
      class="size-full object-cover"
      autoplay
      playsinline
      [muted]="muted()"
      [srcObject]="stream()"
    ></video>
  `,
})
export class VideoView {
  readonly stream = input.required<MediaStream>();
  readonly muted = input(false);
}
