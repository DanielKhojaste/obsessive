import { defineConfig } from "vite";
import obsessive from "../src/vite.ts";

export default defineConfig({ plugins: [obsessive()] });
