# FrameWise presentation guide

Allow five to seven minutes. For offline use, extract the ZIP and open slides/index.html in Chrome. Press F for fullscreen, O for the overview, and ? for help. Use the arrow keys or Space to advance. On a phone, rotate to landscape and swipe. Slides 2 and 5 have a second reveal.

1. **FrameWise.** “Have you ever turned off subtitles just to see what’s underneath?” Let the audience see the problem before introducing the algorithm.
2. **What’s hidden?** Ask “What’s the score? Which two locations are connected by the direct route?” Pause, then advance once. City leads United 2–1, and the direct route is A to E. Only the captions moved. The football graphic illustrates a possible use. The route comes from our test footage.
3. **Why not always move?** Follow the dark bar across the three frames. Greedy avoids a small obstruction but makes the viewer look up, then back down. Sometimes staying put is the better choice.
4. **Finding clear space.** Each timed subtitle is a cue. FrameWise samples up to five frames per cue, marks detailed regions and measures the percentage of each possible caption box that overlaps those regions.
5. **Is the move worth it?** Read the numbers as overlap costs. Greedy pays 12 twice to save four points. Advance once. Staying at the bottom costs four in total.
6. **Dynamic programming.** Each position keeps its cheapest predecessor. A more expensive path to that same position cannot improve later moves. Trace back from the cheapest final position. At stability s, movement costs 0 for staying, 0.12s within a row and 0.20s across rows. Fixed takes O(N), greedy O(NK), and DP O(NK²) time after detection. Sixteen cues with six positions give 15 × 36 = 540 transition checks.
7. **Live demo.** Click Launch demo. Press Play on Mars landing. The left caption hides the landing date immediately. Watch the right caption move down at 00:04 and back up at 00:12. Switch to Binary Search and open Algorithm Lab. Use Return to slides at the top right. The embedded copy works locally.
8. **Six moves to one.** At 60% stability, DP reduced combined cost by (56.81 − 17.81) / 56.81, about 69%. Greedy had slightly lower overlap.
9. **Stability.** Drag from 60% to 80%. The last move disappears but overlap rises. The chart uses eight measured settings from Binary Search.
10. **Verification.** Each small test enumerated 3⁵ = 243 paths. Greedy tied DP on Shortest Path and Insertion Sort. We measured the optimization objective, not viewer comfort.
11. **Questions.** Invite the audience to scan the QR code for the public app.

Footage from [NASA/JPL-Caltech’s Perseverance landing video](https://science.nasa.gov/resource/perseverance-rovers-descent-and-touchdown-on-mars-onboard-camera-views/). We cropped and edited six shots, added the titles and recorded a synthetic narration. The opening shot previews the descent. The parachute shot plays at 30% speed as in the source.

**Optional second demo.** Select Rowing race above the player and press Play. Ask which event is being raced. The fixed caption covers “Double Sculls” while the optimized caption leaves it visible. Watch the right caption change sides every three seconds to keep the race graphics readable. Select Mars landing to switch back.
