/// <reference types="vitest" />
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  // In development the API runs separately (npm run dev:api); forward /api to it like nginx does in Docker.
  server: { port: 3000, proxy: { "/api": "http://localhost:8080" } },
  preview: { port: 3000, proxy: { "/api": "http://localhost:8080" } },
  test: { environment: "node", include: ["tests/**/*.test.ts"] },
});
