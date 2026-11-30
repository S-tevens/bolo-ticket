"""Generate matching selectable-text PDF and editable HTML. Requires reportlab for authoring only."""
from pathlib import Path
from html import escape
from reportlab.pdfgen import canvas
from reportlab.lib.colors import HexColor
from reportlab.platypus import Paragraph
from reportlab.lib.styles import ParagraphStyle

ROOT = Path(__file__).resolve().parents[1]
SLIDES = [
    ("01 / PROBLEM + SOLUTION", "Bolo Ticket", "Say the journey. Check the details. Get a demo ticket.", [
        ("Who struggles", "A passenger who prefers a regional language and needs help navigating ticket forms or station names."),
        ("What we built", "A conversational General-ticket prototype: clarify an ambiguous station, change passengers or date, hear the summary, then receive a virtual demo ticket."),
        ("Boundary", "Simulated fares, trains and payments. No actual railway booking or seat reservation. Tickets are not valid for travel.")]),
    ("02 / DIFFERENTIATION", "The correction is the product", "A concrete workflow, with an explicit check before payment.", [
        ("1. Understand", 'Passenger: "Two adults to Patna, today." The kiosk asks: Patna Junction or Patliputra? It does not silently choose between them.'),
        ("2. Correct", 'Passenger: "Actually, one adult and one child, tomorrow." The destination stays; passenger counts and date change. The kiosk reads back the final details.'),
        ("3. Verify", "Demo payment produces a paper-style ticket. The API signs its record; the QR opens matching journey details. Offline copies are labelled not verifiable.")]),
    ("03 / USERS + POTENTIAL SCALE", "Start with one travel corridor", "Initial user hypothesis: Hindi-preferring travellers using a Chennai-origin kiosk.", [
        ("Users and reach", "Begin with 5-8 consenting adults recruited through a migrant-support community. Include people who find ticket forms difficult. This recruitment is proposed, not completed."),
        ("Potential footprint", "Illustrative scenario: 100 assisted locations x 20 sessions/day = 2,000 sessions/day. These are planning assumptions, not market research, signed partners or adoption."),
        ("Existing alternatives", "RailOne and multilingual ATVMs already serve digital ticketing. Our proposed advantage is spoken clarification and correction for people who struggle with forms. Validate that advantage with matched tasks.")]),
    ("04 / WORKING PROTOTYPE + EVIDENCE", "Working software; honest evidence", "The repository includes automated checks and a one-command no-key startup.", [
        ("Implemented", "React kiosk, rule-based multilingual parser, station disambiguation, read-back, demo payment, SQLite ticket records, QR verification and structured session metrics."),
        ("Reproducible checks", "GitHub CI runs tests, type-check/build, Docker Compose without .env or keys, then issues and verifies a ticket through nginx. Run the same checks on the submitted commit."),
        ("Still to measure", "Human speech accuracy, unassisted completion, wrong-detail rate and matched voice/form timings. No passenger-study results or queue-time savings are claimed. Public telemetry is unverified.")]),
    ("05 / DEPENDENCIES + FAILURE + COST", "Useful even when speech fails", "No secret keys are required to start the app and reach the main screen.", [
        ("Speech and models", "Default: browser speech recognition and installed text-to-speech voices. Optional: server-side Wispr transcription with a key. The parser uses local rules; there is no LLM dependency. Audio is sent to the selected recognition provider."),
        ("Failure behaviour", "Missing permission or service failure offers helper typing. Repeated Wispr failures switch to browser speech. API failure allows an unverified offline demo ticket. No full offline speech guarantee."),
        ("Cost and language limits", "Hosting and SQLite storage remain operating costs. Verify Wispr pricing, quotas and terms before deployment; apply usage limits. Six translated interfaces exist; Bhojpuri uses Hindi recognition/voice. Accuracy needs device-specific testing.")]),
    ("06 / LAUNCH + LEARNING", "Earn a small pilot first", "Proposed launch through a community partner, then an authorized ticketing partner.", [
        ("First users", "Recruit a supervised community test with 5-8 adults. Give each person the same booking and correction tasks with voice and a manual form; alternate task order. Seek consent and avoid collecting personal identifiers."),
        ("Success measurements", "Report completed/attempted tasks, wrong final details, helper rate and median time. Include failures and sample size. Export session counts and keep participant observations separate. Broaden language claims only after validation."),
        ("Growth and business hypothesis", "If usability improves, seek one assisted-service partner and an authorized railway integration. Test a per-kiosk support subscription with operators. Pricing, procurement, permissions and willingness to pay remain unvalidated.")]),
    ("07 / SUBMISSION + NEXT STEP", "One clear, working demonstration", "Prototype scope for Round 2; deeper implementation belongs in the finale.", [
        ("Submit", "Public GitHub code with docker-compose.yml and .env.example; no-key startup; a public/unlisted YouTube demo <=3 minutes; this selectable-text PDF. An HTTPS live link is optional."),
        ("Show", "One actual spoken request, station clarification, a spoken correction, read-back, simulated payment and QR verification. Demonstrate helper fallback honestly. Use genuine Wispr development evidence where required."),
        ("Before the one-time submission", "Confirm the dashboard problem statement and rubric, verify the final commit in CI, record the real demo and check every link. Participant evidence and Wispr usage have not been supplied; do not invent them.")])
]
navy, yellow, ink = '#0b203a', '#ffca28', '#e8eef6'
style = ParagraphStyle('body', fontName='Helvetica', fontSize=21, leading=29, textColor=HexColor(ink))
small = ParagraphStyle('small', fontName='Helvetica', fontSize=10, leading=13, textColor=HexColor('#b6c4d6'))
out = ROOT / 'docs/pitch-deck.pdf'
c = canvas.Canvas(str(out), pagesize=(1280,720))
c.setTitle('Bolo Ticket - Round 2 Prototype Pitch'); c.setAuthor('Bolo Ticket team')
html = []
for index, (tag, title, subtitle, blocks) in enumerate(SLIDES):
    c.setFillColor(HexColor(navy)); c.rect(0,0,1280,720,fill=1,stroke=0)
    c.setFillColor(HexColor(yellow)); c.rect(58,654,54,6,fill=1,stroke=0)
    c.setFont('Helvetica-Bold',14); c.drawString(58,625,tag)
    c.setFillColor(HexColor('#ffffff')); c.setFont('Helvetica-Bold',48); c.drawString(58,558,title)
    p=Paragraph(escape(subtitle), ParagraphStyle('sub',parent=style,fontSize=23,leading=31))
    _,h=p.wrap(1150,100);p.drawOn(c,58,521-h)
    y=454
    for heading, body in blocks:
        c.setFillColor(HexColor(yellow));c.setFont('Helvetica-Bold',19);c.drawString(58,y,heading.upper())
        p=Paragraph(escape(body),style);_,h=p.wrap(1150,180);p.drawOn(c,58,y-15-h)
        y-=h+54
    assert y>65, (index,y)
    foot='BOLO TICKET  /  PROTOTYPE - NOT VALID FOR TRAVEL'
    c.setFillColor(HexColor('#b6c4d6'));c.setFont('Helvetica',11);c.drawString(58,30,foot);c.drawRightString(1222,30,f'{index+1} / {len(SLIDES)}')
    if index == 2:
        source = "Source: Indian Parliament, AU2337 (19 Dec 2025): sansad.in/getFile/annex/269/AU2337_xyHw3B.pdf?source=pqars"
        c.setFont("Helvetica", 10); c.drawString(58, 56, source)
        c.linkURL("https://sansad.in/getFile/annex/269/AU2337_xyHw3B.pdf?source=pqars", (58,52,1220,68), relative=0)
    c.showPage()
    html.append('<section><div class="tag">'+escape(tag)+'</div><h1>'+escape(title)+'</h1><p class="subtitle">'+escape(subtitle)+'</p>'+''.join('<article><h2>'+escape(h)+'</h2><p>'+escape(b)+'</p></article>' for h,b in blocks)+'<footer>'+foot+f' · {index+1}/{len(SLIDES)}</footer></section>')
c.save()
(ROOT/'docs/pitch-deck.html').write_text('''<!doctype html><html lang="en"><meta charset="utf-8"><title>Bolo Ticket - Round 2</title><style>
*{box-sizing:border-box}body{margin:0;background:#182c45;color:#e8eef6;font:21px/1.38 Arial,sans-serif}section{position:relative;width:1280px;min-height:720px;padding:48px 58px 65px;margin:24px auto;background:#0b203a;page-break-after:always}.tag,h2{color:#ffca28}h1{color:white;font-size:48px;margin:25px 0 12px}h2{font-size:19px;text-transform:uppercase;margin:22px 0 8px}p{margin:0}.subtitle{font-size:23px;margin-bottom:24px}footer{position:absolute;bottom:25px;font-size:11px;color:#b6c4d6}@page{size:1280px 720px;margin:0}@media print{section{margin:0;height:720px}body{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
</style>'''+''.join(html)+'</html>')
print(out)
