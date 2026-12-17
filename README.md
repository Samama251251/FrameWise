# FrameWise

Open **FrameWise.html** in a recent Chromium browser. It contains the app, fonts, demo video and subtitles and works without internet access. Files stay in this browser session. Export before refreshing.

## Presentation walkthrough

1. Press Play on Rowing race. The fixed caption covers “Double Sculls”. The right caption moves down at 00:03, back up at 00:06 and continues switching every three seconds. Enable **Highlight detected areas** to inspect the green detail mask. Disable it for normal playback.
2. Choose **Binary Search in Python**, select **Compare** and seek to 00:44 using the lower filmstrip. The left side shows fixed captions and the right side shows the selected algorithm. Try greedy and dynamic programming.
3. Set stability to zero, then 60%. Only dynamic programming uses the slider to decide where to place captions. The comparison scores all methods with the same penalty.
4. Open **Algorithm Lab**. Step through the graph and inspect transition costs by hovering over the edges. Each column shows the six positions available for that cue. The highlighted path is reconstructed from the cheapest final state.
5. Export the selected result as WebVTT. Import your own browser-playable video and matching UTF-8 SRT or WebVTT file using **Import files**.

## How it works

The app samples one to five frames per cue, flags tiles with dense contrast edges and combines them into a mask. It estimates the caption rectangle using measured text width and scores six anchors by the percentage of that rectangle intersecting the mask. Lower scores are better. This is a visual heuristic. It can miss small text, flag textured backgrounds and miss changes between samples. No OCR or speech recognition runs.

For cue i and position j, D[i,j] = overlap[i,j] + min over p of (D[i-1,p] + move(p,j)). The first row contains only overlaps. A change costs 0.12 times the slider value, plus 0.08 times that value for a row change. Parent pointers reconstruct the path. Since all future transition costs depend only on the current position, replacing any more expensive prefix ending there with the cheapest prefix cannot increase the final cost.

For N cues and K candidate locations, fixed placement requires O(N) time, greedy O(NK), and the dynamic program O(NK²) time and O(NK) storage including traceback. These bounds exclude video decoding and mask computation. Timing in the lab averages repeated solver calls and can vary by device. Each cue has equal weight regardless of duration.

Use non-overlapping, chronological subtitles. Import normalizes markup and line breaks to plain text. The export contains positioned cues, not a rendered video. Players may choose different fonts or ignore positioning. Long videos take longer because the browser seeks through the source. Close the import dialog to cancel.

## Development

Use Node.js 24 and npm. Run `npm ci`, then `npm run dev`. Run `npm test` for the optimizer and parser tests. Run `npm run build` to type-check, build the static site in dist and package FrameWise.html. Use `npx playwright install chromium` then `npm run browser` to test the packaged file. Set CHROME to use an existing Chromium executable.

The demo video is already included. The optional generator in demo.mjs uses Playwright and FFmpeg with flite, VP9 and Opus. The browser app uses TypeScript, Lucide icons and Inter. The demo uses JetBrains Mono.

## Presentation media

Select **Mars landing** or **[Rowing race](https://framewise-studio.vercel.app/?demo=rowing)** above the player for a side-by-side comparison. The original animated rowing race has eight three-second cues. The scoreboard changes sides every three seconds. Other examples are in **Lessons**. Demo files offers each lesson as WebM, MP3 and SRT. The packaged HTML contains all five. Voice tracks are synthetic Kokoro voices (af_heart and am_michael). Footage from [NASA/JPL-Caltech’s Perseverance landing video](https://science.nasa.gov/resource/perseverance-rovers-descent-and-touchdown-on-mars-onboard-camera-views/). We cropped and edited six shots, added the titles and recorded a synthetic narration. The opening shot previews the descent. The parachute shot plays at 30% speed as in the source. The earlier demo.mjs builds the original binary search source clip with a placeholder voice. To rebuild the narrated media, copy that clip to a working directory as tutorial-original.webm, place lessons.json and the Kokoro ONNX v1.0 model and voices there, and run media/narrate.py from that directory with kokoro-onnx and soundfile installed. Run media/render.py from the project root with the working directory as its argument using Pillow, fonttools and Brotli. Run bash media/encode.sh with the same argument. To rebuild the Mars comparison, use a separate working directory with the original 4K NASA video as mars.mp4, Inter variable font as inter.ttf, the Kokoro files and media/mars.json as lessons.json. Run narrate.py there, then run bash media/quick.sh with that directory as its argument from the project root. The prebuilt public media works without these dependencies.

To regenerate the fictional race, use a separate working directory with the Kokoro files and media/rowing.json as lessons.json. Run `python3 /path/to/media/narrate.py 3` from there. From the project root run `bash media/rowing.sh /path/to/working-directory` with the same media dependencies.
