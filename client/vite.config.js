import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteSingleFile } from "vite-plugin-singlefile";

export default defineConfig(({ mode }) => {
  const isDemo = mode === "demo";
  return {
    plugins: [react(), ...(isDemo ? [viteSingleFile()] : [])],
    define: {
      "import.meta.env.VITE_DEMO_MODE": JSON.stringify(isDemo ? "true" : "false")
    },
    server: {
      port: 5173,
      proxy: {
        "/api": { target: "http://localhost:5000", changeOrigin: true },
        "/uploads": { target: "http://localhost:5000", changeOrigin: true },
        "/socket.io": { target: "http://localhost:5000", ws: true }
      }
    },
    build: {
      outDir: isDemo ? "../demo-dist" : "dist",
      emptyOutDir: true,
      sourcemap: false
    }
  };
});
