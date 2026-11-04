import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

// BASE_PATH lets the static build live under a sub-path (e.g. GitHub Pages: /Exploration2/).
export default defineConfig({
  base: process.env.BASE_PATH ? `${process.env.BASE_PATH.replace(/\/$/, "")}/` : "/",
  plugins: [react(), tailwindcss()],
  test: { include: ["src/**/*.test.ts"] },
});
