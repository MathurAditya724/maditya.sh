import { readdir, readFile } from "node:fs/promises";
import { extname, join } from "node:path";
import { raw } from "hono/html";
import type { Root } from "mdast";
import rehypeHighlight from "rehype-highlight";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import rehypeSlug from "rehype-slug";
import rehypeStringify from "rehype-stringify";
import remarkFrontmatter from "remark-frontmatter";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { visit } from "unist-util-visit";
import { parse as parseYaml } from "yaml";
import { z } from "zod";
import { Layout, SITE_URL } from "../src/layout";
import { rehypeArticle } from "./rehype-article";

const metadataSchema = z.strictObject({
  title: z.string().trim().min(1),
  description: z.string().trim().min(1),
  date: z.iso.date(),
  tags: z.array(z.string().trim().min(1)).default([]),
  draft: z.boolean().default(false),
});

const assetExtensions = new Set([
  ".png",
  ".jpg",
  ".jpeg",
  ".gif",
  ".webp",
  ".avif",
  ".svg",
  ".pdf",
]);

type Article = z.infer<typeof metadataSchema> & { slug: string; html: string };
export type StaticFile = { path: string; content: string | Buffer };

async function readAssets(
  directory: string,
  prefix: string,
): Promise<StaticFile[]> {
  const assets: StaticFile[] = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = join(directory, entry.name);
    const path = `${prefix}/${entry.name}`;
    if (entry.isDirectory()) {
      assets.push(...(await readAssets(file, path)));
    } else if (
      entry.isFile() &&
      assetExtensions.has(extname(entry.name).toLowerCase())
    ) {
      assets.push({ path, content: await readFile(file) });
    }
  }
  return assets;
}

async function readArticles(directory: string) {
  const articles: Article[] = [];
  const assets: StaticFile[] = [];
  const entries = await readdir(directory, { withFileTypes: true }).catch(
    (error: NodeJS.ErrnoException) => {
      if (error.code === "ENOENT") return [];
      throw error;
    },
  );
  for (const entry of entries) {
    if (!entry.isDirectory() || entry.name.startsWith(".")) continue;
    const slug = entry.name;
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) {
      throw new Error(
        `Invalid article slug: ${slug}. Use lowercase words separated by hyphens.`,
      );
    }
    const file = join(directory, slug, "index.md");
    try {
      const source = await readFile(file, "utf8");
      const parser = unified()
        .use(remarkParse)
        .use(remarkFrontmatter)
        .use(remarkGfm);
      const tree = parser.parse(source);
      const frontmatter = tree.children[0];
      if (frontmatter?.type !== "yaml")
        throw new Error("Missing YAML frontmatter.");
      const metadata = metadataSchema.parse(parseYaml(frontmatter.value));
      if (metadata.draft) continue;
      const articleAssets = await readAssets(
        join(directory, slug),
        `/articles/${slug}`,
      );
      const assetPaths = new Set(articleAssets.map((asset) => asset.path));
      const processor = parser()
        .use(() => (tree: Root) => {
          visit(tree, (node) => {
            if (
              node.type !== "image" &&
              node.type !== "link" &&
              node.type !== "definition"
            )
              return;
            if (/^(?:[/#]|[a-z][a-z0-9+.-]*:)/i.test(node.url)) return;
            const url = new URL(node.url, `${SITE_URL}/articles/${slug}/`);
            if (!assetPaths.has(decodeURIComponent(url.pathname))) {
              throw new Error(
                `Unknown relative asset: ${node.url}. Use root-relative URLs for links to other articles.`,
              );
            }
            node.url = `${url.pathname}${url.search}${url.hash}`;
          });
        })
        // Ignore raw HTML and sanitize URLs before adding compiler-generated IDs.
        .use(remarkRehype)
        // Footnote IDs already have remark's user-content prefix. Preserve the
        // matching fragment links; heading IDs below have a separate prefix.
        .use(rehypeSanitize, { ...defaultSchema, clobberPrefix: "" })
        .use(rehypeSlug, { prefix: "heading-" })
        .use(rehypeHighlight, { detect: false, ignoreMissing: true })
        .use(rehypeArticle)
        .use(rehypeStringify);
      const html = processor.stringify(await processor.run(tree));
      articles.push({ ...metadata, slug, html });
      assets.push(...articleAssets);
    } catch (error) {
      throw new Error(
        `${file}: ${error instanceof Error ? error.message : String(error)}`,
        { cause: error },
      );
    }
  }
  articles.sort(
    (a, b) => b.date.localeCompare(a.date) || a.slug.localeCompare(b.slug),
  );
  return { articles, assets };
}

function ArticleDate({ date }: { date: string }) {
  const label = new Intl.DateTimeFormat("en", {
    dateStyle: "long",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
  return (
    <time datetime={date} class="text-sm text-muted">
      {label}
    </time>
  );
}

function xml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&apos;",
      })[character] as string,
  );
}

export async function generateArticles(
  directory: string,
  pageAssets: { stylesheet: string; script: string },
  dev = false,
): Promise<StaticFile[]> {
  const { articles, assets } = await readArticles(directory);
  const listState = articles.length === 0 ? "empty" : "populated";
  const head = (
    <>
      <link rel="stylesheet" href={pageAssets.stylesheet} />
      <script type="module" src={pageAssets.script} />
      {dev && <script type="module" src="/@vite/client" />}
    </>
  );
  const files: StaticFile[] = [
    {
      path: "/articles/index.html",
      content: `<!DOCTYPE html>${await (
        <Layout
          path="/articles"
          title="Articles — Aditya Mathur"
          description="Articles about software, experiments, and things I learn along the way."
          head={head}
        >
          <div class="flex items-baseline justify-between mb-8">
            <h1 class="text-2xl font-semibold">Articles</h1>
            <a
              href="/rss.xml"
              class="text-sm text-muted underline hover:text-primary"
            >
              RSS
            </a>
          </div>
          <section aria-label="Published articles" data-state={listState}>
            {listState === "empty" ? (
              <p class="text-secondary">No articles yet.</p>
            ) : (
              <div class="flex flex-col gap-8">
                {articles.map((article) => (
                  <article class="border-b border-line pb-6">
                    <h2 class="text-lg font-medium mb-2">
                      <a
                        href={`/articles/${article.slug}`}
                        class="hover:underline"
                      >
                        {article.title}
                      </a>
                    </h2>
                    <ArticleDate date={article.date} />
                    <p class="text-secondary text-sm leading-relaxed mt-2">
                      {article.description}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>
        </Layout>
      ).toString()}`,
    },
  ];
  for (const article of articles) {
    files.push({
      path: `/articles/${article.slug}/index.html`,
      content: `<!DOCTYPE html>${await (
        <Layout
          path={`/articles/${article.slug}`}
          title={`${article.title} — Aditya Mathur`}
          description={article.description}
          publishedTime={`${article.date}T00:00:00Z`}
          imageDialog
          head={head}
        >
          <article>
            <header class="mb-8">
              <h1 class="text-3xl font-semibold leading-tight mb-3">
                {article.title}
              </h1>
              <ArticleDate date={article.date} />
              {article.tags.length > 0 && (
                <p class="text-sm text-muted mt-2">
                  {article.tags.join(" · ")}
                </p>
              )}
            </header>
            <div class="article-body">{raw(article.html)}</div>
          </article>
          <a
            href="/articles"
            class="inline-block mt-10 text-sm text-secondary underline hover:text-primary"
          >
            ← All articles
          </a>
        </Layout>
      ).toString()}`,
    });
  }
  files.push(
    ...assets,
    {
      path: "/rss.xml",
      content: `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>Aditya Mathur's articles</title><link>${SITE_URL}/articles</link><description>Articles by Aditya Mathur</description><language>en</language>
<atom:link href="${SITE_URL}/rss.xml" rel="self" type="application/rss+xml" />
${articles
  .map((article) => {
    const url = `${SITE_URL}/articles/${article.slug}`;
    return `<item><title>${xml(article.title)}</title><link>${url}</link><guid isPermaLink="true">${url}</guid><description>${xml(article.description)}</description><pubDate>${new Date(`${article.date}T00:00:00Z`).toUTCString()}</pubDate></item>`;
  })
  .join("\n")}
</channel></rss>`,
    },
    {
      path: "/sitemap.xml",
      content: `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${["/", "/talks", "/articles", ...articles.map((article) => `/articles/${article.slug}`)].map((path) => `<url><loc>${SITE_URL}${path}</loc></url>`).join("")}</urlset>`,
    },
  );
  return files;
}
