# Bolo Ticket · बोलो टिकट

**A voice-first railway ticket kiosk for Indian stations.** A passenger speaks in their own language (Hindi, Bhojpuri, Bengali, Odia, Tamil or English) and gets an unreserved General ticket. They don't need to read signs, know station codes, or share a language with the counter clerk.

> Example: a worker from Bihar at Chennai Central says *"Do log Patna, general, aaj raat"* ("Two people, Patna, general, tonight").
> The kiosk asks *"Patna Junction ya Patliputra?"*, then *"Kitne bade aur kitne bachche?"* (how many adults and children?). It reads the ticket back in the passenger's language, takes a demo payment and prints the ticket.

⚠️ **Prototype.** All trains, fares, platforms and tickets are fictional demo data and **not valid for travel**.

---

## Run it

```bash
docker compose up --build
```

Then open **http://localhost:3000**. This starts two containers: the web app (nginx, port 3000) and the API (`/api`, reached through nginx).

- No API keys and no `.env` file are needed.
- **Optional Wispr speech (accuracy requires validation):** put a Wispr Flow key in `.env` as `WISPR_API_KEY=...` and run `docker compose up --build` again. The kiosk then records your voice and the API sends it to Wispr for transcription. The key stays on the server and is never sent to the browser. The footer shows which engine is listening ("Wispr Flow speech" or "Browser speech"). If Wispr fails twice in a row, the kiosk switches back to browser speech by itself.
- Use **Chrome or Edge** for speech recognition, and allow the microphone when asked. `localhost` counts as a secure context.
- In other browsers, or if the mic is blocked, use the **"Station helper: type instead"** box. It runs the same flow.

## What the passenger sees

- **Hands-free conversation.** Tap the mic once. After that, the kiosk listens again by itself after every question, with a short beep when it starts and stops listening. It stops after two silent tries and asks for a tap. Turn it off with the **Hands-free** switch.
- **"Understood so far" chips**: destination, passengers, class and time fill in as they are heard. The one being asked about is highlighted.
- **A step bar** in the passenger's language: Where → How many → Check → Pay → Ticket.
- **A conversation log** of the last few turns, kept in memory only and cleared with the session.
- **A+ Large text** for passengers with weak eyesight.
- **The machine screen** cycles its greeting through all six languages while it waits.

Without Docker (Node 22.13+; Node 24 recommended):

```bash
npm ci
npm run dev:api  # API on :8080 (SQLite in ./data)
npm run dev      # http://localhost:3000, forwards /api to :8080
npm test         # parser, matcher, conversation, audio and API server tests
```

The kiosk also runs without the API (just `npm run dev`). Tickets are then issued offline, marked "OFFLINE ISSUE · NOT VERIFIABLE", and metrics stay in the browser tab.

## Pages

| Path | What it is |
|---|---|
| `/` | The ticket machine on a station platform, next to a yellow **स्केलर × विस्पर / SCALER × WISPR** station board. Tap its **screen** to zoom into the kiosk, or tap its **mic** to start speaking straight away. **View machine** zooms back out, and a printed ticket slides out of the tray. |
| `/kiosk` | The kiosk on its own, full screen (also `/?kiosk`) |
| `/try` | Guided walkthrough for a station clarification, journey correction and ticket verification, with a typed fallback. |
| `/compare` | The same task as a manual form, timed against the last voice request, with a check that both produce identical ticket details |
| `/admin` | Session metrics: language, turns, corrections, recognition failures, helper fallback, time to ticket, plus charts of the language mix and voice vs form time. Saved by the API in SQLite (counts and timings only; no audio or transcripts are stored). |
| `/verify/:id` | What a ticket checker sees after scanning the QR code on a ticket: **✓ Genuine** with the journey details, or **✗ Not valid** for an unknown or altered ticket |

## Demo script (about 90 seconds)

1. Tap the mic and say **"Do log Patna, general, aaj raat"**.
2. The kiosk asks **Patna Junction or Patliputra?** Say **"Patliputra"**, or tap a card.
3. It asks how many adults and children. Say **"do bade"** (two adults).
4. Listen to the read-back, then say **"Nahi, teen log"** (no, three people). Only the count changes.
5. Say **"do bade ek bachcha"** (two adults, one child), then **"haan"** (yes).
6. Choose **Demo UPI**, then **Mark payment received**, then **Print ticket**.
7. Ask **"Platform kahan hai?"** (where's the platform?).
8. Open `/compare` and fill the same request in the form to compare the times.

## How it works

```
 mic ─► speech engine ─────────────► best transcript ─► parser ─► kioskMachine ─► UI + spoken reply
        browser Web Speech API        (of the engine's    slots      one question    in the passenger's
        or Wispr Flow via /api         alternatives)      intents    at a time       language
                                                                          │
                                       payment done ─► POST /api/tickets ─┴─► signed ticket + QR ─► /verify
```

- **`src/speech/speechService.ts`**: one `SpeechProvider` interface for listening and speaking.
  - **Browser engine:** the Web Speech API, no key. In Chrome the audio is processed by Google's speech service, in Edge by Microsoft's.
  - **Wispr engine** (`src/speech/wisprSpeech.ts`): records 16 kHz mono WAV with an AudioWorklet, detects the end of speech from loudness against a learned noise floor (`src/speech/wav.ts`), and sends it to `/api/transcribe`. Station names go to Wispr as vocabulary so it spells them the way the matcher expects.
  - **`src/nlu/alternatives.ts`:** engines return several guesses; the kiosk acts on a lower guess when it's clearly more useful (for example it names a station and the first guess doesn't).
- **`server/`**: the API (Node 24, no runtime dependencies, built-in SQLite).
  - `POST /api/tickets` validates the request, computes the fare with the same rules as the kiosk (`src/shared/fare.ts`), issues a booking ID and signs it with HMAC-SHA256.
  - `GET /api/tickets/:id?s=` checks a scanned ticket.
  - `PUT/GET/DELETE /api/metrics/sessions` stores session counts and timings; free-text fields are dropped before saving.
  - `POST /api/transcribe` forwards audio to Wispr; `GET /api/health` and `/api/config` report status.
- **`src/nlu/`**: a rule-based parser for code-mixed speech. It reads number words in all six languages (do / dui / rendu / three, …), adult and child counts, class, date and time, and commands (cancel, pause, start again, switch language, help questions).
- **`src/nlu/stationMatcher.ts`**: fuzzy and phonetic matching of names, common spellings, local scripts (पटना, পাটনা, ପାଟନା, பாட்னா) and station codes (PNBE, or spelled "p n b e") against one station record.
  - If two stations are equally likely (Patna → Junction or Patliputra, Kolkata → Howrah or Sealdah), the kiosk asks the passenger to choose.
  - If the best match is below 0.8, it also asks.
- **`src/kiosk/kioskMachine.ts`**: the whole conversation as a pure state machine, so it's unit-tested end to end.

### When things go wrong

| Situation | What the kiosk does |
|---|---|
| Noise or unclear speech | Says "Shor zyada hai, mic ke paas aakar boliye" (too noisy, come closer). After 2 failures it shows common destinations as big cards. |
| Mixed languages | Uses multilingual parsing dictionaries and a language heuristic; recognition accuracy depends on the speech engine and device. |
| Passenger wants another language | Tap a language button, or say "Tamil mein bolo" (speak in Tamil). |
| Language or voice not supported by the browser | Explains the fallback and offers "speak in Hindi" or "helper types instead". |
| Mic blocked or no speech recognition | Opens a separate text input for a station helper. |
| Wrong detail heard | A read-back always comes before payment. "Nahi, teen log" changes only the count. |
| Passenger missed the question | "Kya bola?", "dobara boliye", "আবার বলুন" or "say that again" repeats it without changing anything. |
| Hands-free mic hears nothing | Stops listening after 2 silent tries and shows "tap the mic to speak", so it never loops. |
| Passenger goes quiet | Prompts once after 8 seconds, then clears the session 30 seconds later. |
| Pause, cancel, start again | "ruko" (wait), "cancel", "band karo" (stop), "phir se" (start again). |
| Typo or misheard station name | "patna juction" still picks Patna Junction when the kiosk asks "Patna Junction or Patliputra?" |
| No internet | A banner explains that voice may not work, and typing opens straight away. |
| API down or slow | Tickets are issued offline after a few seconds, and metrics stay in the tab. Nothing blocks the passenger. |
| Wispr fails | After two failures in a row the kiosk switches to browser speech for the rest of the visit. |
| Interface crash | A "starting over" screen in Hindi and English, then a clean reload. |

## Data

Everything is local JSON in `src/data/`:

- `stations.json`: 8,967 coded stations: 52 curated stations (including New Delhi, Mumbai CSMT and Vijayawada Junction) with multilingual aliases, plus the [DataMeet CC0 directory](https://github.com/datameet/railways/tree/e0c538a1e41ae5eace454d2818902e1065608e16). Imported records match by name, standalone code, or a nearby single-character typo in Roman spelling. When possible destinations tie, the kiosk asks you to choose. The snapshot can omit new or renamed stations. Sample fares use straight-line distance for imported coordinates, with a base demo fare when coordinates are missing. The directory does not provide live routes or service availability. Refresh with `python3 scripts/import-india-stations.py /path/to/stations.json`.
- `trains.json`: 10 fictional trains
- `fares.json`: a fictional fare formula
- `stationInfo.json`: platform, toilet, water and other station facts
- `phrases.json`: every kiosk line in six languages

## Configuration

These are optional. See `.env.example`. All values have defaults, and the app starts without a `.env` file.

## Tech

- **Web app:** React 18, TypeScript, Vite and Tailwind CSS, served by nginx on port 3000.
- **API:** Node 24 with built-in SQLite and `node:http`, no runtime dependencies.
- **Tests:** Vitest, covering the parser, station matcher, the whole conversation, audio encoding and the API.
- **CI:** GitHub Actions runs the tests, the type check and build, and a Docker Compose run that issues and verifies a ticket.


## Hackathon submission

This is a Round 2 working prototype, with simulated travel data and payment. Start without secrets using `docker compose up --build`. The public CI checks tests, build, no-key Docker startup and ticket issuance/verification.

- [Submission checklist](docs/submission-checklist.md): required GitHub, <=3-minute YouTube demo, text-readable PDF, optional live link, and remaining entrant actions.
- [Pitch PDF](docs/pitch-deck.pdf) and [editable HTML](docs/pitch-deck.html).
- [Demo script](docs/demo-script.md): one booking, station clarification, spoken correction and signed demo ticket.
- [User test protocol and language support](docs/user-testing.md): blank observation template; no invented participant results.

Wispr Flow used during development and optional Wispr API transcription inside the app are separate things. Supply genuine development evidence when requested by the round. Six translated interfaces do not establish six equally reliable recognizers; Bhojpuri uses Hindi recognition and voice.

Server-issued tickets display the server's fare and journey/issue dates. Offline tickets remain visibly unverified demo copies. No actual booking, seat reservation or payment occurs.

Public metrics accept only bounded structured fields; the public API cannot delete saved sessions. `/admin` can export observations and clear its local view. Anonymous demo telemetry is unverified and must not be presented as a controlled user study or adoption evidence. Saved-data maintenance is an operator database task.

For a live demo, deploy both containers behind HTTPS with the database volume preserved. Check microphone permissions, same-origin `/api`, and QR verification from another device. Do not deploy only the static frontend if demonstrating signed ticket verification.
