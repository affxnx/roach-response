# Roach Response study protocol

## V2.1 · Pattern study

**Question** — Does the order of five pitches change the chance of a new walk or run when compared with the reverse order, a fixed pitch or quiet?

V2.1 is the five-minute option. It uses the same peak, timing and endpoint as V2. The two new sounds contain exactly the same five individual pulses, played in opposite orders. This lets us compare pitch order without changing the set of pitches. A difference would not tell us whether the starting pitch, ending pitch or order mattered most.

| Condition | Pulse frequencies in order (Hz) | Rounds |
| --- | --- | --- |
| Steady low | 1800, 1800, 1800, 1800, 1800 | 4 |
| Steady high | 3000, 3000, 3000, 3000, 3000 | 4 |
| Rising | 1800, 2100, 2400, 2700, 3000 | 4 |
| Falling | 3000, 2700, 2400, 2100, 1800 | 4 |
| Quiet | No scheduled sound | 4 |

Each of four blocks independently shuffles the five conditions. All 20 rounds use **Find (3 s), Watch (3 s), Score (9 s)**. The app schedules 16 five-pulse groups. Each pulse lasts 140 ms, with 15 ms fades and 300 ms between starts. Digital peak stays near −23 dBFS. The original steady packets are identical to V2. The three intermediate pitches were chosen to space the steps evenly. Whether a cockroach distinguishes this pattern is an open question.

### Observations and direction

1. Keep volume low and speaker position fixed. Preview the sounds away from the observation area. The test uses the same samples. Previews never enter the results. Use the [V2 scoring rules](#how-to-score-one-round).
2. Record a stationary view of the target plus a reference point from a few seconds before the test until after the last round. Note which side of the frame faces the phone. Leave the subject in its usual setting. If an insect is moving before Watch, or if you cannot follow one individual, use the matching exclusion button.
3. For **Walk** and **Run** only, optionally record the first direction relative to the phone. **Away** increases the distance, **Toward** decreases it, and **Across** leaves it roughly unchanged. Leave direction blank when perspective prevents a judgment. A blank is reported as unmarked. Score direction in quiet rounds too. An insect following a rim or wall may have limited choices.
4. The primary outcome stays the number of new walks or runs divided by scorable rounds. Compare rising with falling first. Inspect each alongside both fixed tones and quiet. Compare **Away** counts separately and include how many starts had an unknown direction. Avoid choosing a winner based on one start. Each fully scored condition has four observations, so a single start changes the percentage by 25 points.
5. The V2.1 code begins with P and contains the four block orders, a session tag and a check character. Match it to the correct recording before review. Audio alignment checks the frequency of each pulse and needs at least 12 matches out of 16 groups without a conflicting match. Other windows are estimates. Keep the live and independent scores of one exposure together.

### Why the study uses audible tones

Some laboratory research reports mortality in German cockroaches exposed to a dedicated piezoelectric ultrasonic transmitter in a test chamber. The authors reported their strongest mortality effects at 40 and 75 kHz. These findings cannot establish that a phone speaker or an audible sequence produces the same outcome. The study concerned a particular apparatus and species. [Laboratory study and methods](https://doi.org/10.18502/jad.v17i1.13204).

The 48 kHz digital source used here has a 24 kHz Nyquist limit. It cannot encode either reported frequency as a distinct tone. A phone volume setting also cannot tell us the sound pressure at the animal. [MDN on sampling and the Nyquist frequency](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Audio_concepts).

A separate experiment with three commercial devices found inadequate repellency. [Huang and Subramanyam](https://repository.lsu.edu/entomology_pubs/821/). Another study of the American cockroach reported little sensitivity above about 3 kHz in its nerve recordings. [Decker, Jones and Gold](https://pubmed.ncbi.nlm.nih.gov/2754095/). These studies measured different outcomes. A short movement, an apparent lack of movement or a turn away from the speaker does not establish injury, death or sustained avoidance.

---

## V2 · Frequency study

**Question** — In a three-second observation of a resting cockroach, how often does it start walking or running during a 1,800 Hz pulse train, a 3,000 Hz pulse train or quiet?

Our primary comparison is the proportion starting to walk or run at each frequency versus quiet within V2. Both frequencies are candidates. A special response to either one is uncertain. The original V1 protocol appears below and remains selectable in the app.

### Why these two frequencies?

- In the American cockroach, the subgenual organ in the leg responds to airborne sound, with the strongest response near **1,800 Hz**. In additional experiments, brief tones, usually **3,000 Hz**, elicited small responses measured on a sensitive apparatus. Most were hard to see. In a freely moving colony, louder tones did not yield a reliable visible change. The paper makes **3,000 Hz** an interesting second comparison but gives us no reason to expect it to work better. [Shaw, 1994, especially Fig. 13 and the behavioral tests](https://doi.org/10.1242/jeb.193.1.13).
- A leg receptor can respond to both airborne sound and vibration transmitted through a surface. If the phone shares the target surface, a visible response cannot distinguish those pathways. Air movement and contact with the antennae are additional possible cues. Use a separate phone support and keep hands, lighting and airflow steady. [Shaw, companion study](https://pubmed.ncbi.nlm.nih.gov/7815071/) and [Study of antennal sensing](https://pubmed.ncbi.nlm.nih.gov/12607037/).
- Small body size alone leaves the species and developmental stage uncertain. One German cockroach study found that complex clicks with several peaks from 7 to 14 kHz attracted nymphs in a choice task. Adults in the same assay showed no such preference. An approach to a click and a walking start during a pure tone answer different questions. [Mistal and colleagues, The Canadian Entomologist](https://www.cambridge.org/core/journals/canadian-entomologist/article/evidence-for-sonic-communication-in-the-german-cockroach-dictyoptera-blattellidae/A5ECDB0E2376C25431DA28C9B3D3A3CA).
- Three commercial ultrasound devices failed to produce adequate repellency against German cockroaches in a published comparison. This study gives us little reason to pursue ultrasound. [Huang and Subramanyam](https://repository.lsu.edu/entomology_pubs/821/).

**Design decision.** V2 changes carrier frequency while holding pulse timing and digital peak fixed between the two sound conditions. It also shuffles the three conditions and distinguishes types of movement. Compare conditions inside V2. Changes in ordering and scoring make a simple V2 versus V1 comparison difficult to interpret.

### Signal and timing

| Setting | V2 specification |
| --- | --- |
| Length | 180 seconds, 12 rounds of 15 seconds |
| Assignments | Four blocks of three. Each block independently shuffles 1,800 Hz, 3,000 Hz and quiet. |
| Find | First 3 seconds. Identify one visible resting individual before the condition starts. |
| Watch | From 3 seconds up to 6 seconds within each round. Identical display for all conditions. |
| Score | Last 9 seconds. Answers may be corrected during this period. |
| Waveform | Five 140 ms sine pulses, spaced 300 ms onset to onset. The last pulse ends 1.34 s after Watch begins. |
| Amplitude | 15 ms raised-cosine edges. Peak approximately −23 dBFS at both frequencies. |
| Source | 48 kHz mono, 16-bit quantization. Web Audio may resample to the output device. |
| Quiet | No audio source scheduled. Ambient sounds may still be present. |

The phone may reproduce each frequency at a different physical level. A browser sample rate, volume slider or recorded pulse cannot measure the sound pressure at the insect. A recording outside a container cannot tell us what reached the inside. Keep the phone speaker low, disconnect headphones and Bluetooth, and stop if uncomfortable. [WHO guidance on safe listening](https://www.who.int/news-room/questions-and-answers/item/deafness-and-hearing-loss-safe-listening).

The first four digits in the session code select permutations for reproducibility. Five additional characters distinguish tests that share an order. Giving the reviewer only the recording and code avoids displaying live answers. A participant who heard the test, saw the live results or knows how to interpret the code could still know the order. Randomization and masked outcome assessment address different sources of bias. See the ARRIVE explanations of [randomization](https://arriveguidelines.org/arrive-guidelines/randomisation/4a/explanation) and [masking](https://arriveguidelines.org/arrive-guidelines/blindingmasking/5/explanation).

### How to score one round

Choose the target before Watch. Follow one individual for the full window. Avoid switching to a different one after movement begins. If there are several visible, agree on a repeatable rule such as the resting insect nearest a fixed mark. Keep the same rule in quiet rounds.

| Button | Observation | Primary outcome |
| --- | --- | --- |
| Walk | A first step carries the body forward, backward or sideways | Start |
| Run | A new rapid dash | Start |
| Turn only | Body rotates in place without traveling | No start |
| Antennae | Only the antennae move | No start |
| Still | No movement is visible | No start |
| Moving before | Walking was already underway when Watch began | Exclude |
| Lost view | No clear target, or the view was lost before a start could be judged | Exclude |
| Disturbed | A bump, moving shadow, draft or other interruption interfered | Exclude |
| Unsure | Unclear onset, slip, incomplete baseline or ambiguous behavior | Exclude |
| Missed | No answer entered for a completed round | Exclude |

A clear departure counts even if the insect subsequently leaves the frame. Exclude a disturbed or uncertain observation before choosing a movement class. When more than one action occurs, prioritize travel, then turning, then antennae. A walk that speeds up counts once. Give the onset of the first traveling step.

The optional time is relative to the beginning of Watch. The observer may choose one of three one-second bands or place the playhead on a visible event. The app never treats a button press time as reaction time. Camera frame rate, clock drift and decoding limit precision. These times cannot resolve a physiological reflex.

### Muted review and interpretation

1. Start an independent camera a few seconds before the test. Use a fixed reference point, steady illumination and a view of the feet. Leave the insect in its usual setting. Keep the test phone out of frame and record the full three minutes, including the quiet parts.
2. Save the live session code, notes and recording. A different observer can open the same protocol and score the local video muted. A separate player also works. The optional timing tool examines the recording's audio track for a five-pulse pattern at each assigned frequency. It makes no movement decisions.
3. Automatic alignment needs a matching pattern for at least 6 of 8 V2 groups or 5 of 6 V1 groups. It rejects conflicting matches and estimates other starts between nearby matches, using 15-second steps at the ends. After review, round details label these estimates. If decoding fails or timing looks wrong, enter the first Watch time manually. Manual windows use exact 15-second intervals and can drift in edited videos. Exclude borderline starts.
4. Record starts divided by scored rounds separately for each frequency and for quiet. A comparison with zero scored rounds is unavailable. Also report exclusions by reason, turns, antenna motion and approximate onset. Inspect disagreement between live and muted scores for the same code. Treat them as two observations of one test.
5. Prefer the independent muted score for the primary comparison when the view is clear. Keep all original live scores. A missing view leaves that round unverified. Do not replace an unclear video score with a positive live score. Keep different environments and incomplete sessions separate.

**How we decide what to try next.** A fully scored condition contains just four rounds. One start changes its rate by 25 percentage points. Repeated rounds can involve the same animal, and a first presentation could differ from later ones. Check whether the same frequency shows more starts than quiet across independent sessions, including clear muted reviews, before treating it as a lead. If the direction changes or quiet is similar, retain that result. If most rounds are obstructed, first improve framing and repeat this protocol. Avoid selecting a winning frequency from one unusually active clip. Even a repeatable difference in walking would leave direction, repellency and mortality untested.

---

## V1 · Original protocol

**Question** — During a three-second observation window, does a resting cockroach begin walking more often with five brief sound pulses than during silence?

A sensory study of American cockroaches motivated the choice of frequency. It measured a response of an organ in the leg. A visible walking response in another species or under household conditions remains an open question. [Shaw, Journal of Experimental Biology, 1994](https://pubmed.ncbi.nlm.nih.gov/9317246/).

### Fixed baseline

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

### Scoring rules

Choose one naturally resting individual before the window. Do not capture or disturb it. Keep light, viewing position, speaker placement and volume as constant as practical. Observe each quiet window in the same way as a tone window.

- **Moved** means walking began within the observation window.
- **Still** includes isolated antenna movement without walking.
- **Skip** applies if walking was already underway, the insect went out of view, the area was disturbed or the observer is unsure. Missed windows are also marked skipped.

The movement rate in each condition is the number of Moved scores divided by Moved plus Still scores. A condition with no scorable rounds has no rate. Unreached rounds are excluded from stopped sessions. Keep incomplete sessions separate from finished ones.

### Interpretation

This is a descriptive pilot. Repeated observations may involve the same animal. Fixed ordering, time trends, phone vibration, other movement, differences between rooms and knowing when the tone is playing can affect the observations. A muted review can reduce observer bias. A review of the same video is a second score of the original session, never a new exposure.

Record the number of scored and skipped rounds in each condition. Examine the difference in movement rates alongside those counts. Hearing a tone or beginning to walk does not establish the direction of movement, injury, mortality or household effectiveness.

## How to evaluate a future version

1. Keep the original v1 release and its data. Record device, volume setting, approximate distance and observation conditions in the same way across sessions.
2. Before collecting new scores, write down one proposed change, the reason for testing it and the outcome that would count as evidence against it.
3. Hold other settings steady and compare each version with its own quiet rounds. Keep protocol versions and live versus video scores separate. Save sessions that show no difference as well.
4. If an apparent effect repeats, check whether it holds across independent observations and settings. Treat multiple observations of one individual as related.
5. Give any change to the sound, condition order, timing or scoring definition a new protocol identifier. Keep a version-specific test for the previous schedule and verify that historical results still use their original assignments.

No observed effect is assumed for v1. This repository contains software tests only.
