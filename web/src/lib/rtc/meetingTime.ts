import type { Room } from 'livekit-client';

/**
 * When the meeting started for everyone in it: the media server's creation
 * time of the room. livekit-client keeps that record private, so it is read
 * here, in one place, and a client upgrade that moves it fails the clock spec.
 */
export function meetingStartedAt(room: Room): number | undefined {
  const info = (
    room as unknown as { roomInfo?: { creationTimeMs?: bigint; creationTime?: bigint } }
  ).roomInfo;
  const ms = Number(info?.creationTimeMs ?? 0n) || Number(info?.creationTime ?? 0n) * 1000;
  return ms > 0 ? ms : undefined;
}

/** H:MM:SS. The server's and this device's clocks differ a little, so never negative. */
export function formatDuration(ms: number): string {
  const seconds = Math.max(0, Math.floor(ms / 1000));
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${Math.floor(seconds / 3600)}:${pad(Math.floor(seconds / 60) % 60)}:${pad(seconds % 60)}`;
}
