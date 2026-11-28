import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// Which backend the /api proxy talks to:
//   npm run dev      -> Node/Express  (port 5000)
//   npm run dev:py   -> Python/FastAPI (port 8000)
const BACKENDS = {
  development: "http://localhost:5000",
  python: "http://localhost:8000",
};

export default defineConfig(({ mode }) => ({
  plugins: [react()],
  server: {
    port: 5173,
    // Any request to /api goes to the backend -> no CORS issues in dev
    proxy: { "/api": BACKENDS[mode] ?? BACKENDS.development },
  },
}));
