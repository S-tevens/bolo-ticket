# Bolo Ticket: working demo, maximum 3 minutes

Aim for 2:45, leaving 15 seconds for slow speech or loading. Show the real application. Do not represent typed helper input as speech or invented metrics as user results.

## Rehearsal

1. Start the full app with `docker compose up --build`, without a `.env`. Use Chrome/Edge on localhost, or the deployed HTTPS URL. Allow the microphone.
2. Choose Hindi or English and verify an installed spoken voice. Rehearse the exact requests with the actual microphone; browser recognition can depend on connectivity.
3. If demonstrating Wispr API speech, configure a genuine key on the server and check the engine indicator. If using browser speech, name it accurately. Record Wispr Flow used during development separately if the round asks for that evidence.
4. Confirm both containers are running, issue a ticket and open its QR link. A remote phone needs a reachable HTTPS host.
5. Close unrelated tabs. Keep any keys, environment files and personal account details outside the recording.

| Time | Show and say |
|---|---|
| 0:00-0:15 | Home screen. “Bolo Ticket helps a passenger who struggles with ticket forms describe a General journey in their language. This is a working prototype with simulated fares and payment.” |
| 0:15-0:40 | Press **Speak to book**, select Hindi if needed. Say “Do bade Patna, general, aaj.” Show the understood details and the Patna Junction / Patliputra clarification. Choose Patliputra by voice. |
| 0:40-1:10 | On read-back, say “Nahi, ek bada ek bachcha, kal.” Show passengers and date changing while the destination stays. Listen to the final summary before confirming. If this exact phrase is not recognized reliably in rehearsal, use two shorter spoken corrections and keep them visible. |
| 1:10-1:35 | Confirm, choose Demo UPI or Cash, simulate receipt. Explain that no money moves. Show the virtual paper ticket, matching journey details and demo notice. |
| 1:35-1:55 | Open its QR verification link. Show “Genuine demo ticket” and the same details. Explain that this validates this prototype's record, not railway travel authority. |
| 1:55-2:15 | Show the helper fallback and explain it is marked assisted. Demonstrate an actual permission/network failure only if reproducible; otherwise describe the fallback without staging a failure. |
| 2:15-2:35 | Show `/admin` and export. Explain voice-only vs assisted counts. Report genuine participant results only if collected; otherwise say user validation is the next step. |
| 2:35-2:45 | “The next pilot is a supervised community test. Real railway issuance requires an authorized integration. Our goal is accurate, understandable booking with fewer steps.” |

Upload to YouTube as public or unlisted. Verify playback in a signed-out browser, duration <=3:00, audible speech, legible text and correct links. Do not upload a narrated mock-up as a working demonstration.
