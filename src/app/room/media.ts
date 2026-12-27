function silentTrack() {
  return new AudioContext().createMediaStreamDestination().stream.getAudioTracks()[0];
}

function blankTrack() {
  const canvas = Object.assign(document.createElement('canvas'), { width: 4, height: 3 });
  canvas.getContext('2d')!.fillRect(0, 0, 4, 3);
  return canvas.captureStream(1).getVideoTracks()[0];
}

export async function openMedia() {
  const ask = (c: MediaStreamConstraints) =>
    navigator.mediaDevices.getUserMedia(c).catch(() => null);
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

export async function safetyCode(connection: RTCPeerConnection) {
  const prints = [connection.localDescription, connection.remoteDescription]
    .map((d) => d?.sdp.match(/a=fingerprint:(.*)/)?.[1].trim() ?? '')
    .sort()
    .join('|');
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(prints));
  return String(new DataView(hash).getUint32(0) % 10000).padStart(4, '0');
}
