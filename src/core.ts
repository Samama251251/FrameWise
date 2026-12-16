export type Cue = { start: number; end: number; text: string };
function seconds(s: string) {
  if (!/^(?:\d{1,}:)?[0-5]?\d:[0-5]\d[.,]\d{3}$/.test(s))
    throw Error("Invalid timestamp: " + s);
  return s
    .replace(",", ".")
    .split(":")
    .reduce((n, t) => n * 60 + Number(t), 0);
}
export function parse(raw: string) {
  const cues: Cue[] = [];
  for (const block of raw
    .replace(/\r/g, "")
    .trim()
    .split(/\n[ \t]*\n+/)) {
    const lines = block.trim().split("\n");
    if (
      /^(WEBVTT|NOTE|STYLE|REGION)(\s|$)/.test(lines[0]) &&
      !block.includes("-->")
    )
      continue;
    const i = lines.findIndex((s) => s.includes("-->"));
    if (i < 0 || i > 1)
      throw Error("Check formatting near cue " + (cues.length + 1));
    const [a, b] = lines[i].trim().split(/\s*-->\s*/);
    const start = seconds(a),
      end = seconds(b.split(/\s/)[0]);
    const text = lines
      .slice(i + 1)
      .join(" ")
      .replace(/<[^>]*>/g, "")
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&amp;/g, "&")
      .replace(/\s+/g, " ")
      .trim();
    if (!text || start >= end)
      throw Error("Invalid text or duration at cue " + (cues.length + 1));
    if (start < (cues.at(-1)?.end ?? 0))
      throw Error(
        "Use sequential, non-overlapping subtitles. Check cue " +
          (cues.length + 1),
      );
    cues.push({ start, end, text });
  }
  if (!cues.length) throw Error("No subtitles found.");
  return cues;
}
export const positions = [
  "Bottom center",
  "Top center",
  "Bottom left",
  "Bottom right",
  "Top left",
  "Top right",
];
export const modes = ["Dynamic programming", "Greedy", "Fixed position"];
export const best = (values: number[]) => values.indexOf(Math.min(...values));
export function move(a: number, b: number, stability: number) {
  if (a === b) return 0;
  return (
    stability * 0.12 +
    ((a === 0 || a === 2 || a === 3) === (b === 0 || b === 2 || b === 3)
      ? 0
      : stability * 0.08)
  );
}
export function solve(costs: number[][], mode: number, stability: number) {
  const start = performance.now(),
    dp: number[][] = [],
    parents: number[][] = [],
    path: number[] = [];
  for (let i = 0; i < costs.length; i++) {
    const row = costs[i];
    if (mode !== 0) {
      path.push(mode === 1 ? best(row) : 0);
      continue;
    }
    parents.push([]);
    dp.push(
      row.map((v, j) => {
        if (!i) return v;
        const options = dp[i - 1].map((x, p) => x + move(p, j, stability));
        const p = best(options);
        parents[i][j] = p;
        return v + options[p];
      }),
    );
  }
  if (mode === 0) {
    let j = best(dp.at(-1)!);
    for (let i = costs.length - 1; i >= 0; i--) {
      path[i] = j;
      j = parents[i][j];
    }
  }
  const time = performance.now() - start;
  let jumps = 0,
    total = 0,
    overlap = 0;
  path.forEach((j, i) => {
    overlap += costs[i][j];
    if (i && j !== path[i - 1]) {
      jumps++;
      total += move(path[i - 1], j, stability);
    }
  });
  return {
    path,
    time,
    jumps,
    total: total + overlap,
    overlap: overlap / path.length,
    dp,
    parents,
  };
}
export function timestamp(t: number) {
  const n = Math.round(t * 1000);
  return (
    [
      Math.floor(n / 3600000),
      Math.floor(n / 60000) % 60,
      Math.floor(n / 1000) % 60,
    ]
      .map((v) => String(v).padStart(2, "0"))
      .join(":") +
    "." +
    String(n % 1000).padStart(3, "0")
  );
}
export type Box = { x: number; y: number; w: number; h: number };
export function vtt(cues: Cue[], boxes: Box[]) {
  return (
    "WEBVTT\n\n" +
    cues
      .map(({ start, end, text }, i) => {
        const { x, y, w } = boxes[i];
        return (
          timestamp(start) +
          " --> " +
          timestamp(end) +
          " line:" +
          (100 * y).toFixed(2) +
          "% position:" +
          ((x + w / 2) * 100).toFixed(2) +
          "% size:" +
          (w * 100).toFixed(2) +
          "% align:center\n" +
          text
            .replaceAll("&", "&amp;")
            .replaceAll("<", "&lt;")
            .replaceAll(">", "&gt;") +
          "\n\n"
        );
      })
      .join("")
  );
}
