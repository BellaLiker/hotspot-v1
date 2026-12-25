import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// /api requests are passed to the backend, so the login cookie just works
export default defineConfig({
    plugins: [react()],
    server: { proxy: { "/api": "http://127.0.0.1:5000" } }
});
