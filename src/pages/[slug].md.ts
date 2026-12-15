import type { APIRoute } from "astro";
import { getCollection, getEntry } from "astro:content";

export async function getStaticPaths() {
  const articles = await getCollection("articles");
  return articles.map((article) => ({
    params: { slug: article.id },
  }));
}

export const GET: APIRoute = async ({ params, site }) => {
  if (!site) throw new Error("astro.config `site` is required for markdown");

  const entry = await getEntry("articles", params.slug!);
  if (!entry?.body) return new Response("Not found", { status: 404 });

  // Agents read the body, not the response headers, so the front matter
  // carries the HTML page's URL for citing, plus the author and dates the
  // body leaves out. JSON strings are valid YAML scalars.
  const { title, description, author, published, updated } = entry.data;
  const frontmatter = [
    "---",
    `title: ${JSON.stringify(title)}`,
    `description: ${JSON.stringify(description)}`,
    `url: ${new URL(entry.id, site).href}`,
    `author: ${JSON.stringify(author)}`,
    `published: ${published}`,
    ...(updated ? [`updated: ${updated}`] : []),
    "---",
  ];

  return new Response(`${frontmatter.join("\n")}\n\n${entry.body}`, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
    },
  });
};
