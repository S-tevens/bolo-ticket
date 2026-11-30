import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import KioskPage from "../kiosk/KioskPage";
import { MachineView } from "./MachineView";
import { FitBox } from "./FitBox";
import { StationBoard } from "./StationBoard";

type Phase = "machine" | "zooming-in" | "kiosk" | "zooming-out";

const DURATION = 700;
/** How long the platform waits before pointing the passenger at the screen. */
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
  // 5 s after the platform appears, point the passenger at the screen. Other activity doesn't dismiss it:
  // the hint stays until the screen (or mic) is tapped, which zooms into the kiosk.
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
          className={`station-bg fixed inset-0 ${animating ? "overflow-hidden" : "overflow-y-auto overflow-x-hidden"}`}
          style={{ scrollbarGutter: "stable" }}
        >
          {/* will-change only while zooming: if it stays on, Chrome keeps the layer rasterised at the zoomed-in
              size after zooming out, runs out of GPU tiles and the machine flickers. */}
          <div
            ref={contentRef}
            className={`relative h-full min-h-[540px] flex flex-col ${animating ? "will-change-transform scene-animating" : ""}`}
            style={style}
          >
            {/* Station roof with lights, and pillars on wide screens */}
            <div className="canopy relative h-12 sm:h-14 shrink-0 flex items-end justify-around px-[6%] pb-2" aria-hidden>
              {Array.from({ length: 6 }).map((_, i) => (
                <span key={i} className={`canopy-light h-1.5 w-10 sm:w-16 rounded-full ${i > 3 ? "hidden sm:block" : ""}`} />
              ))}
            </div>

            {/* The scene between roof and floor: scaled to fit, machine centred, board at the far left */}
            <div className="relative flex-1 min-h-0 flex flex-col px-3 pt-3 lg:pt-4">
              <FitBox id="scene" className="flex-1 w-full">
                <div className="flex flex-col items-center gap-[clamp(8px,1.6vh,18px)]">
                  {/* Narrow screens: the counter sign hangs above the machine */}
                  <div className="xl:hidden">
                    <CounterSign />
                  </div>

                  {/* Narrow screens: the board hangs above the machine */}
                  <div className="lg:hidden w-[min(84vw,360px)]">
                    <StationBoard compact />
                  </div>

                  <MachineView ref={screenRef} onOpenScreen={() => zoomIn(false)} onMic={() => zoomIn(true)} ticket={ticket} hint={hint} />
                </div>
              </FitBox>

              {/* Wide screens: the counter sign hangs from the roof on the right, balancing the board */}
              <div className="hidden xl:block absolute top-0 right-[3%]">
                <CounterSign rods="h-6" />
              </div>

              {/* Wide screens: the board stands on the platform at the far left */}
              <div className="hidden lg:block absolute bottom-0 left-[1.5%] w-[min(19vw,calc((100vh-200px)*0.62))] xl:w-[min(23vw,calc((100vh-200px)*0.62))]">
                <StationBoard />
              </div>
            </div>

            {/* Platform floor, then the safety line, tactile strip, edge and track */}
            <div className="platform-floor shrink-0 flex flex-col">
              <div className={`flex flex-wrap justify-center gap-3 px-4 pt-3 ${animating ? "invisible" : ""}`}>
                <button onClick={() => zoomIn(true)} className="min-h-12 rounded-xl bg-rail-900 text-white px-6 py-2 font-bold focus-visible:ring-4 focus-visible:ring-saffron-500">बोलकर टिकट लें · Speak to book</button>
                <button onClick={() => zoomIn(false)} className="min-h-12 rounded-xl border-2 border-rail-900 bg-white px-5 py-2 font-bold text-rail-900 focus-visible:ring-4 focus-visible:ring-saffron-500">स्क्रीन से शुरू करें · Use the screen</button>
              </div>
              <p className={`text-center text-slate-700 text-sm sm:text-base px-4 pt-2 pb-2 leading-snug transition-opacity ${animating ? "opacity-0" : "opacity-100"}`}>
                Tap the <b>screen</b> or the <b>mic</b> to start · स्क्रीन या माइक छुएँ
                <span className="block text-xs sm:text-sm text-slate-600 mt-0.5">
                  <Link to="/kiosk" className="underline">Open the kiosk directly</Link> · <Link to="/try" className="underline">Try a sample booking</Link> · <Link to="/compare" className="underline">Voice vs form</Link> ·{" "}
                  <Link to="/admin" className="underline">Admin</Link>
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

/** "Ticket counter" sign hanging on two rods. */
function CounterSign({ rods = "h-4" }: { rods?: string }) {
  return (
    <div className="flex flex-col items-center">
      <div className="flex gap-24 sm:gap-32">
        <span className={`block w-0.5 ${rods} bg-slate-500`} />
        <span className={`block w-0.5 ${rods} bg-slate-500`} />
      </div>
      <div className="rounded-lg bg-rail-900 text-white px-5 py-2 shadow-lg text-center leading-tight border-b-4 border-saffron-500">
        <div className="text-lg font-extrabold">टिकट खिड़की · Ticket counter</div>
        <div className="text-xs text-white/75">Unreserved / General · Platform 1 · Chennai Central (demo)</div>
      </div>
    </div>
  );
}
