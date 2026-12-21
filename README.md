# maditya.sh

Personal website built with Hono, Vite, and Cloudflare Workers.

```sh
pnpm install
pnpm dev
```

## Writing articles

Create `content/articles/<slug>/index.md`. Slugs use lowercase words separated
by hyphens and become `/articles/<slug>`. Copy the draft in
`content/articles/example/index.md` to get started.

```markdown
---
title: Building with Hono
description: What I learned building a small website.
date: 2026-12-21
tags: [hono, cloudflare]
draft: true
---

The introduction goes here.

## First section
```

`title`, `description`, and `date` are required. Dates must be real calendar
dates in `YYYY-MM-DD` format. `tags` defaults to `[]`; `draft` defaults to
`false`. Drafts and their assets are excluded from the site, feed, and sitemap,
including during development. Set `draft: false` when ready to publish.
Dates control ordering, not scheduled publishing. Invalid metadata fails the
build with the source filename.

The page supplies the title heading; start body headings at `##`. Markdown
supports tables, task lists, footnotes, heading IDs (`#heading-section-name`),
and syntax-highlighted fenced code. Unknown code languages render as plain
code. Raw HTML and JSX are not supported.

Keep images and PDFs alongside the Markdown, including in subdirectories:

```text
content/articles/building-with-hono/
  index.md
  images/architecture.png
```

Reference them with `![Architecture](./images/architecture.png)`. Local asset
references are checked during the build. Supported assets are PNG, JPEG, GIF,
WebP, AVIF, SVG, and PDF. Use root-relative links such as
`[Another article](/articles/another-article)` for other pages.

`pnpm dev` previews `/articles` and published articles, reloading when content
changes. `/rss.xml` and `/sitemap.xml` are also available.

## Building and deploying

```sh
pnpm test
pnpm build
pnpm preview
pnpm deploy
```

The Vite build compiles articles with unified, remark, and rehype, reuses the
site layout, and writes complete HTML pages plus article assets, RSS, and the
sitemap into `dist/client`. Generated files are not committed. The Markdown
compiler and source content are not included in the production Worker.

Cloudflare serves matching static assets before invoking Hono; `/`, `/talks`,
and `/mcp` remain Worker routes. Article URLs omit trailing slashes. Static
asset caching follows the deployed Worker version, so content updates do not
depend on Hono's one-hour response cache. Browsers revalidate HTML, feeds, and
article assets; fingerprinted Vite assets get a one-year immutable cache.

`pnpm deploy` builds first and deploys the generated Wrangler configuration.
No database, content service, or runtime Markdown renderer is needed.
