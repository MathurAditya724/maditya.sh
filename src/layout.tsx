import { raw } from "hono/html";
import type { PropsWithChildren } from "hono/jsx";
import { PROFILE } from "./content";
import { themeInitScript } from "./theme";
import { cn } from "./utils";

export const SITE_URL = "https://maditya.sh";
const SITE_TITLE = "Aditya Mathur - Software Engineer";

type LayoutProps = PropsWithChildren<{
  path: string;
  title?: string;
  description?: string;
  publishedTime?: string;
  imageDialog?: boolean;
  head?: PropsWithChildren["children"];
}>;

export function Layout({
  children,
  path,
  title = SITE_TITLE,
  description = PROFILE,
  publishedTime,
  imageDialog = false,
  head,
}: LayoutProps) {
  const url = `${SITE_URL}${path}`;
  const Name = path === "/" ? "h1" : "span";
  return (
    <html lang="en">
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
        <title>{title}</title>
        <meta name="title" content={title} />
        <meta name="description" content={description} />
        <meta
          name="keywords"
          content="Aditya Mathur, Software Engineer, Developer, AI, Hono, MCP, Web Development"
        />
        <meta name="author" content="Aditya Mathur" />
        <meta name="theme-color" content="#000000" />
        <meta name="color-scheme" content="light dark" />
        <script>{raw(themeInitScript)}</script>
        <meta
          property="og:type"
          content={publishedTime ? "article" : "website"}
        />
        <meta property="og:url" content={url} />
        <meta property="og:title" content={title} />
        <meta property="og:description" content={description} />
        <meta property="og:site_name" content="Aditya Mathur" />
        {publishedTime && (
          <meta property="article:published_time" content={publishedTime} />
        )}
        <meta name="twitter:card" content="summary" />
        <meta name="twitter:url" content={url} />
        <meta name="twitter:title" content={title} />
        <meta name="twitter:description" content={description} />
        <meta name="twitter:creator" content="@mathuraditya7" />
        <link rel="canonical" href={url} />
        <link
          rel="alternate"
          type="application/rss+xml"
          title="Aditya Mathur's articles"
          href="/rss.xml"
        />
        {head}
      </head>
      <body class="bg-page text-primary font-sans leading-relaxed p-8 sm:p-6 max-w-3xl mx-auto">
        <header class="flex flex-wrap justify-between items-center mb-10 gap-3">
          <a href="/" class="shrink-0">
            <Name class="text-lg font-semibold text-primary transition-colors hover:text-secondary">
              Aditya Mathur
            </Name>
          </a>
          <nav
            class="flex items-center gap-2 sm:gap-5"
            aria-label="Main navigation"
          >
            <NavLink href="/articles" path={path}>
              Articles
            </NavLink>
            <NavLink href="/talks" path={path}>
              Talks
            </NavLink>
            <button
              id="theme-toggle"
              class="theme-toggle"
              type="button"
              role="switch"
              aria-label="Dark mode"
              aria-checked="false"
              hidden
            >
              <span class="theme-toggle-track" aria-hidden="true">
                <span class="theme-toggle-thumb" />
                <svg
                  class="theme-toggle-sun"
                  aria-hidden="true"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.6"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <circle cx="12" cy="12" r="3.5" />
                  <path d="M12 2v2m0 16v2M2 12h2m16 0h2M4.93 4.93l1.42 1.42m11.3 11.3 1.42 1.42m0-14.14-1.42 1.42m-11.3 11.3-1.42 1.42" />
                </svg>
                <svg
                  class="theme-toggle-moon"
                  aria-hidden="true"
                  width="16"
                  height="16"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  stroke-width="1.6"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                >
                  <path d="M20.5 13.5A8.5 8.5 0 1 1 10.5 3.5a6.5 6.5 0 0 0 10 10Z" />
                </svg>
              </span>
            </button>
          </nav>
        </header>
        <main class="mb-12">{children}</main>
        <footer class="flex flex-col gap-2">
          <a
            href="https://x.com/mathuraditya7"
            target="_blank"
            rel="noopener noreferrer"
            class="text-muted no-underline text-sm transition-colors hover:text-primary"
          >
            Twitter
          </a>
          <a
            href="https://github.com/mathuraditya724"
            target="_blank"
            rel="noopener noreferrer"
            class="text-muted no-underline text-sm transition-colors hover:text-primary"
          >
            Github
          </a>
        </footer>
        {imageDialog && (
          <dialog
            id="image-dialog"
            class="image-dialog"
            aria-labelledby="image-dialog-title"
          >
            <div class="image-dialog-toolbar">
              <h2 id="image-dialog-title">Image preview</h2>
              <form method="dialog">
                <button
                  class="image-dialog-close"
                  type="submit"
                  autofocus
                  aria-label="Close image preview"
                >
                  Close <span aria-hidden="true">×</span>
                </button>
              </form>
            </div>
            <figure>
              <img id="image-dialog-image" alt="" />
              <figcaption id="image-dialog-caption" />
            </figure>
            <a
              id="image-dialog-original"
              href={path}
              target="_blank"
              rel="noopener noreferrer"
            >
              Open original ↗
            </a>
          </dialog>
        )}
      </body>
    </html>
  );
}

function NavLink({
  href,
  path,
  children,
}: PropsWithChildren<{ href: string; path: string }>) {
  const isActive = path === href || path.startsWith(`${href}/`);
  return (
    <a
      href={href}
      aria-current={isActive ? "page" : undefined}
      class={cn(
        "no-underline text-sm transition-colors hover:text-primary",
        isActive ? "text-primary" : "text-muted",
      )}
    >
      {children}
    </a>
  );
}
