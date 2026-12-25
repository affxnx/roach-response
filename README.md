# Roach Response

[Open V2 on your phone](https://affxnx.github.io/roach-response/v2.html) · [Field protocol and research](PROTOCOL.md) · [Offline HTML](https://github.com/affxnx/roach-response/releases/download/v2.0.0/Roach-Response.html)

Compare the onset of walking during two audible frequencies and quiet in a three-minute observation. The app plays the signal, times each window and keeps the scores in your browser. Walking alone cannot establish a pest control effect.

![The Roach Response start screen with a three-minute frequency study and muted video scoring](preview.png)

## Run a session

1. Open **V2 · Frequency study**. Keep the speaker low, disconnect headphones and Bluetooth, and place the phone on a stable support separate from the observation surface. Use a resting individual already in view. Leave it in place.
2. If recording, start a separate camera a few seconds early. Frame the insect against a fixed reference and hold the shot steady. Avoid talking, tapping or moving the light during the test.
3. Tap **Start 3-minute test**. Keep the page in front and the display on. The session ends if hidden. Each block of three rounds includes 1,800 Hz, 3,000 Hz and quiet, in a shuffled order.
4. **Find** one resting insect for 3 seconds. **Watch** that same insect for 3 seconds. Use the next 9 seconds to **Score** what you saw during Watch. Only Walk and Run count as starts. Turns and antenna movement have their own scores. Exclude uncertain observations. See [the field rules](PROTOCOL.md#how-to-score-one-round).
5. Copy the session code. Record the device, volume setting, distance, surface and any disturbances in Notes. Save the text with **Copy results** or download the structured CSV from **History**.

## Review the video independently

Give another observer the recording and the code. Open **Score a muted video**, choose the saved session or type its code and load the video. **Find timing from recorded pulses** works locally with supported recordings up to 150 MiB. It checks the audio pattern against the schedule. If the timing is unclear, enter the first Watch time manually. A recording starting two seconds before the live timer has its first Watch at five seconds.

Replay each window at normal or half speed. Check the preceding seconds. You can drag the playhead to an event and use its approximate time after choosing a behavior. Watching a muted recording in a separate player also works. The app never scores movement automatically.

The review hides the schedule and live answers during scoring. Opening both records under the same code in one browser shows agreement on jointly scored rounds and pairs the latest completed counterpart. Two scores of the same test represent a single exposure. For separate browsers, compare the exported session codes and round numbers.

The original protocol remains in the home screen selector as **V1 · Original test**. It uses the fixed 1,800 Hz schedule, requires no review code and retains the original Moved, Still and Skip definitions. [The original release](https://github.com/affxnx/roach-response/releases/tag/v1.0.0) is archived.

## Storage and privacy

The public site serves static files. The app has no application backend, sign-in or analytics. It neither requests camera or microphone access nor uploads a file, observation or session code. Local video access ends when the review closes. Audio matching decodes the recording in browser memory. For large or unsupported files, use a separate muted player.

The app keeps the last 50 sessions per protocol in this browser. Private browsing, clearing site data and browser eviction can erase the history. Other devices and the standalone file have separate storage. In **Guide → History and offline use**, check for **Offline copy ready** before going offline. The site can be added to a phone’s home screen.

CSV exports retain the original first eight fields and add the session code, frequency, inclusion, walking outcome, behavior, optional onset, window time and timing source. Quiet uses 0 in the frequency column. For live tests, times refer to the timer. For reviews, they refer to the recording. Notes appear in the text summary only. Keep exported data private.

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
- [V2 study](docs/study.js) handles randomization, V2 scheduling, scoring and export.
- [Timing matcher](docs/align.js) estimates observation windows from the recorded pulse pattern.
- [Session controller](docs/app.js) handles live timing, manual review, history and sharing.
- [Interface](docs/index.html) and [styles](docs/style.css) support mobile and desktop use.
- [Service worker](docs/sw.js) caches static files under the project scope.
- [Tests](tests/) check timing, waveform characteristics, scoring and export.

GitHub Pages serves `main` from `/docs`. For each app release, update both the package version and the cache version in `docs/sw.js`. Close older tabs after deployment to allow the new worker to take over. Keep protocol v1 reproducible even when the interface changes.

The controls use [Heroicons](https://heroicons.com/) under the [MIT license](docs/THIRD-PARTY-NOTICES.txt). The field illustration is an original stylized diagram. It is not intended for species identification.
