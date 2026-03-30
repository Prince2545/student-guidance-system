import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    setupFiles: "./src/test/setup.js",
    globals: true,
    // Windows + workspace paths with spaces can cause Vitest workers to hang.
    // Force single-thread execution to keep the runner reliable.
    pool: "threads",
    singleThread: true,
    fileParallelism: false,
  }
})
