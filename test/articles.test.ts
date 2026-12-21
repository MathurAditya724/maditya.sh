import assert from "node:assert/strict";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { test } from "node:test";
import { generateArticles, type StaticFile } from "../build/articles";

async function fixture(t: { after: (fn: () => Promise<void>) => void }) {
  const directory = await mkdtemp(join(tmpdir(), "maditya-articles-"));
  t.after(() => rm(directory, { recursive: true, force: true }));
  return directory;
}

async function article(
  directory: string,
  slug: string,
  metadata = "",
  body = "A paragraph.",
) {
  const file = join(directory, slug, "index.md");
  await mkdir(dirname(file), { recursive: true });
  await writeFile(
    file,
    `---\ntitle: ${slug}\ndescription: A description\ndate: 2026-12-21\n${metadata}\n---\n\n${body}`,
  );
}

function text(files: StaticFile[], path: string) {
  const file = files.find((file) => file.path === path);
  assert.ok(file, `Missing generated file: ${path}`);
  return String(file.content);
}

test("emits complete HTML, sorted listing, RSS, sitemap, and page metadata", async (t) => {
  const directory = await fixture(t);
  await article(directory, "older");
  await writeFile(
    join(directory, "older/index.md"),
    "---\ntitle: Older\ndescription: Older article\ndate: 2026-01-01\n---\nOlder content",
  );
  await article(directory, "newer", "tags: [hono, cloudflare]");
  const files = await generateArticles(directory, "/assets/style-test.css");
  const listing = text(files, "/articles/index.html");
  const page = text(files, "/articles/newer/index.html");
  assert.ok(
    listing.indexOf('href="/articles/newer"') <
      listing.indexOf('href="/articles/older"'),
  );
  assert.match(page, /^<!DOCTYPE html><html lang="en">/);
  assert.match(page, /<title>newer — Aditya Mathur<\/title>/);
  assert.match(
    page,
    /<link rel="canonical" href="https:\/\/maditya.sh\/articles\/newer"/,
  );
  assert.match(page, /property="og:type" content="article"/);
  assert.match(page, /name="description" content="A description"/);
  assert.match(page, /href="\/assets\/style-test.css"/);
  assert.match(page, /href="\/articles" aria-current="page"/);
  assert.match(page, /hono · cloudflare/);
  assert.doesNotMatch(page, /<script|@vite\/client|src\/style.css/);
  assert.match(
    text(files, "/rss.xml"),
    /<link>https:\/\/maditya.sh\/articles\/newer<\/link>/,
  );
  assert.match(
    text(files, "/sitemap.xml"),
    /<loc>https:\/\/maditya.sh\/articles\/newer<\/loc>/,
  );
});

test("draft content and assets never enter any generated output", async (t) => {
  const directory = await fixture(t);
  await article(directory, "private-draft", "draft: true", "Secret draft body");
  await writeFile(join(directory, "private-draft/secret.png"), "secret image");
  const files = await generateArticles(directory, "/style.css");
  assert.equal(files.length, 3);
  assert.match(text(files, "/articles/index.html"), /No articles yet\./);
  for (const file of files) {
    assert.doesNotMatch(
      file.path + file.content,
      /private-draft|Secret draft body|secret image/,
    );
  }
});

test("renders GFM, prefixed heading anchors, code highlighting, and working footnotes", async (t) => {
  const directory = await fixture(t);
  await article(
    directory,
    "markdown",
    "",
    `## My heading\n\n## My heading\n\n| A | B |\n| - | - |\n| a | b |\n\n- [x] Done\n\nFootnote.[^one]\n\n[^one]: Details\n\n\`\`\`ts\nconst value = "hello";\n\`\`\`\n\n\`\`\`unknown-language\nplain code\n\`\`\``,
  );
  const page = text(
    await generateArticles(directory, "/style.css"),
    "/articles/markdown/index.html",
  );
  assert.match(page, /<h2 id="heading-my-heading">/);
  assert.match(page, /<h2 id="heading-my-heading-1">/);
  assert.match(page, /<table>/);
  assert.match(page, /type="checkbox"/);
  assert.match(page, /hljs-keyword/);
  assert.match(page, /plain code/);
  const footnote = page.match(/href="#([^"]+)"[^>]*data-footnote-ref/);
  assert.ok(footnote);
  assert.ok(page.includes(`id="${footnote[1]}"`));
});

test("copies local assets, resolves relative and reference images, and excludes source files", async (t) => {
  const directory = await fixture(t);
  await article(
    directory,
    "assets",
    "",
    "![Diagram](./images/diagram.png)\n\n![Space][diagram]\n\n[diagram]: ./images/with%20space.png\n\n[PDF](./document.pdf#page=2)",
  );
  await mkdir(join(directory, "assets/images"));
  await writeFile(join(directory, "assets/images/diagram.png"), "image bytes");
  await writeFile(
    join(directory, "assets/images/with space.png"),
    "space image",
  );
  await writeFile(join(directory, "assets/document.pdf"), "pdf bytes");
  await writeFile(join(directory, "assets/notes.md"), "private notes");
  const files = await generateArticles(directory, "/style.css");
  const page = text(files, "/articles/assets/index.html");
  assert.match(page, /src="\/articles\/assets\/images\/diagram.png"/);
  assert.match(page, /src="\/articles\/assets\/images\/with%20space.png"/);
  assert.match(page, /href="\/articles\/assets\/document.pdf#page=2"/);
  assert.equal(
    text(files, "/articles/assets/images/diagram.png"),
    "image bytes",
  );
  assert.equal(
    text(files, "/articles/assets/images/with space.png"),
    "space image",
  );
  assert.ok(files.every((file) => !file.path.endsWith(".md")));
});

test("fails on missing local assets and invalid frontmatter with the source filename", async (t) => {
  const directory = await fixture(t);
  await article(directory, "broken", "", "![Missing](./missing.png)");
  await assert.rejects(
    generateArticles(directory, "/style.css"),
    /broken\/index.md: Unknown relative asset: .\/missing.png/,
  );
  for (const metadata of [
    "date: 2026-02-30",
    'draft: "false"',
    "title: ''",
    "unknown: field",
  ]) {
    await article(directory, "broken");
    const file = join(directory, "broken/index.md");
    let source = await readFile(file, "utf8");
    const key = metadata.split(":")[0];
    source = source.replace(new RegExp(`^${key}:.*\\n`, "m"), "");
    await writeFile(file, source.replace("---\n", `---\n${metadata}\n`));
    await assert.rejects(
      generateArticles(directory, "/style.css"),
      /broken\/index.md:/,
    );
  }
});

test("escapes metadata, drops raw HTML, and removes unsafe URL protocols", async (t) => {
  const directory = await fixture(t);
  await article(
    directory,
    "escaping",
    "",
    "<script>alert(1)</script>\n\n[Unsafe](javascript:alert%281%29)\n\n![Unsafe](data:text/html,bad)",
  );
  const file = join(directory, "escaping/index.md");
  await writeFile(
    file,
    (await readFile(file, "utf8")).replace(
      "title: escaping",
      "title: 'A & <title> \"quote\"'",
    ),
  );
  const files = await generateArticles(directory, "/style.css");
  const page = text(files, "/articles/escaping/index.html");
  assert.match(page, /A &amp; &lt;title&gt;/);
  assert.doesNotMatch(page, /<script|href="javascript:|src="data:/);
  assert.match(
    text(files, "/rss.xml"),
    /A &amp; &lt;title&gt; &quot;quote&quot;/,
  );
});

test("development output includes the live reload client only in development", async (t) => {
  const directory = await fixture(t);
  await article(directory, "preview");
  const files = await generateArticles(directory, "/src/style.css", true);
  assert.match(
    text(files, "/articles/preview/index.html"),
    /src="\/@vite\/client"/,
  );
});

test("rejects missing frontmatter and invalid slugs", async (t) => {
  const directory = await fixture(t);
  await article(directory, "missing-metadata");
  await writeFile(
    join(directory, "missing-metadata/index.md"),
    "# No metadata",
  );
  await assert.rejects(
    generateArticles(directory, "/style.css"),
    /missing-metadata\/index.md: Missing YAML frontmatter/,
  );
  await rm(join(directory, "missing-metadata"), { recursive: true });
  await article(directory, "Bad_Slug");
  await assert.rejects(
    generateArticles(directory, "/style.css"),
    /Invalid article slug: Bad_Slug/,
  );
});

test("a missing content directory generates an empty articles page", async (t) => {
  const directory = join(await fixture(t), "not-created");
  const files = await generateArticles(directory, "/style.css");
  const listing = text(files, "/articles/index.html");
  assert.match(listing, /data-state="empty"/);
  assert.match(listing, /No articles yet\./);
  assert.doesNotMatch(listing, /<article[ >]/);
  assert.doesNotMatch(text(files, "/rss.xml"), /<item>/);
  assert.equal(files.length, 3);
});

test("article list follows empty, published, draft-only, and deleted states", async (t) => {
  const directory = await fixture(t);
  const empty = await generateArticles(directory, "/style.css");
  assert.match(text(empty, "/articles/index.html"), /data-state="empty"/);
  assert.match(text(empty, "/articles/index.html"), /No articles yet\./);

  await article(directory, "first-article");
  const published = await generateArticles(directory, "/style.css");
  const listing = text(published, "/articles/index.html");
  assert.match(listing, /data-state="populated"/);
  assert.match(listing, /href="\/articles\/first-article"/);
  assert.doesNotMatch(listing, /No articles yet\./);
  assert.match(text(published, "/rss.xml"), /<item>/);

  await article(directory, "first-article", "draft: true");
  const draftOnly = await generateArticles(directory, "/style.css");
  assert.match(text(draftOnly, "/articles/index.html"), /data-state="empty"/);
  assert.match(text(draftOnly, "/articles/index.html"), /No articles yet\./);
  assert.ok(draftOnly.every((file) => !file.path.includes("first-article")));
  assert.doesNotMatch(text(draftOnly, "/rss.xml"), /first-article/);
  assert.doesNotMatch(text(draftOnly, "/sitemap.xml"), /first-article/);

  await rm(join(directory, "first-article"), { recursive: true });
  assert.deepEqual(await generateArticles(directory, "/style.css"), empty);
});
