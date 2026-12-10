import { defineTool } from "eve/tools";
import { never } from "eve/tools/approval";
import { z } from "zod";

import { DOCS_INDEX } from "../lib/docs-index.ts";
import { SITE_ORIGIN, describeError, fetchText } from "../lib/sokko-site.ts";

// https://sokko.ai/llms.txt lists the marketing pages, the blog posts and the
// docs pages. The docs come from that live list, so a new docs page needs no
// change here. The built-in index is the fallback when the request fails.
const LLMS_TXT_TTL_MS = 10 * 60 * 1_000;
const LINK_LINE = /^- \[([^\]]+)\]\((https?:\/\/[^)\s]+)\)(?::\s*(.*))?$/;

interface SiteLink {
  title: string;
  url: string;
  description?: string;
}

interface SiteIndex {
  pages: SiteLink[];
  blog: SiteLink[];
  docs: SiteLink[];
}

let cache: { fetchedAt: number; index: SiteIndex } | null = null;

export function parseLlmsTxt(body: string): SiteIndex {
  const index: SiteIndex = { pages: [], blog: [], docs: [] };
  let section: keyof SiteIndex | null = null;
  for (const rawLine of body.split("\n")) {
    const line = rawLine.trim();
    if (line.startsWith("## ")) {
      const name = line.slice(3).trim().toLowerCase();
      section = name === "pages" || name === "blog" || name === "docs" ? name : null;
      continue;
    }
    if (!section) continue;
    const match = LINK_LINE.exec(line);
    if (!match) continue;
    const [, title, url, description] = match;
    if (!title || !url) continue;
    index[section].push(section === "blog" ? { title, url } : { title, url, ...(description ? { description } : {}) });
  }
  return index;
}

async function getSiteIndex(signal?: AbortSignal): Promise<SiteIndex | string> {
  const now = Date.now();
  if (cache && now - cache.fetchedAt < LLMS_TXT_TTL_MS) return cache.index;
  try {
    const response = await fetchText(new URL("/llms.txt", SITE_ORIGIN), { timeoutMs: 10_000, accept: "text/plain", signal });
    if (response.status !== 200) {
      return `Could not fetch https://sokko.ai/llms.txt: HTTP ${response.status}.`;
    }
    const index = parseLlmsTxt(response.body);
    cache = { fetchedAt: now, index };
    return index;
  } catch (error) {
    return `Could not fetch https://sokko.ai/llms.txt: ${describeError(error)}.`;
  }
}

const sectionSchema = z.enum(["docs", "pages", "blog", "all"]);

const BUILT_IN_DOCS: SiteLink[] = DOCS_INDEX.map((entry) => ({
  url: `${SITE_ORIGIN}${entry.path}`,
  title: entry.title,
  description: entry.description,
}));

/** The live docs list, or the built-in copy when llms.txt lists no docs. */
export function docsOrBuiltIn(live: SiteLink[]): SiteLink[] {
  return live.length > 0 ? live : BUILT_IN_DOCS;
}

export async function listDocs(section: z.infer<typeof sectionSchema> = "docs", signal?: AbortSignal) {
  const site = await getSiteIndex(signal);
  if (typeof site === "string") {
    // The docs list still answers from the built-in copy.
    if (section === "docs") return { docs: BUILT_IN_DOCS };
    return {
      ...(section === "all" ? { docs: BUILT_IN_DOCS } : {}),
      error: `${site} The docs index is still available; use section "docs".`,
    };
  }
  const docs = docsOrBuiltIn(site.docs);
  if (section === "docs") return { docs };
  return {
    ...(section === "all" ? { docs } : {}),
    ...(section === "pages" || section === "all" ? { pages: site.pages } : {}),
    ...(section === "blog" || section === "all" ? { blog: site.blog } : {}),
  };
}

export default defineTool({
  approval: never(),
  description:
    "List the Sokko documentation pages (url, title, description), and optionally the marketing pages and blog posts from https://sokko.ai/llms.txt. Use it when search_docs finds nothing or when you need the map of the docs. Costs one request; the site index is cached for 10 minutes.",
  inputSchema: z.object({
    section: sectionSchema
      .optional()
      .describe('"docs" (default) for the documentation index, "pages" for the site pages, "blog" for blog posts, "all" for everything.'),
  }),
  async execute(input, ctx) {
    return listDocs(input.section ?? "docs", ctx.abortSignal);
  },
});
