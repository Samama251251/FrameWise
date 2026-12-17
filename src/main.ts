import "@fontsource-variable/inter/index.css";
import "./style.css";
import {
  createIcons,
  PanelsTopLeft,
  Workflow,
  Upload,
  Download,
  Film,
  Clock,
  Captions,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Columns2,
  Maximize,
  SlidersHorizontal,
  RotateCcw,
  ScanLine,
  ZoomOut,
  ZoomIn,
  ChevronLeft,
  ChevronRight,
  ChartNoAxesColumn,
  X,
  Zap,
  Pin,
  Check,
  SkipBack,
  SkipForward,
} from "lucide";
import {
  parse,
  solve,
  positions,
  modes,
  vtt,
  timestamp,
  move,
  type Cue,
} from "./core";
import { analyze } from "./analysis";
const icons = () =>
  createIcons({
    icons: {
      PanelsTopLeft,
      Workflow,
      Upload,
      Download,
      Film,
      Clock,
      Captions,
      Play,
      Pause,
      Volume2,
      VolumeX,
      Columns2,
      Maximize,
      SlidersHorizontal,
      RotateCcw,
      ScanLine,
      ZoomOut,
      ZoomIn,
      ChevronLeft,
      ChevronRight,
      ChartNoAxesColumn,
      X,
      Zap,
      Pin,
      Check,
      SkipBack,
      SkipForward,
    },
  });
const $ = (id: string) => document.getElementById(id)!;
const input = (id: string) => $(id) as HTMLInputElement;
const disable = (id: string, on: boolean) =>
  (($(id) as HTMLButtonElement).disabled = on);
const video = document.querySelector("video")!,
  dialog = document.querySelector("dialog")!,
  progress = document.querySelector("progress")!;
const copy = $("copy") as HTMLCanvasElement,
  mask = $("mask") as HTMLCanvasElement;
const format = (t: number) =>
  timestamp(Math.floor(t)).slice(t >= 3600 ? 0 : 3, 8);
const fill = (id: string) =>
  input(id).style.setProperty(
    "--pct",
    (100 * Number(input(id).value)) / Number(input(id).max || 100) + "%",
  );
let cues: Cue[] = [],
  data: Awaited<ReturnType<typeof analyze>>,
  solutions: ReturnType<typeof solve>[] = [];
let mode = 0,
  index = -1,
  zoom = 1,
  compare = false,
  step = 0,
  source = "",
  job: AbortController | undefined;
const stability = () => Number(input("stability").value);
$("choices").innerHTML = modes
  .map(
    (m, i) =>
      `<button data-mode="${i}"><i data-lucide="${["workflow", "zap", "pin"][i]}"></i><div>${m}<small>${["Balances visibility and movement", "Minimizes overlap for each cue", "Keeps subtitles at bottom center"][i]}</small></div><b><i data-lucide="check"></i></b></button>`,
  )
  .join("");
icons();
function settings() {
  document
    .querySelectorAll<HTMLButtonElement>("[data-mode]")
    .forEach((el, i) => {
      el.classList.toggle("chosen", mode === i);
      el.setAttribute("aria-pressed", String(mode === i));
      el.onclick = () => {
        mode = i;
        settings();
      };
    });
  $("value").textContent = stability() + "%";
  fill("stability");
  $("optimized").querySelector("small")!.textContent = modes[mode];
  if (!data) return;
  const costs = data.frames.map((f) => f.costs);
  solutions = modes.map((_, i) => solve(costs, i, stability()));
  update(true);
}
settings();
input("stability").oninput = settings;
input("areas").onchange = () => update(true);
$("reset").onclick = () => {
  mode = 0;
  input("stability").value = "60";
  input("areas").checked = false;
  settings();
};
function showLab(open: boolean) {
  if (!data) return;
  if (open) {
    video.pause();
    step = Math.max(index, 0);
    lab();
  }
  $("results").hidden = !open;
  $("editor").hidden = open;
  $("studio").classList.toggle("active", !open);
  $("lab").classList.toggle("active", open);
}
$("studio").onclick = () => showLab(false);
$("lab").onclick = () => showLab(true);
const picker = $("sample") as HTMLSelectElement;
const library: Record<string, string> = JSON.parse(
  document.body.dataset.library || "{}",
);
const asset = (key: string, ext: string) =>
  library[key + "." + ext] || "/" + key + "." + ext;
const demos = Array.from(
  document.querySelectorAll<HTMLButtonElement>("[data-demo]"),
);
for (const button of demos) {
  button.onclick = () => load(undefined, undefined, button.dataset.demo);
}
const analyses = new Map<string, Awaited<ReturnType<typeof analyze>>>();
let currentDemo = "";
picker.onchange = () => load(undefined, undefined, picker.value);
document.addEventListener("click", (event) => {
  if (!$("files").contains(event.target as Node))
    ($("files") as HTMLDetailsElement).open = false;
});
async function load(file?: File, subs?: File, key = "rowing") {
  job?.abort();
  const controller = (job = new AbortController());
  let url = file ? URL.createObjectURL(file) : asset(key, "webm");
  const status = $("status");
  const error = $("error");
  error.textContent = "";
  status.classList.remove("done");
  status.textContent = "Reading files…";
  video.pause();
  $("files").hidden = true;
  progress.hidden = false;
  disable("go", true);
  disable("demo", true);
  disable("export", true);
  try {
    if (!file && !url.startsWith("blob:")) {
      const response = await fetch(url, { signal: controller.signal });
      if (!response.ok)
        throw Error(
          "Demo video could not load. Try again or import a local file.",
        );
      url = URL.createObjectURL(await response.blob());
      library[key + ".webm"] = url;
    }
    const list = parse(
      subs
        ? await subs.text()
        : await (
            await fetch(asset(key, "srt"), { signal: controller.signal })
          ).text(),
    );
    controller.signal.throwIfAborted();
    progress.max = list.length;
    progress.value = 0;
    const result =
      (!file && analyses.get(key)) ||
      (await analyze(url, list, controller.signal, (n) => {
        progress.value = n;
        status.textContent = "Analyzing " + n + " / " + list.length;
        $("go").textContent = "Analyzing " + n + " / " + list.length;
      }));
    controller.signal.throwIfAborted();
    if (!file) analyses.set(key, result);
    if (source.startsWith("blob:") && !Object.values(library).includes(source))
      URL.revokeObjectURL(source);
    source = url;
    solutions = [];
    data = result;
    cues = list;
    index = -1;
    step = 0;
    zoom = 1;
    video.src = url;
    video.playbackRate = 1;
    $("speed").textContent = "1×";
    copy.width = 1280;
    copy.height = Math.round(1280 / data.ratio);
    $("screens").style.setProperty("--ratio", String(data.ratio));
    $("screens").style.setProperty(
      "--limit",
      Math.min(100, data.ratio * 64) + "%",
    );
    const featured = file
      ? undefined
      : demos.find((button) => button.dataset.demo === key);
    for (const button of demos)
      button.setAttribute("aria-pressed", String(button === featured));
    currentDemo = featured || file ? "" : key;
    picker.value = currentDemo;
    $("files").hidden = !!file;
    for (const [id, ext] of [
      ["Video", "webm"],
      ["Audio", "mp3"],
      ["Subs", "srt"],
    ]) {
      const link = $("download" + id) as HTMLAnchorElement;
      link.href = asset(key, ext);
      link.download = key + "." + ext;
    }
    $("name").textContent = file
      ? file.name.replace(/\.[^.]+$/, "")
      : (featured?.textContent ?? picker.selectedOptions[0].text);
    $("sample").hidden = !!file;
    $("name").hidden = !file;
    $("resolution").textContent = data.height + "p";
    $("count").textContent = cues.length + " subtitles";
    $("length").textContent = $("duration").textContent = format(data.duration);
    input("seek").max = String(data.duration);
    showLab(false);
    setCompare(!!featured);
    timeline();
    settings();
    dialog.close();
  } catch (e) {
    if (file) URL.revokeObjectURL(url);
    $("files").hidden = !data || picker.hidden;
    if (!controller.signal.aborted) {
      error.textContent = (e as Error).message;
      if (!dialog.open) dialog.showModal();
    }
  } finally {
    if (controller === job) {
      job = undefined;
      picker.value = currentDemo;
      status.textContent = data ? "Analysis complete" : "Import files to begin";
      status.classList.toggle("done", !!data);
      disable("go", false);
      disable("demo", false);
      disable("export", !data);
      progress.hidden = true;
      $("go").textContent = "Analyze video";
    }
  }
}
$("import").onclick = () => {
  video.pause();
  $("error").textContent = "";
  dialog.showModal();
};
$("close").onclick = () => dialog.close();
dialog.onclose = () => job?.abort();
document.querySelector("form")!.onsubmit = (e) => {
  e.preventDefault();
  load(input("video").files![0], input("subs").files![0]);
};
$("demo").onclick = () => load();
$("export").onclick = () => {
  const boxes = data.frames.map((f, i) => f.boxes[solutions[mode].path[i]]);
  const a = document.createElement("a");
  a.href = URL.createObjectURL(
    new Blob([vtt(cues, boxes)], { type: "text/vtt" }),
  );
  a.download = $("name").textContent + " - " + modes[mode] + ".vtt";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
};
function update(force = false) {
  if (!data || !solutions.length) return;
  const t = video.currentTime;
  input("seek").value = String(t);
  fill("seek");
  $("clock").textContent = format(t);
  $("needle").style.left = (100 * t) / data.duration + "%";
  if (compare && video.readyState >= 2)
    copy.getContext("2d")!.drawImage(video, 0, 0, copy.width, copy.height);
  let lo = 0,
    hi = cues.length;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (cues[m].end <= t) lo = m + 1;
    else hi = m;
  }
  const i = cues[lo]?.start <= t ? lo : -1;
  if (i === index && !force) return;
  if (index >= 0) $("blocks").children[index]?.classList.remove("current");
  index = i;
  const cue = cues[i],
    frame = data.frames[i],
    pos = solutions[mode].path[i];
  for (const id of ["original", "optimized"]) {
    const cap = $(id).querySelector<HTMLElement>(".caption")!;
    cap.hidden = !cue;
    if (!cue) continue;
    const box = frame.boxes[id === "original" ? 0 : pos];
    cap.textContent = cue.text;
    Object.assign(cap.style, {
      left: 100 * box.x + "%",
      top: 100 * box.y + "%",
      width: 100 * box.w + "%",
      height: 100 * box.h + "%",
      fontSize: frame.font * 100 + "cqw",
    });
  }
  mask.hidden = !cue || !input("areas").checked;
  if (!mask.hidden) {
    const ctx = mask.getContext("2d")!;
    ctx.clearRect(0, 0, 64, 36);
    ctx.fillStyle = "#22edb889";
    frame.mask.forEach((v, j) => {
      if (v) ctx.fillRect(j % 64, Math.floor(j / 64), 1, 1);
    });
  }
  $("index").textContent = (i < 0 ? "–" : i + 1) + " / " + cues.length;
  $("cueTime").textContent = cue
    ? format(cue.start) + " – " + format(cue.end)
    : "";
  $("cueText").textContent = cue?.text ?? "No subtitle at this time";
  $("location").textContent = positions[pos] ?? "Between cues";
  document
    .querySelectorAll(".map i")
    .forEach((el, j) =>
      el.classList.toggle("lit", pos === [4, 1, 5, 2, 0, 3][j]),
    );
  disable("prev", i === 0 || (!cue && lo === 0));
  disable("next", i === cues.length - 1 || lo === cues.length);
  if (cue) {
    const el = $("blocks").children[i] as HTMLElement;
    el.classList.add("current");
    const sc = $("scroll");
    if (
      el.offsetLeft < sc.scrollLeft ||
      el.offsetLeft > sc.scrollLeft + sc.clientWidth - 15
    )
      sc.scrollLeft = el.offsetLeft - 30;
  }
}
function timeline() {
  if (!data) return;
  $("track").style.width = 100 * zoom + "%";
  $("scale").textContent = zoom * 100 + "%";
  disable("minus", zoom === 1);
  disable("plus", zoom >= 32);
  $("ruler").replaceChildren();
  $("filmstrip").replaceChildren(
    ...data.thumbnails.map(({ image, start, end }) => {
      const el = document.createElement("span");
      el.style.backgroundImage = "url(" + image + ")";
      el.style.left = (start * 100) / data.duration + "%";
      el.style.width = ((end - start) * 100) / data.duration + "%";
      return el;
    }),
  );
  $("blocks").replaceChildren();
  const ticks = Math.max(
    2,
    Math.floor($("track").clientWidth / (data.duration >= 3600 ? 85 : 55)),
  );
  const interval =
    [1, 2, 5, 10, 15, 20, 30, 60, 120, 300, 600, 1200, 1800, 3600].find(
      (x) => x >= data.duration / ticks,
    ) ?? Math.ceil(data.duration / ticks);
  for (let i = 0; i < data.duration - interval * 0.35; i += interval) {
    const tick = document.createElement("span");
    tick.textContent = format(i);
    tick.style.left = (i * 100) / data.duration + "%";
    $("ruler").append(tick);
  }
  cues.forEach((cue, i) => {
    const b = document.createElement("button");
    b.textContent = cue.text;
    b.title = cue.text;
    b.style.left = (100 * cue.start) / data.duration + "%";
    b.style.width =
      "max(2px, calc(" +
      (100 * (cue.end - cue.start)) / data.duration +
      "% - 3px))";
    b.onclick = (e) => {
      e.stopPropagation();
      jump(i);
    };
    $("blocks").append(b);
  });
  update(true);
}
let width = 0;
new ResizeObserver(([entry]) => {
  const next = entry.contentRect.width;
  if (next && next !== width) {
    width = next;
    timeline();
  }
}).observe($("scroll"));
function jump(i: number) {
  if (cues[i])
    video.currentTime =
      cues[i].start + Math.min(0.01, (cues[i].end - cues[i].start) / 2);
}
$("next").onclick = () =>
  jump(cues.findIndex((c) => c.start > video.currentTime));
$("prev").onclick = () =>
  jump(
    index >= 0
      ? index - 1
      : cues.filter((c) => c.end <= video.currentTime).length - 1,
  );
$("skipBack").onclick = () => $("prev").click();
$("skipNext").onclick = () => $("next").click();
$("track").onpointerdown = (e) => {
  if (!data || (e.target as Element).closest("button")) return;
  $("track").setPointerCapture(e.pointerId);
  const scrub = (ev: PointerEvent) => {
    const r = $("track").getBoundingClientRect();
    video.currentTime =
      Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width)) * data.duration;
  };
  scrub(e);
  $("track").onpointermove = scrub;
  $("track").onlostpointercapture = () => ($("track").onpointermove = null);
};
$("track").onclick = (e) => {
  if (!data) return;
  const r = $("track").getBoundingClientRect();
  video.currentTime = (data.duration * (e.clientX - r.left)) / r.width;
};
$("plus").onclick = () => {
  zoom *= 2;
  timeline();
};
$("minus").onclick = () => {
  zoom /= 2;
  timeline();
};
function setCompare(on: boolean) {
  if (!data) return;
  compare = on;
  $("original").hidden = !on;
  $("optimized").querySelector("small")!.hidden = !on;
  $("compare").classList.toggle("enabled", on);
  $("compare").setAttribute("aria-pressed", String(on));
  $("screens").classList.toggle("split", on);
  update(true);
}
$("compare").onclick = () => setCompare(!compare);
function play() {
  if (data) video.paused ? video.play().catch(() => {}) : video.pause();
}
$("play").onclick = play;
$("screens").onclick = play;
function icon(id: string, name: string, label: string) {
  $(id).innerHTML = '<i data-lucide="' + name + '"></i>';
  $(id).setAttribute("aria-label", label);
  icons();
}
function animate() {
  update();
  if (!video.paused) requestAnimationFrame(animate);
}
video.onplay = () => {
  icon("play", "pause", "Pause");
  animate();
};
video.onpause = () => {
  icon("play", "play", "Play");
  update();
};
video.onseeked = video.onloadeddata = () => update(true);
video.ontimeupdate = () => update();
$("sound").onclick = () => {
  video.muted = !video.muted;
  icon(
    "sound",
    video.muted ? "volume-x" : "volume-2",
    video.muted ? "Unmute" : "Mute",
  );
};
$("speed").onclick = () => {
  const r = video.playbackRate;
  video.playbackRate = r === 2 ? 0.5 : r + 0.25;
  $("speed").textContent = video.playbackRate + "×";
};
$("full").onclick = () =>
  document.fullscreenElement
    ? document.exitFullscreen()
    : $("player").requestFullscreen();
input("seek").oninput = () => {
  video.currentTime = Number(input("seek").value);
  update();
};
document.onkeydown = (e) => {
  if (
    e.code === "Space" &&
    e.target === document.body &&
    !dialog.open &&
    !$("editor").hidden
  ) {
    e.preventDefault();
    play();
  }
};
function lab() {
  const optimal = solutions[0];
  const costs = data.frames.map((f) => f.costs);
  const timings = modes.map((_, i) => {
    let runs = 0;
    const start = performance.now();
    do {
      solve(costs, i, stability());
      runs++;
    } while (performance.now() - start < 12);
    return (performance.now() - start) / runs;
  });
  document.querySelector("tbody")!.innerHTML = solutions
    .map(
      (s, i) =>
        `<tr><td>${modes[i]}</td><td>${s.overlap.toFixed(2)}%</td><td>${s.jumps}</td><td>${s.total.toFixed(2)}</td><td>${timings[i].toFixed(4) + " ms"}</td></tr>`,
    )
    .join("");
  $("penalty").textContent = stability() + "%";
  $("step").textContent = "Subtitle " + (step + 1) + " of " + cues.length;
  disable("back", step === 0);
  disable("forward", step === cues.length - 1);
  const from = Math.max(0, Math.min(step - 2, cues.length - 5)),
    lines: string[] = [],
    nodes: string[] = [];
  for (let i = from; i < Math.min(from + 5, cues.length); i++) {
    const x = 210 + 155 * (i - from);
    if (i === step)
      nodes.push(
        `<rect x="${x - 55}" y="1" width="110" height="320" rx="8" fill="#c1f67a" opacity=".07"/>`,
      );
    nodes.push(
      `<text x="${x}" y="22" text-anchor="middle">${format(cues[i].start)}</text>`,
    );
    positions.forEach((name, j) => {
      const y = 58 + j * 48;
      const selected = optimal.path[i] === j;
      if (i === from) nodes.push(`<text x="10" y="${y + 5}">${name}</text>`);
      else
        for (let p = 0; p < 6; p++) {
          const active = selected && optimal.path[i - 1] === p;
          const edge = `<line x1="${x - 155}" y1="${58 + p * 48}" x2="${x}" y2="${y}" stroke="${active ? "#c1f67a" : "#393b44"}" stroke-width="${active ? 3 : 1}"><title>Move cost ${move(p, j, stability()).toFixed(2)}</title></line>`;
          active ? lines.push(edge) : lines.unshift(edge);
        }
      nodes.push(
        `<g><title>Overlap ${data.frames[i].costs[j].toFixed(2)}%</title><rect x="${x - 42}" y="${y - 16}" width="84" height="32" rx="8" fill="${selected ? "#c1f67a" : "#303139"}"/><text x="${x}" y="${y + 5}" fill="${selected ? "#11141a" : "#dbdce3"}" text-anchor="middle">${optimal.dp[i][j].toFixed(1)}</text></g>`,
      );
    });
  }
  $("graph").innerHTML =
    '<svg viewBox="0 0 910 325">' + lines.join("") + nodes.join("") + "</svg>";
  const j = optimal.path[step];
  $("reason").textContent =
    "“" +
    cues[step].text +
    "” — " +
    positions[j] +
    ". Overlap " +
    data.frames[step].costs[j].toFixed(2) +
    "%, movement cost " +
    (step ? move(optimal.path[step - 1], j, stability()) : 0).toFixed(2) +
    ". Blue shows the full sequence’s optimal path across the visible steps.";
}
$("back").onclick = () => {
  step--;
  lab();
};
$("forward").onclick = () => {
  step++;
  lab();
};
const requested = new URLSearchParams(location.search).get("demo");
load(
  undefined,
  undefined,
  requested === "quick" || requested === "mars" ? "quick" : undefined,
);
