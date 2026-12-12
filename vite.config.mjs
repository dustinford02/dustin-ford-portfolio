import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  build: {
    outDir: "dist/client",
  },
  optimizeDeps: {
    include: ["react", "react-dom/client"],
  },
  server: {
    host: "0.0.0.0",
    allowedHosts: ["terminal.local"],
    warmup: {
      clientFiles: ["./src/main.jsx"],
    },
  },
  plugins: [
    react(),
    {
      // Puts the built viewer filename into the main chunk so Cancel can fetch that exact URL.
      // The string is not a static import, so Vite still emits one hashed viewer chunk.
      name: "robot-viewer-chunk-url",
      apply: "build",
      generateBundle(_options, bundle) {
        const viewer = Object.values(bundle).find((item) => item.type === "chunk" && item.name === "robot-viewer");
        if (!viewer) return;
        const file = viewer.fileName.split("/").pop();
        for (const item of Object.values(bundle)) {
          if (item.type === "chunk" && item.code?.includes("__ROBOT_VIEWER_CHUNK__")) {
            item.code = item.code.replaceAll("__ROBOT_VIEWER_CHUNK__", file);
          }
        }
      },
    },
  ],
});
