import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { defineConfig } from "vite";
import ssrPlugin from "vite-ssr-components/plugin";
import { articlesPlugin } from "./build/articles-plugin";

export default defineConfig({
  plugins: [articlesPlugin(), tailwindcss(), cloudflare(), ssrPlugin()],
});
