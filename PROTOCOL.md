# Protocol v1

**Question** — During a three-second observation window, does a resting cockroach begin walking more often with five brief sound pulses than during silence?

A sensory study of American cockroaches motivated the choice of frequency. It measured a response of an organ in the leg. A visible walking response in another species or under household conditions remains an open question. [Shaw, Journal of Experimental Biology, 1994](https://pubmed.ncbi.nlm.nih.gov/9317246/).

## Fixed baseline

| Parameter | Protocol v1 |
| --- | --- |
| Duration | 180 seconds, 12 rounds of 15 seconds |
| Paired sequence | Tone–Quiet, Quiet–Tone, Tone–Quiet, Quiet–Tone, Tone–Quiet, Quiet–Tone |
| Find | From 0 up to 3 seconds in each round |
| Watch | From 3 up to 6 seconds in each round |
| Record | From 6 up to 15 seconds in each round |
| Tone rounds | 1, 4, 5, 8, 9, 12 |
| First pulse in each tone round | 3, 48, 63, 108, 123, 168 seconds from the beginning of the test |
| Tone | Five 1,800 Hz sine pulses per tone round, 140 ms each, 300 ms between onsets |
| Envelope | 15 ms raised-cosine edges, peak approximately −23 dBFS |
| Source | Mono, 48,000 samples per second, quantized to 16-bit PCM levels |

The signal is synthesized locally. The browser can resample it for the device. Digital level and browser sample rate do not measure sound pressure at the insect. Avoid headphones, use low volume and stop if uncomfortable. No sound is scheduled during quiet rounds.

## Scoring rules

Choose one naturally resting individual before the window. Do not capture or disturb it. Keep light, viewing position, speaker placement and volume as constant as practical. Observe each quiet window in the same way as a tone window.

- **Moved** means walking began within the observation window.
- **Still** includes isolated antenna movement without walking.
- **Skip** applies if walking was already underway, the insect went out of view, the area was disturbed or the observer is unsure. Missed windows are also marked skipped.

The movement rate in each condition is the number of Moved scores divided by Moved plus Still scores. A condition with no scorable rounds has no rate. Unreached rounds are excluded from stopped sessions. Keep incomplete sessions separate from finished ones.

## Interpretation

This is a descriptive pilot. Repeated observations may involve the same animal. Fixed ordering, time trends, phone vibration, other movement, differences between rooms and knowing when the tone is playing can affect the observations. A muted review can reduce observer bias. A review of the same video is a second score of the original session, never a new exposure.

Record the number of scored and skipped rounds in each condition. Examine the difference in movement rates alongside those counts. Hearing a tone or beginning to walk does not establish the direction of movement, injury, mortality or household effectiveness.

## How to evaluate a future version

1. Keep the original v1 release and its data. Record device, volume setting, approximate distance and observation conditions in the same way across sessions.
2. Before collecting new scores, write down one proposed change, the reason for testing it and the outcome that would count as evidence against it.
3. Hold other settings steady and compare each version with its own quiet rounds. Keep protocol versions and live versus video scores separate. Save sessions that show no difference as well.
4. If an apparent effect repeats, check whether it holds across independent observations and settings. Treat multiple observations of one individual as related.
5. Give any change to the sound, condition order, timing or scoring definition a new protocol identifier. Keep a version-specific test for the previous schedule and verify that historical results still use their original assignments.

No observed effect is assumed for v1. This repository contains software tests only.
