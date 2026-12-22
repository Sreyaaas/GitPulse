import { audio, perform, type Part } from "./audio";

/** MP4 first: Instagram, TikTok, X and WhatsApp all refuse WebM. */
const TYPES = ["video/mp4;codecs=avc1.640028,mp4a.40.2", "video/mp4;codecs=avc1.640028,opus", "video/mp4", "video/webm;codecs=vp9,opus", "video/webm"];

export function videoType(): string | null {
  if (typeof MediaRecorder === "undefined" || !("captureStream" in HTMLCanvasElement.prototype)) return null;
  return TYPES.find((t) => MediaRecorder.isTypeSupported(t)) ?? null;
}

export interface Recording {
  /** Position in steps, read from the audio clock so picture and sound stay together. */
  beat: () => number;
  seconds: number;
  done: Promise<Blob | null>;
  cancel: () => void;
}

/** Films the canvas while the beat plays, in real time. Resolves to null when cancelled. */
export async function record(canvas: HTMLCanvasElement, parts: Part[], steps: number): Promise<Recording> {
  const mimeType = videoType();
  if (!mimeType) throw new Error("This browser cannot record video.");
  const ctx = audio();
  await ctx.resume();
  const dest = ctx.createMediaStreamDestination();
  const stream = canvas.captureStream(30);
  dest.stream.getAudioTracks().forEach((t) => stream.addTrack(t));
  const rec = new MediaRecorder(stream, { mimeType, videoBitsPerSecond: 8_000_000, audioBitsPerSecond: 192_000 });
  const chunks: Blob[] = [];
  let cancelled = false;
  rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);

  const run = perform(parts, steps, [dest, ctx.destination]);
  const finish = () => {
    clearTimeout(timer);
    if (rec.state !== "inactive") rec.stop();
  };
  const cancel = () => {
    cancelled = true;
    finish();
  };
  // A hidden tab stops drawing, which would freeze the picture while the sound runs on.
  const hidden = () => document.hidden && cancel();
  document.addEventListener("visibilitychange", hidden);

  const done = new Promise<Blob | null>((ok, no) => {
    const tidy = () => {
      document.removeEventListener("visibilitychange", hidden);
      run.stop();
      stream.getTracks().forEach((t) => t.stop());
    };
    rec.onstop = () => {
      tidy();
      ok(cancelled || !chunks.length ? null : new Blob(chunks, { type: mimeType.split(";")[0] }));
    };
    rec.onerror = () => {
      tidy();
      no(new Error("Recording stopped unexpectedly."));
    };
  });
  rec.start(1000);
  const seconds = run.end - ctx.currentTime + 0.5;
  const timer = setTimeout(finish, seconds * 1000);
  return { beat: () => Math.min(steps - 0.001, Math.max(0, (ctx.currentTime - run.start) / run.step)), seconds, done, cancel };
}
