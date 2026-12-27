import { signal } from '@angular/core';
import { DataConnection, MediaConnection, Peer } from 'peerjs';
import { Player, Round, Side, Tile } from '../engine/game';

export interface Member {
  seat: Player;
  id: string;
  name: string;
}
export type Action = { type: 'play'; tile: Tile; side: Side } | { type: 'pass' };
export interface State {
  type: 'state';
  round: Round;
  score: [number, number];
}
type Message =
  | State
  | Action
  | { type: 'join'; name: string }
  | { type: 'roster'; members: Member[]; you: Player }
  | { type: 'denied' };

export interface RoomEvents {
  state(state: State): void;
  action(seat: Player, action: Action): void;
  seats(): void;
}

const ALPHABET = 'abcdefghjkmnpqrstuvwxyz23456789';
const PREFIX = 'domino-';
const clean = (name: unknown) => String(name ?? '').trim().slice(0, 16) || 'Jogador';

function randomCode() {
  return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => ALPHABET[b % 31]).join('');
}

function silentTrack() {
  return new AudioContext().createMediaStreamDestination().stream.getAudioTracks()[0];
}

function blankTrack() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 4, height: 3 });
  canvas.getContext('2d')!.fillRect(0, 0, 4, 3);
  return canvas.captureStream(1).getVideoTracks()[0];
}

async function openMedia() {
  const ask = (c: MediaStreamConstraints) => navigator.mediaDevices.getUserMedia(c).catch(() => null);
  const video = { width: 320, height: 240 };
  const both = await ask({ audio: true, video });
  const audio = both ?? (await ask({ audio: true }));
  const camera = both ?? (await ask({ video }));
  return {
    stream: new MediaStream([
      audio?.getAudioTracks()[0] ?? silentTrack(),
      camera?.getVideoTracks()[0] ?? blankTrack(),
    ]),
    hasAudio: !!audio,
    hasVideo: !!camera,
  };
}

async function safetyCode(connection: RTCPeerConnection) {
  const prints = [connection.localDescription, connection.remoteDescription]
    .map((d) => d?.sdp.match(/a=fingerprint:(.*)/)?.[1].trim() ?? '')
    .sort()
    .join('|');
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(prints));
  return String(new DataView(hash).getUint32(0) % 10000).padStart(4, '0');
}

export class Room {
  readonly status = signal<'idle' | 'connecting' | 'waiting' | 'open'>('idle');
  readonly error = signal('');
  readonly isHost = signal(false);
  readonly code = signal('');
  readonly seat = signal<Player>(0);
  readonly members = signal<Member[]>([]);
  readonly requests = signal<{ id: string; name: string }[]>([]);
  readonly local = signal<MediaStream | null>(null);
  readonly streams = signal<Record<string, MediaStream>>({});
  readonly codes = signal<Record<string, string>>({});
  readonly mic = signal(true);
  readonly camera = signal(true);

  private peer?: Peer;
  private links = new Map<string, DataConnection>();
  private calls = new Map<string, MediaConnection>();
  private incoming = new Map<string, MediaConnection>();

  constructor(private readonly events: RoomEvents) {}

  async host(name: string) {
    this.isHost.set(true);
    this.code.set(randomCode());
    if (!(await this.start(PREFIX + this.code()))) return;
    this.peer!.on('open', (id) => {
      this.members.set([{ seat: 0, id, name: clean(name) }]);
      this.status.set('open');
    });
    this.peer!.on('connection', (link) => this.greet(link));
  }

  async join(code: string, name: string) {
    this.isHost.set(false);
    this.code.set(code);
    if (!(await this.start())) return;
    this.peer!.on('open', () => {
      const link = this.peer!.connect(PREFIX + code, { reliable: true });
      this.links.set(link.peer, link);
      link.on('open', () => {
        this.status.set('waiting');
        link.send({ type: 'join', name: clean(name) });
      });
      link.on('data', (data) => this.fromHost(data as Message));
      link.on('close', () => this.fail('A sala foi encerrada.'));
    });
  }

  approve(id: string, seat: Player) {
    const request = this.requests().find((r) => r.id === id);
    if (!request || this.members().some((m) => m.seat === seat)) return;
    this.requests.update((list) => list.filter((r) => r.id !== id));
    this.members.update((list) => [...list, { seat, id, name: request.name }]);
    this.publish();
  }

  reject(id: string) {
    this.requests.update((list) => list.filter((r) => r.id !== id));
    this.links.get(id)?.send({ type: 'denied' });
  }

  send(action: Action) {
    for (const link of this.links.values()) link.send(action);
  }

  sendState(member: Member, state: State) {
    this.links.get(member.id)?.send(state);
  }

  toggle(kind: 'mic' | 'camera') {
    const flag = kind === 'mic' ? this.mic : this.camera;
    flag.update((on) => !on);
    const stream = this.local();
    const tracks = kind === 'mic' ? stream?.getAudioTracks() : stream?.getVideoTracks();
    tracks?.forEach((t) => (t.enabled = flag()));
  }

  leave() {
    const peer = this.peer;
    this.peer = undefined;
    peer?.destroy();
    this.local()?.getTracks().forEach((t) => t.stop());
    this.local.set(null);
    this.links.clear();
    this.calls.clear();
    this.incoming.clear();
    this.members.set([]);
    this.requests.set([]);
    this.streams.set({});
    this.codes.set({});
    this.seat.set(0);
    this.status.set('idle');
  }

  private async start(id?: string) {
    this.error.set('');
    this.status.set('connecting');
    const media = await openMedia();
    if (this.status() !== 'connecting') {
      media.stream.getTracks().forEach((t) => t.stop());
      return false;
    }
    this.local.set(media.stream);
    this.mic.set(media.hasAudio);
    this.camera.set(media.hasVideo);
    this.peer = id ? new Peer(id) : new Peer();
    this.peer.on('call', (call) => {
      this.incoming.set(call.peer, call);
      this.connectMedia();
    });
    this.peer.on('error', (e) =>
      this.fail(e.type === 'peer-unavailable' ? 'Sala não encontrada.' : 'Falha na conexão.'),
    );
    return true;
  }

  private fail(message: string) {
    if (!this.peer) return;
    this.leave();
    this.error.set(message);
  }

  private greet(link: DataConnection) {
    link.on('data', (data) => {
      const message = data as Message;
      const member = this.members().find((m) => m.id === link.peer);
      if (message?.type === 'join' && !member && this.links.size < 8) {
        this.links.set(link.peer, link);
        this.requests.update((list) => [
          ...list.filter((r) => r.id !== link.peer),
          { id: link.peer, name: clean(message.name) },
        ]);
      } else if (member && (message?.type === 'play' || message?.type === 'pass')) {
        this.events.action(member.seat, message);
      }
    });
    link.on('close', () => this.drop(link.peer));
  }

  private drop(id: string) {
    this.links.delete(id);
    this.requests.update((list) => list.filter((r) => r.id !== id));
    if (!this.members().some((m) => m.id === id)) return;
    this.members.update((list) => list.filter((m) => m.id !== id));
    this.publish();
  }

  private publish() {
    for (const member of this.members().slice(1)) {
      this.links
        .get(member.id)
        ?.send({ type: 'roster', members: this.members(), you: member.seat });
    }
    this.connectMedia();
    this.events.seats();
  }

  private fromHost(message: Message) {
    if (message.type === 'roster') {
      this.seat.set(message.you);
      this.members.set(message.members);
      this.status.set('open');
      this.connectMedia();
    } else if (message.type === 'state') {
      this.events.state(message);
    } else if (message.type === 'denied') {
      this.fail('O anfitrião não aceitou a entrada.');
    }
  }

  private connectMedia() {
    const stream = this.local();
    if (!this.peer || !stream) return;
    const others = this.members().filter((m) => m.id !== this.peer!.id);
    for (const [id, call] of this.calls) {
      if (!others.some((m) => m.id === id)) {
        this.calls.delete(id);
        call.close();
        this.streams.update(({ [id]: _, ...rest }) => rest);
      }
    }
    for (const member of others) {
      if (this.calls.has(member.id)) continue;
      if (member.seat > this.seat()) {
        this.watch(this.peer.call(member.id, stream));
      } else {
        const call = this.incoming.get(member.id);
        if (!call) continue;
        this.incoming.delete(member.id);
        call.answer(stream);
        this.watch(call);
      }
    }
  }

  private watch(call: MediaConnection) {
    this.calls.set(call.peer, call);
    call.on('stream', (remote) => this.streams.update((all) => ({ ...all, [call.peer]: remote })));
    const connection = call.peerConnection;
    const sign = async () => {
      if (connection.signalingState !== 'stable' || !connection.remoteDescription) return;
      const code = await safetyCode(connection);
      this.codes.update((all) => ({ ...all, [call.peer]: code }));
    };
    connection.addEventListener('signalingstatechange', sign);
    connection.addEventListener('connectionstatechange', sign);
  }
}
