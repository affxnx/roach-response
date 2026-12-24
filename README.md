# Roach Response

[Open the app](https://affxnx.github.io/roach-response/) · [Read the baseline protocol](PROTOCOL.md)

A three-minute observation tool for comparing the onset of walking in a resting cockroach during sound and quiet intervals. It runs on a phone and keeps a local record for later comparison. This experiment measures movement only. It does not establish a pest control effect.

![The Roach Response start screen with a three-minute test and muted video scoring](preview.png)

## Run a session

1. Open [Roach Response](https://affxnx.github.io/roach-response/) in your phone browser. In **Guide → History and offline use**, check for **Offline copy ready** before going offline. You can add the site to your home screen from the browser menu.
2. Choose a resting cockroach you can already see. Leave it in place. Keep the lighting and phone position steady. Disconnect headphones and Bluetooth. Use the phone speaker at low volume.
3. Tap **Start 3-minute test**. Keep the screen on and the page in front. The app ends a live session if the page becomes hidden.
4. In each round, follow **Find → Watch → Score**. Tap **Moved**, **Still** or **Skip**. Silence is intentional. Play only this app.
5. Optionally record your phone model, approximate distance, speaker volume setting and anything unusual in the notes. **Copy results** prepares a text summary including notes. **History → Download rounds as CSV** exports the observations without notes.

If a separately recorded video is available, choose **Score a muted video**. Align the video with the start of the three-minute timer and watch each displayed window with sound muted. This is a manual review. The app does not record or analyze video.

## Comparing versions

The first release uses **protocol v1**. Software releases and experimental protocols have separate version numbers. Each saved session records the protocol, actual round assignments, status and observations. Historical scores use the stored assignments. See [the protocol and change criteria](PROTOCOL.md) before changing any experimental variable.

## Storage and privacy

There is no sign-in, analytics service, application backend or automatic submission to GitHub. GitHub Pages serves the site files. The app neither requests camera or microphone access nor transmits observations. It stores up to 50 sessions in the current browser's local site storage. Closing a private window, clearing site data or browser eviction can erase that history. Other devices and the standalone file have separate storage. Use the in-app deletion control to remove an individual saved session.

A CSV contains a UTC session timestamp, protocol version, live or video mode, completion status, browser sample rate when available, round number, condition and score. Notes are included only in the text summary you choose to copy or share. Treat exported files and summaries as personal data.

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
- [Session controller](docs/app.js) handles live timing, manual review, history and sharing.
- [Interface](docs/index.html) and [styles](docs/style.css) support mobile and desktop use.
- [Service worker](docs/sw.js) caches static files under the project scope.
- [Tests](tests/protocol.test.js) check timing, waveform characteristics, scoring and export.

GitHub Pages serves `main` from `/docs`. For each app release, update both the package version and the cache version in `docs/sw.js`. Close older tabs after deployment to allow the new worker to take over. Keep protocol v1 reproducible even when the interface changes.

The controls use [Heroicons](https://heroicons.com/) under the [MIT license](docs/THIRD-PARTY-NOTICES.txt). The field illustration is an original stylized diagram. It is not intended for species identification.
