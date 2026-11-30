# Round 2 submission checklist

The dashboard requirements supplied by the entrant are the source for this checklist: one submission by **30 November 2026, 11:59 pm IST**. Check the dashboard before submitting; the public landing page previously listed a different date. This repository cannot confirm dashboard-only rules.

## Before submission

- [ ] Paste the actual Round 2 problem statement and scoring rubric below and explain how this solution answers each requirement. The submission instructions alone do not establish problem fit.
- [ ] Commit and push the final code to the public repository; identify the submitted commit.
- [ ] From a fresh checkout with no `.env`, run `docker compose up --build`. Open http://localhost:3000 and complete a booking.
- [ ] Confirm the submitted commit's CI passes tests, production build, no-key Docker startup, and API ticket verification.
- [ ] Check `/kiosk`, `/admin`, and a newly issued ticket's QR verification link.
- [ ] Rehearse genuine spoken input in the actual recording browser. Automated speech tests use mocks and do not establish recognition accuracy.
- [ ] Check the original-code requirement (about 300+ lines written during the hackathon) against actual commit history. Do not count generated files or dependencies as original code.
- [ ] Record a public/unlisted YouTube demo of no more than 3 minutes. See `demo-script.md`.
- [ ] Review `pitch-deck.pdf`: selectable text covers problem/solution, users and potential scale, dependencies and failure/cost, and launch plan.
- [ ] Include actual Wispr Flow development evidence if the round requests it. App API integration and using Flow to build are different claims.
- [ ] Optional live link: deploy web + API with persistent SQLite storage and HTTPS. Check on another device, without signing in. A localhost QR cannot be opened on a different phone.
- [ ] Submit the GitHub URL, YouTube URL and PDF together. The dashboard allows submission only once.

## Actual problem statement and scoring rubric

Not supplied yet. Copy the dashboard text here before claiming compliance with the problem or rubric.

## Evidence status

- Automated results are reproducible in CI. They are not passenger-test results.
- Public `/admin` sessions are unverified prototype telemetry, including developer and visitor trials. They cannot establish user adoption or business impact.
- Fares, trains, payments and tickets are demonstration data. There is no railway booking or payment integration.
- Six translated interfaces and parser dictionaries are implemented. Speech recognition and available spoken voices vary by engine, browser and device; Bhojpuri currently uses Hindi recognition/voice.
- No field-study results or measured queue-time savings are claimed. Use `user-testing.md` to collect consented results.

## Submission links (fill with actual deliverables)

GitHub: https://github.com/S-tevens/bolo-ticket

Submitted commit: pending

YouTube demo: pending recording/upload

PDF: docs/pitch-deck.pdf

Optional HTTPS demo: pending deployment

Wispr development evidence: pending entrant-provided evidence
