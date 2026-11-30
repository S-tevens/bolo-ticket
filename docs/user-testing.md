# Small, honest usability study

Purpose: learn whether target users can request and correct a journey without a form or helper. This is a prototype study, not a railway field deployment. Seek consent; do not collect names, IDs or raw audio by default.

Recruit 5-8 consenting adults, including people who prefer Hindi or another supported interface language. Record language, relevant ticket-form familiarity, browser/device and speech engine. If only friends/developers participate, disclose that limitation.

Give each participant these tasks without rehearsing the wording:

1. Book a General journey for two adults to Patliputra today.
2. Ask for Patna and resolve the station ambiguity.
3. Change the journey to tomorrow with one adult and one child; verify unchanged destination.
4. Repeat the same task with the manual comparison form. Alternate which method comes first across participants.
5. Explain the final ticket back to the facilitator. Confirm they understand this is a demo and no payment occurred.

For every attempt record: anonymous participant code, task, language, engine, environment, final details correct, completed, helper used, elapsed time to confirmation, correction count and failure reason. Count abandoned attempts in the denominator. A helper-assisted completion is not an unassisted success. Timing starts at the same point in both flows; exclude neither failures nor slow attempts selectively.

Export `/admin` JSON for the controlled session and retain separate participant observations. Public telemetry may contain unrelated visitor trials and is not verified study evidence. Never describe a typed request as a spoken test.

## Blank observation template

```json
{
  "participant": null,
  "task": null,
  "preferredLanguage": null,
  "browserDevice": null,
  "speechEngine": null,
  "environment": null,
  "method": null,
  "completed": null,
  "finalDetailsCorrect": null,
  "helperUsed": null,
  "secondsToConfirm": null,
  "corrections": null,
  "failureReason": null
}
```

Report the actual sample size, completion rate, wrong-detail rate, assisted rate and median time for matched tasks. Publish no improvement percentage until the matching measurements exist. Describe small sample size, convenience recruitment and quiet-room testing as limitations. Never claim station noise robustness from synthetic tests alone.

## Speech support matrix

| Interface | Recognition request | Spoken response | Human validation |
|---|---|---|---|
| Hindi | hi-IN browser / hi Wispr | Installed Hindi voice | Not recorded in repo |
| Bhojpuri | Hindi recognition | Installed Hindi voice | Not recorded in repo |
| Bengali | bn-IN / bn | Installed Bengali voice | Not recorded in repo |
| Odia | or-IN / or | Installed Odia voice | Not recorded in repo |
| Tamil | ta-IN / ta | Installed Tamil voice | Not recorded in repo |
| English | en-IN / en | Installed English voice | Not recorded in repo |

Translated screens and rule-based parsing do not establish live ASR accuracy. Missing voices use visible text; recognition failures offer the helper input. Do not claim full offline speech: browser/cloud recognition may require internet. Loading an already-open page offline is also different from installing an offline application.

## Facilitator log

Open `/compare/pilot` from the comparison page. Open each method from the log so its sessions stay out of public demo telemetry. Participants perform the task in the app. The facilitator starts and stops the timer, transcribes the confirmed fields, and records help and input methods. Use equivalent correction timing for both methods. Export each trial before closing or reloading the log. Keep incomplete attempts in the dataset.

The replay suite runs synthetic Hindi and Hindi-English transcripts through the dialogue state machine and checks final fields and ambiguity recovery. For live ASR evaluation, collect recordings only with consent and record the engine and device. Compare engine transcripts with human-checked transcripts separately from the timed usability pilot. Report station, count and date correctness by attempt. The automated fixtures do not measure speech recognition accuracy.
