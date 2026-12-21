import type { PropsWithChildren } from "hono/jsx";
import { PROFILE } from "./content";
import { cn } from "./utils";

export const SITE_URL = "https://maditya.sh";
const SITE_TITLE = "Aditya Mathur - Software Engineer";

type LayoutProps = PropsWithChildren<{
  path: string;
  title?: string;
  description?: string;
  publishedTime?: string;
  head?: PropsWithChildren["children"];
}>;

export function Layout({
  children,
  path,
  title = SITE_TITLE,
  description = PROFILE,
  publishedTime,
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
      <body class="bg-black text-white font-sans leading-relaxed p-8 sm:p-6 max-w-3xl mx-auto">
        <header class="flex flex-wrap justify-between items-center mb-10 gap-4">
          <a href="/" class="shrink-0">
            <Name class="text-lg font-semibold text-white transition-colors hover:text-gray-300">
              Aditya Mathur
            </Name>
          </a>
          <nav class="flex gap-6 sm:gap-5" aria-label="Main navigation">
            <NavLink href="/articles" path={path}>
              Articles
            </NavLink>
            <NavLink href="/talks" path={path}>
              Talks
            </NavLink>
          </nav>
        </header>
        <main class="mb-12">{children}</main>
        <footer class="flex flex-col gap-2">
          <a
            href="https://x.com/mathuraditya7"
            target="_blank"
            rel="noopener noreferrer"
            class="text-gray-500 no-underline text-sm transition-colors hover:text-white"
          >
            Twitter
          </a>
          <a
            href="https://github.com/mathuraditya724"
            target="_blank"
            rel="noopener noreferrer"
            class="text-gray-500 no-underline text-sm transition-colors hover:text-white"
          >
            Github
          </a>
        </footer>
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
        "no-underline text-sm transition-colors hover:text-white",
        isActive ? "text-white" : "text-gray-500",
      )}
    >
      {children}
    </a>
  );
}
