// A kiosk must never show a blank screen. If any part of the interface crashes, show a friendly
// "starting over" message in Hindi and English, then reload to a clean state after a few seconds.
import { Component, type ErrorInfo, type ReactNode } from "react";

const RESTART_AFTER_MS = 6000;

interface State {
  failed: boolean;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { failed: false };
  private timer: number | undefined;

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("[kiosk] interface error", error, info.componentStack);
    this.timer = window.setTimeout(() => window.location.assign(window.location.pathname), RESTART_AFTER_MS);
  }

  componentWillUnmount() {
    window.clearTimeout(this.timer);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <div className="min-h-screen grid place-items-center bg-rail-900 text-white p-6 text-center" role="alert">
        <div className="max-w-md flex flex-col items-center gap-4">
          <div className="text-5xl" aria-hidden>
            🔄
          </div>
          <h1 className="text-3xl font-extrabold">माफ़ कीजिए, फिर से शुरू कर रहे हैं</h1>
          <p className="text-xl text-white/85">Sorry, something went wrong. Starting over…</p>
          <button
            onClick={() => window.location.assign(window.location.pathname)}
            className="mt-2 rounded-2xl bg-saffron-500 text-rail-900 px-6 py-3 text-xl font-bold"
          >
            अभी शुरू करें · Start now
          </button>
        </div>
      </div>
    );
  }
}
