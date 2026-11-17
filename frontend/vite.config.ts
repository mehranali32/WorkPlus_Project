import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    allowedHosts: true, //   use for  ngrok link to allow other devices on your Wi-Fi to open the site
    host: true, // lets other devices on your Wi-Fi open the site
    port: 5173,
    // Any request starting with /api is forwarded to the backend.
    // The browser thinks it's the same site, so login cookies work without CORS trouble.
    proxy: {
      "/api": { target: "http://localhost:5000", changeOrigin: true },
    },
  },
});
