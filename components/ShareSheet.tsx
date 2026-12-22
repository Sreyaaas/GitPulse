"use client";
import { useEffect, useRef, useState } from "react";
import type { Part } from "@/lib/audio";
import { record, videoType, type Recording } from "@/lib/record";
import { FORMATS, still, type FormatId, type Painter } from "@/lib/shareArt";
import { copyText, useMounted } from "@/lib/store";
import { download } from "./Sequencer";

export interface ShareProps {
  onClose: () => void;
  title: string;
  caption: string;
  /** Page to link to, starting with a slash. */
  path: string;
  filename: string;
  /** Must be stable while the sheet is open. */
  makePainter: (format: FormatId) => Promise<Painter>;
  parts: Part[];
  steps: number;
  bpm: number;
}

const SOCIALS: { name: string; href: (text: string, url: string) => string }[] = [
  { name: "X", href: (t, u) => `https://x.com/intent/post?${new URLSearchParams({ text: t, url: u })}` },
  { name: "LinkedIn", href: (_, u) => `https://www.linkedin.com/sharing/share-offsite/?${new URLSearchParams({ url: u })}` },
  { name: "WhatsApp", href: (t, u) => `https://wa.me/?text=${encodeURIComponent(`${t} ${u}`)}` },
  { name: "Threads", href: (t, u) => `https://www.threads.net/intent/post?text=${encodeURIComponent(`${t} ${u}`)}` },
  { name: "Bluesky", href: (t, u) => `https://bsky.app/intent/compose?text=${encodeURIComponent(`${t} ${u}`)}` },
  { name: "Reddit", href: (t, u) => `https://www.reddit.com/submit?${new URLSearchParams({ url: u, title: t })}` },
  { name: "Facebook", href: (_, u) => `https://www.facebook.com/sharer/sharer.php?${new URLSearchParams({ u })}` },
];

const canShareFile = (f: File) => typeof navigator.share === "function" && !!navigator.canShare?.({ files: [f] });

/** Mount only while open: opening it is what starts the preview. */
export function ShareSheet({ onClose, title, caption, path, filename, makePainter, parts, steps, bpm }: ShareProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const live = useRef<Recording | null>(null);
  const [format, setFormat] = useState<FormatId>("story");
  const [painter, setPainter] = useState<{ format: FormatId; paint: Painter } | null>(null);
  const [text, setText] = useState(caption);
  const [video, setVideo] = useState<Blob | null>(null);
  const [left, setLeft] = useState<number | null>(null);
  const [note, setNote] = useState("");
  const mounted = useMounted();
  const type = mounted ? videoType() : null;
  const recording = left !== null;
  const ready = painter?.format === format ? painter.paint : null;
  const { w, h } = FORMATS[format];
  const url = mounted ? location.origin + path : path;

  useEffect(() => {
    const d = dialog.current;
    if (d && !d.open) d.showModal();
    return () => live.current?.cancel();
  }, []);

  useEffect(() => {
    let on = true;
    makePainter(format).then((paint) => on && setPainter({ format, paint }));
    return () => { on = false; };
  }, [format, makePainter]);

  useEffect(() => {
    const c = canvas.current?.getContext("2d");
    if (!c || !ready) return;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches && !recording) return ready(c, null);
    let raf = 0;
    const t0 = performance.now();
    const draw = (t: number) => {
      ready(c, live.current ? live.current.beat() : ((Math.max(0, t - t0) / 1000) * bpm) / 30);
      raf = requestAnimationFrame(draw);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [ready, bpm, recording]);

  const pick = (f: FormatId) => {
    setFormat(f);
    setVideo(null);
    setNote("");
  };
  const image = async () => new File([await still(ready!, format)], `${filename}-${format}.png`, { type: "image/png" });
  const ext = (b: Blob) => (b.type.includes("mp4") ? "mp4" : "webm");
  const clip = (b: Blob) => new File([b], `${filename}-${format}.${ext(b)}`, { type: b.type });

  const send = async (file: File) => {
    if (!canShareFile(file)) {
      download(file, file.name);
      return setNote("Saved. Attach it to your post.");
    }
    try {
      await navigator.share({ files: [file], text: `${text} ${url}` });
    } catch (e) {
      if ((e as Error).name !== "AbortError") {
        download(file, file.name);
        setNote("Sharing was blocked, so the file was saved instead.");
      }
    }
  };

  const film = async () => {
    setNote("");
    setVideo(null);
    setLeft(0);
    let tick: ReturnType<typeof setInterval> | undefined;
    try {
      const r = await record(canvas.current!, parts, steps);
      live.current = r;
      const end = performance.now() + r.seconds * 1000;
      const count = () => setLeft(Math.max(0, Math.ceil((end - performance.now()) / 1000)));
      count();
      tick = setInterval(count, 500);
      const blob = await r.done;
      if (blob) setVideo(blob);
      else setNote("Recording stopped. Keep this tab in view until it finishes.");
    } catch (e) {
      setNote((e as Error).message);
    } finally {
      clearInterval(tick);
      live.current = null;
      setLeft(null);
    }
  };

  const copyImage = async () => {
    try {
      // Safari only allows this when the blob is still a promise.
      await navigator.clipboard.write([new ClipboardItem({ "image/png": still(ready!, format) })]);
      setNote("Image copied. Paste it into your post.");
    } catch {
      setNote("This browser cannot copy images. Save it instead.");
    }
  };

  return (
    <dialog ref={dialog} className="sheet" aria-labelledby="share-title" onClose={onClose} onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}>
      <div className="sheet-in">
        <div className={`stage ${format}`}>
          <canvas ref={canvas} width={w} height={h} role="img" aria-label={`Preview of ${title}`} />
        </div>
        <div className="kit">
          <div className="kit-top">
            <h2 id="share-title" className="fat">{title}</h2>
            <button className="link" onClick={() => dialog.current?.close()}>Close</button>
          </div>
          <div>
            <div className="picks" role="group" aria-label="Size">
              {(Object.keys(FORMATS) as FormatId[]).map((f) => (
                <button key={f} className="pick" aria-pressed={format === f} disabled={recording} onClick={() => pick(f)}>{FORMATS[f].label}</button>
              ))}
            </div>
            <p>For {FORMATS[format].use}.</p>
          </div>

          <div className="acts">
            {recording ? (
              <button className="btn pop" onClick={() => live.current?.cancel()}>Stop recording, {left}s left</button>
            ) : video ? (
              <>
                <button className="btn pop" onClick={() => download(video, clip(video).name)}>Save video</button>
                {canShareFile(clip(video)) && <button className="btn pop" onClick={() => send(clip(video))}>Share video</button>}
              </>
            ) : type && (
              <button className="btn pop" disabled={!ready} onClick={film}>Make a video with sound</button>
            )}
            <button className="btn" disabled={!ready || recording} onClick={async () => { const f = await image(); download(f, f.name); setNote("Image saved."); }}>Save image</button>
            <button className="btn" disabled={!ready || recording} onClick={copyImage}>Copy image</button>
            {mounted && "share" in navigator && <button className="btn" disabled={!ready || recording} onClick={async () => send(await image())}>Share image</button>}
          </div>
          <p className="note" role="status">
            {recording ? "Recording in real time. Keep this tab in view." : note || (video && ext(video) === "webm" ? "Saved as WebM, which Instagram and TikTok do not accept. Chrome, Edge or Safari can make an MP4." : video ? "Your video is ready." : "")}
          </p>

          <div>
            <label htmlFor="share-text"><strong>Your post</strong></label>
            <textarea id="share-text" rows={3} maxLength={260} value={text} onChange={(e) => setText(e.target.value)} />
            <div className="socials">
              {SOCIALS.map((s) => <a key={s.name} className="btn" href={s.href(text, url)} target="_blank" rel="noopener noreferrer">{s.name}</a>)}
              <button className="link" onClick={async () => setNote((await copyText(`${text} ${url}`)) ? "Text and link copied." : "Copying was blocked by the browser.")}>Copy text and link</button>
            </div>
            <p className="small">The link brings its own cover picture. To post the full image or video, save it first and attach it. LinkedIn and Facebook only take the link, so paste your text there.</p>
          </div>
        </div>
      </div>
    </dialog>
  );
}
