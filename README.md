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

Then open **http://localhost:3000**.

- No API keys and no `.env` file are needed.
- Use **Chrome or Edge** for speech recognition, and allow the microphone when asked. `localhost` counts as a secure context.
- In other browsers, or if the mic is blocked, use the **"Station helper: type instead"** box. It runs the same flow.

## What the passenger sees

- **Hands-free conversation.** Tap the mic once. After that, the kiosk listens again by itself after every question, with a short beep when it starts and stops listening. It stops after two silent tries and asks for a tap. Turn it off with the **Hands-free** switch.
- **"Understood so far" chips**: destination, passengers, class and time fill in as they are heard. The one being asked about is highlighted.
- **A step bar** in the passenger's language: Where → How many → Check → Pay → Ticket.
- **A conversation log** of the last few turns, kept in memory only and cleared with the session.
- **A+ Large text** for passengers with weak eyesight.
- **The machine screen** cycles its greeting through all six languages while it waits.

Without Docker (Node 20+):

```bash
npm install
npm run dev      # http://localhost:3000
npm test         # parser, station matcher and full conversation tests
```

## Pages

| Path | What it is |
|---|---|
| `/` | The ticket machine on a station platform, next to a yellow **स्केलर × विस्पर / SCALER × WISPR** station board. Tap its **screen** to zoom into the kiosk, or tap its **mic** to start speaking straight away. **View machine** zooms back out, and a printed ticket slides out of the tray. |
| `/kiosk` | The kiosk on its own, full screen (also `/?kiosk`) |
| `/compare` | The same task as a manual form, timed against the last voice request, with a check that both produce identical ticket details |
| `/admin` | Session metrics: language, turns, corrections, recognition failures, helper fallback, time to ticket, plus charts of the language mix and voice vs form time. Kept in memory only; no audio or transcripts are stored. |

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
 mic (push-to-talk) ─► speechService ─► parser ─► kioskMachine ─► UI + spoken reply
   Web Speech API       (swappable)      slots      one question     in the passenger's
                                         intents    at a time        language
```

- **`src/speech/speechService.ts`**: speech recognition and speech synthesis behind one `SpeechProvider` interface. The browser implementation needs no key and can be replaced by a cloud or on-device engine (e.g. Whisper or IndicConformer) without changing the UI.
- **`src/nlu/`**: a rule-based parser for code-mixed speech. It reads number words in all six languages (do / dui / rendu / three, …), adult and child counts, class, date and time, and commands (cancel, pause, start again, switch language, help questions).
- **`src/nlu/stationMatcher.ts`**: fuzzy and phonetic matching of names, common spellings, local scripts (पटना, পাটনা, ପାଟନା, பாட்னா) and station codes (PNBE, or spelled "p n b e") against one station record.
  - If two stations are equally likely (Patna → Junction or Patliputra, Kolkata → Howrah or Sealdah), the kiosk asks the passenger to choose.
  - If the best match is below 0.8, it also asks.
- **`src/kiosk/kioskMachine.ts`**: the whole conversation as a pure state machine, so it's unit-tested end to end.

### When things go wrong

| Situation | What the kiosk does |
|---|---|
| Noise or unclear speech | Says "Shor zyada hai, mic ke paas aakar boliye" (too noisy, come closer). After 2 failures it shows common destinations as big cards. |
| Mixed languages | Parses all six languages at once and replies in the language most of the words were in. |
| Passenger wants another language | Tap a language button, or say "Tamil mein bolo" (speak in Tamil). |
| Language or voice not supported by the browser | Explains the fallback and offers "speak in Hindi" or "helper types instead". |
| Mic blocked or no speech recognition | Opens a separate text input for a station helper. |
| Wrong detail heard | A read-back always comes before payment. "Nahi, teen log" changes only the count. |
| Passenger missed the question | "Kya bola?", "dobara boliye", "আবার বলুন" or "say that again" repeats it without changing anything. |
| Hands-free mic hears nothing | Stops listening after 2 silent tries and shows "tap the mic to speak", so it never loops. |
| Passenger goes quiet | Prompts once after 8 seconds, then clears the session 30 seconds later. |
| Pause, cancel, start again | "ruko" (wait), "cancel", "band karo" (stop), "phir se" (start again). |

## Data

Everything is local JSON in `src/data/`:

- `stations.json`: 42 stations with aliases in five scripts
- `trains.json`: 10 fictional trains
- `fares.json`: a fictional fare formula
- `stationInfo.json`: platform, toilet, water and other station facts
- `phrases.json`: every kiosk line in six languages

## Configuration

These are optional. See `.env.example`. All values have defaults, and the app starts without a `.env` file.

## Tech

React 18, TypeScript, Vite, Tailwind CSS and Vitest, served by nginx in Docker on port 3000.
