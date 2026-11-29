# Bolo Ticket: demo video script (under 3 minutes)

**Setup before recording**
- Run `docker compose up --build` and open http://localhost:3000 in **Chrome**. Allow the microphone.
- Make sure a Hindi voice is available (Chrome has "Google हिन्दी" built in).
- Record the browser window plus your microphone audio, using OBS or the Windows Game Bar (Win + Alt + R). Upload the video to YouTube as **Unlisted**.

| Time | On screen | What you say / do |
|---|---|---|
| 0:00–0:15 | The platform at `/`: the **Scaler × Wispr** station board and the ticket machine. Tap the machine's screen to zoom in | **Narration:** "At Chennai Central, a worker from Bihar wants to go home. He speaks Bhojpuri and some Hindi. The clerk speaks Tamil and English. The boards show station codes he can't read. Bolo Ticket lets him just say it." |
| 0:15–0:25 | Tap the mic **once** (hands-free is on: no more taps until payment) | The kiosk says "नमस्ते! बोलिए, कहाँ जाना है?" (Hello! Where do you want to go?) After the beep, say: **"Do log Patna, general, aaj raat"** (two people, Patna, general, tonight). Point at the **"Understood so far"** chips filling in. |
| 0:25–0:40 | Two big cards | The kiosk asks "पटना जंक्शन या पाटलिपुत्र?" (Patna Junction or Patliputra?) Say **"Kya bola?"** (what did you say?) and it repeats the question. **Narration:** "Patna has two big stations, so it asks instead of guessing." Say **"Patliputra"**. |
| 0:40–0:50 | Adult/child picker | The kiosk asks how many adults and how many children. Say **"do bade"** (two adults). |
| 0:50–1:10 | Read-back screen | The kiosk reads back the from and to stations, tonight's date, the passengers, General class and the fare, and warns that a General ticket has no seat reservation. Point out the separate **Sample timetable**. |
| 1:10–1:25 | Correction | Say **"Nahi, teen log"** (no, three people). **Narration:** "Only the count changes; everything else is kept." It asks for the split again. Say **"do bade ek bachcha"** (two adults, one child). The new read-back appears. |
| 1:25–1:40 | Payment | Say **"haan"** (yes), tap **Demo UPI**, show the "not payable" sample QR, then tap **Mark payment received**. |
| 1:40–1:55 | Ticket | The ticket is marked **DEMO — NOT VALID FOR TRAVEL**. The platform and time are shown separately as sample information. Tap **View machine**: the camera zooms out and the ticket slides out of the machine's tray. |
| 1:55–2:05 | Help question | The conversation log shows the whole exchange so far. Tap the mic and say **"Platform kahan hai?"** (where's the platform?). It answers "Platform 4, 21:15". |
| 2:05–2:25 | New ticket, other languages | Tap **New ticket** → tap **বাংলা** → say **"দুই জন হাওড়া"** (two people, Howrah). It replies in Bengali. Then say **"Tamil mein bolo"** (speak in Tamil) to show a mid-way language switch. |
| 2:25–2:35 | Noise fallback | Mumble twice. It says "Shor zyada hai…" (it's too noisy), then shows big destination cards. |
| 2:35–2:50 | `/compare`, then `/admin` | Fill the manual form with the same request: the dropdown has 41 stations. Show voice vs form time, the "✓ Identical details" check, then `/admin` (turns, corrections, failures, time to ticket). |
| 2:50–2:58 | Close | **Narration:** "Speak in your language, get the right ticket. No codes, no typing. Bolo Ticket." |

**Tips**
- Rehearse once, so the clarification and the correction both happen on camera.
- If the room is noisy, the "move closer" message is part of the demo, not a failure.
- Keep the whole video under 3:00. Cut the language-switch or noise section if you run long.
