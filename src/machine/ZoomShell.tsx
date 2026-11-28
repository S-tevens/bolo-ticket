import { useCallback, useLayoutEffect, useRef, useState, type CSSProperties } from "react";
import { Link } from "react-router-dom";
import KioskPage from "../kiosk/KioskPage";
import { MachineView } from "./MachineView";

type Phase = "machine" | "zooming-in" | "kiosk" | "zooming-out";

const DURATION = 700;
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
  const animating = phase === "zooming-in" || phase === "zooming-out";

  return (
    <>
      {showMachine && (
        <div
          className={`station-bg fixed inset-0 ${animating ? "overflow-hidden" : "overflow-y-auto overflow-x-hidden"}`}
          style={{ scrollbarGutter: "stable" }}
        >
          <div ref={contentRef} className="min-h-full flex flex-col items-center justify-center gap-5 px-4 py-8 will-change-transform" style={style}>
            <div className="rounded-xl bg-rail-900 text-white px-5 py-2 shadow-lg text-center leading-tight">
              <div className="text-lg font-extrabold">टिकट · Tickets</div>
              <div className="text-xs text-white/70">Unreserved / General · Chennai Central (demo)</div>
            </div>
            <MachineView ref={screenRef} onOpenScreen={() => zoomIn(false)} onMic={() => zoomIn(true)} ticket={ticket} />
            <p className={`text-center text-slate-700 text-lg transition-opacity ${animating ? "opacity-0" : "opacity-100"}`}>
              Tap the <b>screen</b> or the <b>mic</b> to start · स्क्रीन या माइक छुएँ
              <span className="block text-sm text-slate-500 mt-1">
                <Link to="/kiosk" className="underline">Open the kiosk directly</Link> · <Link to="/compare" className="underline">Voice vs form</Link> ·{" "}
                <Link to="/admin" className="underline">Admin</Link>
              </span>
            </p>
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
