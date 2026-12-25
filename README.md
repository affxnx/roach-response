# Roach Response

[Open V2.1 on your phone](https://affxnx.github.io/roach-response/v2-1.html) · [Field protocol and research](PROTOCOL.md) · [Offline HTML](https://github.com/affxnx/roach-response/releases/download/v2.1.0/Roach-Response.html)

**Roach Response** is an open-source, offline-first **Web Audio API** behavioral experiment app (PWA) for testing **cockroach acoustic and movement responses** on a standard smartphone speaker. Designed for reproducible bioacoustics, entomology, and citizen-science observations, it runs randomized-block comparisons of audible tone patterns (**1,800 Hz**, **3,000 Hz**, rising and falling stepped sequences) against interleaved **silent controls**, paired with **blinded muted video review**, automatic client-side pulse alignment, and structured **CSV data export**.

The app synthesizes all signals locally in zero-dependency vanilla JavaScript, schedules observation windows on the Web Audio clock, and keeps all scores on-device. Walking starts alone cannot establish repellency, injury, mortality, or pest control — this is a non-injurious movement assay, not an ultrasonic pest repellent.

![The Roach Response start screen with a five-minute pattern study and muted video scoring](preview.png)

## Key capabilities

- **Reproducible behavioral protocols (V1, V2, V2.1):** Compare steady 1,800 Hz and 3,000 Hz pulses, ascending and descending five-pulse patterns (1,800–3,000 Hz, −23 dBFS digital peak, 48 kHz source), and quiet controls across balanced randomized blocks.
- **Structured ethogram & onset logging:** Separate primary walking and running starts from turns, antenna-only movement, stillness, and explicit exclusions (`Moving before`, `Lost view`, `Disturbed`, `Unsure`), plus optional travel direction (`Away`, `Across`, `Toward`) and approximate onset timing.
- **Masked muted video review & pulse alignment:** Reconstruct randomized schedules on another device via a compact session code without revealing live answers, scrub local video silently, and match recorded pulse trains automatically in-browser.
- **Offline-first & privacy-preserving:** Works as a GitHub Pages PWA (service worker cached) or a single self-contained HTML file with no backend, analytics, uploads, or camera/microphone permissions.

## Run a session

1. Open **V2.1 · Pattern study**. Use **Preview the four sounds** away from the observation area if you want to hear them first. Keep the speaker low, disconnect headphones and Bluetooth, and place the phone on a stable support separate from the observation surface. Use a resting individual already in view. Leave it in place.
2. If recording, start a separate camera a few seconds early. Frame one insect against a fixed reference and hold the shot steady. Note which side faces the phone. Avoid talking, tapping or moving the light during the test.
3. Tap **Start 5-minute test**. Keep the page in front and the display on. The session ends if hidden. Each of four blocks shuffles five conditions. The steady patterns use 1,800 or 3,000 Hz. Rising and falling use 1,800, 2,100, 2,400, 2,700 and 3,000 Hz in opposite orders. The fifth condition is quiet.
4. **Find** one resting insect for 3 seconds. **Watch** that same insect for 3 seconds. Use the next 9 seconds to **Score** what you saw during Watch. Only Walk and Run count as starts. Optionally add Away, Across or Toward for the first steps relative to the phone. Leave direction blank if unclear. Turns and antenna movement have their own scores. Exclude uncertain observations. See [the field rules](PROTOCOL.md#how-to-score-one-round).
5. Copy the session code. Record the device, volume setting, distance, surface and any disturbances in Notes. Save the text with **Copy results** or download the structured CSV from **History**.

## Review the video independently

Give another observer the recording, the location of the phone and the code. Select the same protocol on both devices. Open **Score a muted video**, choose the saved session or type its code and load the video. **Find timing from recorded pulses** works locally with supported recordings up to 150 MiB. It checks the audio pattern against the schedule. If the timing is unclear, enter the first Watch time manually. A recording starting two seconds before the live timer has its first Watch at five seconds.

Replay each window at normal or half speed. Check the preceding seconds. You can drag the playhead to an event and use its approximate time after choosing a behavior. Watching a muted recording in a separate player also works. The app never scores movement automatically.

The review hides the schedule and live answers during scoring. Opening both records under the same code in one browser shows agreement on jointly scored rounds and pairs the latest completed counterpart. Two scores of the same test represent a single exposure. For separate browsers, compare the exported session codes and round numbers.

For the original three-minute frequency comparison, select [V2 · Frequency study](https://affxnx.github.io/roach-response/v2.html). Use it to review earlier V2 recordings and codes. The original protocol remains in the home screen selector as **V1 · Original test**. It uses the fixed 1,800 Hz schedule, requires no review code and retains the original Moved, Still and Skip definitions. [The original release](https://github.com/affxnx/roach-response/releases/tag/v1.0.0) is archived.

## Storage and privacy

The public site serves static files. The app has no application backend, sign-in or analytics. It neither requests camera or microphone access nor uploads a file, observation or session code. Local video access ends when the review closes. Audio matching decodes the recording in browser memory. For large or unsupported files, use a separate muted player.

The app keeps the last 50 sessions per protocol in this browser. Private browsing, clearing site data and browser eviction can erase the history. Other devices and the standalone file have separate storage. In **Guide → History and offline use**, check for **Offline copy ready** before going offline. The site can be added to a phone’s home screen.

CSV exports retain the original first eight fields and add the session code, frequency, inclusion, walking outcome, behavior, optional onset, window time and timing source. Added fields record the pattern, five pulse frequencies in order and optional travel direction. Quiet uses 0 in the frequency column. Rising and falling leave the single-frequency field blank. For live tests, times refer to the timer. For reviews, they refer to the recording. Notes appear in the text summary only. Keep exported data private.

## Run locally

No JavaScript packages or build step are needed to serve the app. From the repository root, run the following command and visit [the local site](http://127.0.0.1:8000/).

```shell
python -m http.server 8000 --bind 127.0.0.1 --directory docs
```

On a machine with Node.js 20 or later, run the tests and optionally build a self-contained HTML file.

```shell
node --test
node tools/standalone.mjs
```

The offline file is created at `dist/Roach-Response.html`. Open it in a browser that allows JavaScript in local files. Browser storage and clipboard support for local files can vary.

## Project map

- [Protocol and signal](docs/protocol.js) covers the waveform, schedule, scoring, reports and export.
- [V2.1 patterns](docs/patterns.js) defines the stepped signals, order codes and direction summaries. [Previews](docs/preview.js) play one test packet at a time.
- [V2 study](docs/study.js) handles randomization, V2 scheduling, scoring and export.
- [Timing matcher](docs/align.js) estimates observation windows from the recorded pulse pattern.
- [Session controller](docs/app.js) handles live timing, manual review, history and sharing.
- [Interface](docs/index.html) and [styles](docs/style.css) support mobile and desktop use.
- [Service worker](docs/sw.js) caches static files under the project scope.
- [Tests](tests/) check timing, waveform characteristics, scoring and export.

GitHub Pages serves `main` from `/docs`. For each app release, update both the package version and the cache version in `docs/sw.js`. Close older tabs after deployment to allow the new worker to take over. Keep protocol v1 reproducible even when the interface changes.

The controls use [Heroicons](https://heroicons.com/) under the [MIT license](docs/THIRD-PARTY-NOTICES.txt). The field illustration is an original stylized diagram. It is not intended for species identification.
