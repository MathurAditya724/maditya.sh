import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import type { Manifest, Plugin } from "vite";
import { generateArticles } from "./articles";

export function articlesPlugin(): Plugin {
  let contentDirectory: string;
  return {
    name: "static-articles",
    configResolved(config) {
      contentDirectory = resolve(config.root, "content/articles");
    },
    async writeBundle(output) {
      if (this.environment.name !== "client") return;
      if (!output.dir)
        throw new Error("Static articles require a client output directory.");
      const manifest: Manifest = JSON.parse(
        await readFile(join(output.dir, ".vite/manifest.json"), "utf8"),
      );
      const stylesheet = manifest["src/style.css"]?.file;
      const script = manifest["src/client.ts"]?.file;
      if (!stylesheet || !script)
        throw new Error(
          "Missing site stylesheet or client script in the build manifest.",
        );
      const files = await generateArticles(contentDirectory, {
        stylesheet: `/${stylesheet}`,
        script: `/${script}`,
      });
      await rm(join(output.dir, "articles"), { recursive: true, force: true });
      for (const file of files) {
        const path = join(output.dir, file.path);
        await mkdir(dirname(path), { recursive: true });
        await writeFile(path, file.content);
      }
      this.info(
        `Generated ${files.filter((file) => file.path.endsWith(".html")).length} static article pages.`,
      );
    },
    configureServer(server) {
      server.watcher.add(contentDirectory);
      server.watcher.on("all", (_event, file) => {
        if (file.startsWith(`${contentDirectory}/`))
          server.ws.send({ type: "full-reload" });
      });
      server.middlewares.use(async (request, response, next) => {
        const url = new URL(request.url ?? "/", "http://localhost");
        if (
          url.pathname !== "/articles" &&
          !url.pathname.startsWith("/articles/") &&
          url.pathname !== "/rss.xml" &&
          url.pathname !== "/sitemap.xml"
        )
          return next();
        if (request.method !== "GET" && request.method !== "HEAD") {
          response.writeHead(405, { Allow: "GET, HEAD" });
          return response.end();
        }
        try {
          const files = await generateArticles(
            contentDirectory,
            { stylesheet: "/src/style.css", script: "/src/client.ts" },
            true,
          );
          const path = decodeURIComponent(url.pathname).replace(/\/$/, "");
          const file = files.find(
            (file) => file.path === path || file.path === `${path}/index.html`,
          );
          if (!file) {
            response.writeHead(404, {
              "Content-Type": "text/plain; charset=utf-8",
              "Cache-Control": "no-store",
            });
            return response.end("Not found");
          }
          const canonicalPath = file.path.replace(/\/index\.html$/, "");
          if (
            file.path.endsWith("/index.html") &&
            url.pathname !== canonicalPath
          ) {
            response.writeHead(307, {
              Location: `${canonicalPath}${url.search}`,
            });
            return response.end();
          }
          const type =
            typeof file.content === "string"
              ? file.path.endsWith(".xml")
                ? "application/xml"
                : "text/html"
              : assetContentType(file.path);
          response.writeHead(200, {
            "Content-Type": `${type}${typeof file.content === "string" ? "; charset=utf-8" : ""}`,
            "Cache-Control": "no-store",
          });
          response.end(request.method === "HEAD" ? undefined : file.content);
        } catch (error) {
          next(error);
        }
      });
    },
  };
}

function assetContentType(path: string) {
  const extension = path.split(".").pop()?.toLowerCase();
  return (
    (
      {
        png: "image/png",
        jpg: "image/jpeg",
        jpeg: "image/jpeg",
        gif: "image/gif",
        webp: "image/webp",
        avif: "image/avif",
        svg: "image/svg+xml",
        pdf: "application/pdf",
      } as Record<string, string>
    )[extension ?? ""] ?? "application/octet-stream"
  );
}
