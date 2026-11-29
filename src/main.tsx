import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { ErrorBoundary } from "./components/ErrorBoundary";
import "./index.css";
import { api } from "./api";
import { speech } from "./speech/speechService";

// Use Wispr speech-to-text when the API has a key; otherwise stay on the browser's recognition.
void api.config().then((c) => c?.wispr && speech.setEngine("wispr"));

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);
