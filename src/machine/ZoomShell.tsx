import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import KioskPage from "../kiosk/KioskPage";
import { MachineView } from "./MachineView";
import { FitBox } from "./FitBox";

type Phase = "machine" | "zooming-in" | "kiosk" | "zooming-out";

const DURATION = 700;
const HINT_DELAY_MS = 5_000;
const EASE = "cubic-bezier(0.65, 0, 0.25, 1)";
const reducedMotion = () => typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;

/**
 * Landing view: the vending machine in a station. Tapping its screen zooms the camera into the screen,
 * then hands over to the full-size kiosk. "View machine" zooms back out. The kiosk stays mounted throughout,
 * so its session survives the round trip.
 */
export default function ZoomShell() {
  const [phase, setPhase] = useState<Phase>(() => (new URLSearchParams(window.location.search).has("kiosk") ? "kiosk" : "machine"));
  const [style, setStyle] = useState<CSSProperties>({});
  const [micRequest, setMicRequest] = useState(0);
  const [ticket, setTicket] = useState<string | null>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const screenRef = useRef<HTMLButtonElement>(null);

  /** Transform that makes the machine's screen fill the viewport. */
  const zoomedStyle = useCallback((): CSSProperties => {
    const s = screenRef.current?.getBoundingClientRect();
    const c = contentRef.current?.getBoundingClientRect();
    if (!s || !c) return {};
    const scale = Math.max(window.innerWidth / s.width, window.innerHeight / s.height);
    const originX = s.left - c.left + s.width / 2;
    const originY = s.top - c.top + s.height / 2;
    const dx = window.innerWidth / 2 - (s.left + s.width / 2);
    const dy = window.innerHeight / 2 - (s.top + s.height / 2);
    return { transformOrigin: `${originX}px ${originY}px`, transform: `translate(${dx}px, ${dy}px) scale(${scale})` };
  }, []);

  const zoomIn = useCallback(
    (withMic: boolean) => {
      if (phase !== "machine") return;
      const finish = () => {
        setPhase("kiosk");
        setStyle({});
        if (withMic) setMicRequest((n) => n + 1);
      };
      if (reducedMotion()) return finish();
      setStyle({ ...zoomedStyle(), transition: `transform ${DURATION}ms ${EASE}` });
      setPhase("zooming-in");
      window.setTimeout(finish, DURATION + 20);
    },
    [phase, zoomedStyle],
  );

  const zoomOut = useCallback(() => {
    if (reducedMotion()) return setPhase("machine");
    setStyle({ opacity: 0 });
    setPhase("zooming-out");
  }, []);

  // Zoom-out: measure the machine at rest, jump to the zoomed-in pose, then animate back to rest.
  useLayoutEffect(() => {
    if (phase !== "zooming-out") return;
    const zoomed = zoomedStyle();
    setStyle({ ...zoomed, transition: "none" });
    const raf = requestAnimationFrame(() =>
      requestAnimationFrame(() => setStyle({ transformOrigin: zoomed.transformOrigin, transform: "none", transition: `transform ${DURATION}ms ${EASE}` })),
    );
    const done = window.setTimeout(() => {
      setPhase("machine");
      setStyle({});
    }, DURATION + 60);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(done);
    };
  }, [phase, zoomedStyle]);

  const showMachine = phase !== "kiosk";
  // Show the callout after five seconds and retain it until entry into the kiosk.
  const [hint, setHint] = useState(false);
  useEffect(() => {
    setHint(false);
    if (phase !== "machine") return;
    const id = window.setTimeout(() => setHint(true), HINT_DELAY_MS);
    return () => window.clearTimeout(id);
  }, [phase]);
  const animating = phase === "zooming-in" || phase === "zooming-out";

  return (
    <>
      {showMachine && (
        <div
          className={`station-bg station-night fixed inset-0 ${animating ? "overflow-hidden" : "overflow-y-auto overflow-x-hidden"}`}
          style={{ scrollbarGutter: "stable" }}
        >
          <div ref={contentRef} className={`relative min-h-full flex flex-col ${animating ? "will-change-transform scene-animating" : ""}`} style={style}>
            {/* Station roof with lights, and pillars on wide screens */}
            <div className="canopy relative h-14 sm:h-16 shrink-0 flex items-end justify-around px-[6%] pb-2" aria-hidden>
              {Array.from({ length: 6 }).map((_, i) => (
                <span key={i} className={`canopy-light h-1.5 w-10 sm:w-16 rounded-full ${i > 3 ? "hidden sm:block" : ""}`} />
              ))}
            </div>
            <div className="pillar hidden xl:block absolute top-14 sm:top-16 bottom-0 left-[3%] w-7 rounded-sm" aria-hidden />
            <div className="pillar hidden xl:block absolute top-14 sm:top-16 bottom-0 right-[3%] w-7 rounded-sm" aria-hidden />

            <div className="station-traffic" aria-hidden="true">
              <div className="station-traffic-pass station-traffic-near">
                <img src="/images/concourse-walkers.webp" alt="" decoding="async" />
              </div>
              <div className="station-traffic-pass station-traffic-far">
                <img src="/images/concourse-walkers.webp" alt="" decoding="async" />
              </div>
            </div>

            <div className="station-content relative flex flex-col items-center gap-5 px-4 pt-6">
              {/* Hanging counter sign */}
              <div className="flex flex-col items-center">
                <div className="flex gap-24 sm:gap-32">
                  <span className="block w-0.5 h-5 bg-slate-500" />
                  <span className="block w-0.5 h-5 bg-slate-500" />
                </div>
                <div className="rounded-lg bg-rail-900 text-white px-5 py-2 shadow-lg text-center leading-tight border-b-4 border-saffron-500">
                  <div className="text-lg font-extrabold">टिकट खिड़की · Ticket counter</div>
                  <div className="text-xs text-white/75">Unreserved / General · Platform 1 · Chennai Central (sample)</div>
                </div>
              </div>

              <div className="station-intro">
                <figure className="hackathon-brand">
                  <div className="hackathon-sign">
                    <img src="/images/scaler-wisper-railway-sign.png" alt="Scaler × Wisper hackathon railway sign" width="1122" height="1402" fetchPriority="high" />
                  </div>
                </figure>
                <h1>A ticket starts <br />with a <em>conversation.</em></h1>
                <p>Speak in your language, check the journey, and collect your sample ticket.</p>
                <div className="home-actions"><button className="station-start" onClick={() => zoomIn(true)}><span>Start your ticket <span aria-hidden="true">→</span></span><small lang="hi">शुरू करें</small></button>
                  <button className="home-touch" onClick={() => zoomIn(false)}>Use touch or type · टाइप करें</button></div>
                <Link className="station-caption station-guide" to="/try">Follow a guided booking <span aria-hidden="true">↗</span></Link>
              </div>

              <div className="station-scene flex items-end justify-center">
                <FitBox id="home-machine" className="home-machine-fit"><MachineView ref={screenRef} onOpenScreen={() => zoomIn(false)} onMic={() => zoomIn(true)} ticket={ticket} hint={hint} /></FitBox>
                <img className="platform-queue" src="/images/station-ticket-queue.png" alt="" aria-hidden="true" width="1774" height="887" decoding="async" />
              </div>
            </div>

            {/* Platform floor, then the safety line, tactile strip, edge and track */}
            <div className="platform-floor shrink-0 flex flex-col">
              <p className={`text-center text-slate-700 text-sm sm:text-base px-4 pt-2 pb-2 leading-snug transition-opacity ${animating ? "opacity-0" : "opacity-100"}`}>
                <span className="block text-sm text-slate-700">
                  <Link to="/compare" className="underline">Voice vs form</Link> ·{" "}
                  <Link to="/admin" className="underline">Booking evidence</Link>
                </span>
              </p>
              <div className="h-1.5 bg-yellow-400" aria-hidden />
              <div className="tactile h-3 mt-2" aria-hidden />
              <div className="h-2 bg-gradient-to-b from-slate-100 to-slate-400" aria-hidden />
              <div className="track h-6" aria-hidden />
            </div>
          </div>
        </div>
      )}

      {/* The kiosk is always mounted so a session survives zooming out and back in. */}
      <div className={phase === "kiosk" ? "zoom-fade-in" : "hidden"} aria-hidden={phase !== "kiosk"}>
        <KioskPage onExit={zoomOut} micRequest={micRequest} onTicket={setTicket} />
      </div>
    </>
  );
}
