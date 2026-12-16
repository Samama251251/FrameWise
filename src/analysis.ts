import { type Cue, type Box, positions } from "./core";
const canvas = document.createElement("canvas"),
  ctx = canvas.getContext("2d", { willReadFrequently: true })!;
const W = (canvas.width = 640),
  H = (canvas.height = 360);
// Count nearby high-contrast edges in small tiles. Reject isolated borders.
export function detect(video: HTMLVideoElement) {
  ctx.drawImage(video, 0, 0, W, H);
  const data = ctx.getImageData(0, 0, W, H).data,
    tiles = new Uint8Array(64 * 36);
  for (let y = 1; y < H; y++)
    for (let x = 1; x < W; x++) {
      const i = (y * W + x) * 4;
      if (
        Math.abs(data[i + 1] - data[i - 3]) +
          Math.abs(data[i + 1] - data[i - 4 * W + 1]) >
        48
      )
        tiles[Math.floor(y / 10) * 64 + Math.floor(x / 10)]++;
    }
  return tiles.map((n) => (n > 12 ? 1 : 0));
}
export function layout(text: string, ratio: number) {
  let font = Math.min(0.026, 0.05 / ratio);
  ctx.font = '600 100px "Inter Variable", sans-serif';
  const length = ctx.measureText(text).width / 100;
  font = Math.min(font, Math.sqrt(0.32 / (ratio * Math.max(length, 1))));
  const w = Math.min(0.89, length * font + 0.041);
  const lines = Math.max(1, Math.ceil((length * font) / (w - 0.035)));
  const h = Math.min(0.9, (1.32 * lines + 0.62) * font * ratio);
  const boxes = positions.map((name) => ({
    x: name.endsWith("left")
      ? 0.04
      : name.endsWith("right")
        ? 0.96 - w
        : (1 - w) / 2,
    y: name.startsWith("Top") ? 0.055 : 0.945 - h,
    w,
    h,
  }));
  return { boxes, font };
}
export function obstruction(mask: Uint8Array, b: Box) {
  let area = 0;
  for (let y = Math.floor(b.y * 36); y < Math.ceil((b.y + b.h) * 36); y++)
    for (let x = Math.floor(b.x * 64); x < Math.ceil((b.x + b.w) * 64); x++) {
      if (mask[y * 64 + x])
        area +=
          (Math.min(x + 1, (b.x + b.w) * 64) - Math.max(x, b.x * 64)) *
          (Math.min(y + 1, (b.y + b.h) * 36) - Math.max(y, b.y * 36));
    }
  return (100 * area) / (b.w * b.h * 64 * 36);
}
export function ready(
  video: HTMLVideoElement,
  event: string,
  signal: AbortSignal,
) {
  return new Promise<void>((resolve, reject) => {
    const scope = new AbortController();
    const finish = (error?: string) => {
      scope.abort();
      clearTimeout(timer);
      error ? reject(Error(error)) : resolve();
    };
    const timer = setTimeout(
      () => finish("Decoding timed out. Try another video format."),
      30000,
    );
    const opts = { signal: scope.signal };
    video.addEventListener(event, () => finish(), opts);
    video.addEventListener(
      "error",
      () =>
        finish(
          "Cannot decode this video. Try WebM or a browser-compatible MP4.",
        ),
      opts,
    );
    signal.addEventListener("abort", () => finish("Cancelled"), opts);
  });
}
export async function analyze(
  url: string,
  cues: Cue[],
  signal: AbortSignal,
  progress: (n: number) => void,
) {
  const video = document.createElement("video");
  video.muted = true;
  try {
    const loaded = ready(video, "loadeddata", signal);
    video.src = url;
    await loaded;
    if (!video.videoWidth || !Number.isFinite(video.duration))
      throw Error("A seekable video file is required.");
    if (cues.at(-1)!.end > video.duration + 0.1)
      throw Error(
        "Subtitles extend past the end of the video. Check your file pair.",
      );
    await document.fonts.ready;
    const ratio = video.videoWidth / video.videoHeight;
    const frames = [];
    const thumbnails: { image: string; start: number; end: number }[] = [];
    const thumb = document.createElement("canvas");
    thumb.width = 160;
    thumb.height = 90;
    const stride = Math.ceil(cues.length / 96);
    for (const cue of cues) {
      const { boxes, font } = layout(cue.text, ratio);
      const mask = new Uint8Array(64 * 36);
      const samples = Math.min(5, Math.ceil((cue.end - cue.start) / 2));
      for (let i = 0; i < samples; i++) {
        signal.throwIfAborted();
        const sought = ready(video, "seeked", signal);
        video.currentTime = Math.min(
          video.duration - 0.001,
          cue.start + ((cue.end - cue.start) * (i + 0.5)) / samples,
        );
        await sought;
        detect(video).forEach((v, j) => (mask[j] |= v));
      }
      if (frames.length % stride === 0) {
        thumb.getContext("2d")!.drawImage(video, 0, 0, 160, 90);
        thumbnails.push({
          image: thumb.toDataURL("image/jpeg", 0.78),
          start: cue.start,
          end: cues[Math.min(cues.length, frames.length + stride) - 1].end,
        });
      }
      frames.push({
        boxes,
        font,
        mask,
        costs: boxes.map((b) => obstruction(mask, b)),
      });
      progress(frames.length);
    }
    return {
      frames,
      thumbnails,
      ratio,
      duration: video.duration,
      height: video.videoHeight,
    };
  } finally {
    video.removeAttribute("src");
    video.load();
  }
}
