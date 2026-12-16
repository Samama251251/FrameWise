import { test } from "node:test";
import assert from "node:assert/strict";
import { solve, move, parse, vtt } from "../src/core.ts";
test("DP matches exhaustive enumeration and dominates the baselines", () => {
  for (let seed = 1; seed < 25; seed++) {
    const costs = Array.from({ length: 5 }, (_, i) =>
      Array.from(
        { length: 3 },
        (_, j) => Math.abs(Math.sin(seed * i + j)) * 20,
      ),
    );
    const stability = 4 * seed;
    function enumerate(i = 0, prev = -1) {
      if (i === costs.length) return 0;
      return Math.min(
        ...costs[i].map(
          (c, j) =>
            c + (i ? move(prev, j, stability) : 0) + enumerate(i + 1, j),
        ),
      );
    }
    const [dp, g, f] = [0, 1, 2].map((m) => solve(costs, m, stability));
    assert.ok(Math.abs(dp.total - enumerate()) < 1e-8);
    assert.ok(dp.total <= Math.min(g.total, f.total) + 1e-8);
  }
});
test("stability trades overlap against motion", () => {
  const costs = [
    [0, 4],
    [1, 0],
    [0, 4],
  ];
  assert.deepEqual(solve(costs, 0, 0).path, [0, 1, 0]);
  assert.deepEqual(solve(costs, 0, 100).path, [0, 0, 0]);
  assert.deepEqual(solve(costs, 1, 100).path, [0, 1, 0]);
});
test("SRT and WebVTT preserve time and plain text", () => {
  const cues = parse(
    "1\r\n00:00:02,100 --> 00:00:03,450\r\nHello &amp; goodbye\r\nnow",
  );
  const file = vtt(cues, [{ x: 0.05, y: 0.06, w: 0.5, h: 0.1 }]);
  assert.match(file, /line:6.00% position:30.00%/);
  assert.deepEqual(parse(file), cues);
  assert.equal(cues[0].text, "Hello & goodbye now");
});
test("invalid inputs", () => {
  for (const bad of [
    "WEBVTT",
    "invalid",
    "00:03.000 --> 00:02.000\nx",
    "00:01.000 --> 00:03.000\nx\n\n00:02.000 --> 00:04.000\ny",
  ])
    assert.throws(() => parse(bad));
});
