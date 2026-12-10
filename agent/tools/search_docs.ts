import { defineTool } from "eve/tools";
import { never } from "eve/tools/approval";
import { z } from "zod";

import { SITE_ORIGIN, describeError, fetchText } from "../lib/sokko-site.ts";

// sokko.ai/api/search is fumadocs' Orama endpoint (`createFromSource` from
// fumadocs-core/search/server). It takes `?query=<text>` (+ optional `limit`)
// and answers with a flat array of hits grouped by page: a `page` hit first
// (its `content` is the page title), then `heading` and `text` hits from that
// page. Matched words are wrapped in <mark>.
interface SearchHit {
  id: string;
  type: "page" | "heading" | "text";
  content: string;
  url: string;
  breadcrumbs?: string[];
}

export interface SearchResult {
  url: string;
  title: string;
  snippet: string;
}

const MAX_RESULTS = 8;
const UPSTREAM_LIMIT = 40;
const SNIPPET_CHARS = 220;

function clean(text: string): string {
  return text
    .replace(/<\/?mark>/g, "")
    .replace(/\s+/g, " ")
    .trim();
}

function titleFromPath(path: string, breadcrumbs?: string[]): string {
  const last = path.split("/").filter(Boolean).pop() ?? path;
  const words = last.replace(/[-_]+/g, " ");
  const crumb = breadcrumbs?.length ? `${breadcrumbs[breadcrumbs.length - 1]}: ` : "";
  return `${crumb}${words.charAt(0).toUpperCase()}${words.slice(1)}`;
}

/** Group flat hits into at most `limit` pages with one snippet each. */
export function groupHits(hits: SearchHit[], limit = MAX_RESULTS): SearchResult[] {
  const pages = new Map<string, SearchResult & { headingSnippet?: string }>();
  for (const hit of hits) {
    if (typeof hit?.url !== "string") continue;
    const path = hit.url.split("#")[0] ?? hit.url;
    let page = pages.get(path);
    if (!page) {
      if (pages.size >= limit) continue;
      page = { url: new URL(path, SITE_ORIGIN).toString(), title: titleFromPath(path, hit.breadcrumbs), snippet: "" };
      pages.set(path, page);
    }
    const content = clean(hit.content ?? "");
    if (content.length === 0) continue;
    if (hit.type === "page") page.title = content;
    else if (hit.type === "text" && page.snippet.length === 0) page.snippet = content.slice(0, SNIPPET_CHARS);
    else if (hit.type === "heading" && !page.headingSnippet) page.headingSnippet = content;
  }
  return [...pages.values()].map(({ headingSnippet, ...page }) => ({
    ...page,
    snippet: page.snippet || (headingSnippet ? `Section: ${headingSnippet}` : ""),
  }));
}

export async function searchDocs(query: string, limit = MAX_RESULTS, signal?: AbortSignal) {
  const url = new URL("/api/search", SITE_ORIGIN);
  url.searchParams.set("query", query);
  url.searchParams.set("limit", String(UPSTREAM_LIMIT));

  let hits: SearchHit[];
  try {
    const response = await fetchText(url, { timeoutMs: 10_000, accept: "application/json", signal });
    if (response.status !== 200) {
      return `Docs search failed: sokko.ai answered HTTP ${response.status}. Try once more. If it fails again, use list_docs and read_page, or hand off to support@sokko.ai.`;
    }
    const parsed: unknown = JSON.parse(response.body);
    if (!Array.isArray(parsed)) {
      return "Docs search failed: sokko.ai returned an unexpected response shape. Use list_docs and read_page instead.";
    }
    hits = parsed as SearchHit[];
  } catch (error) {
    return `Docs search failed: ${describeError(error)}. Try once more. If it fails again, use list_docs and read_page, or hand off to support@sokko.ai.`;
  }

  const results = groupHits(hits, limit);
  return {
    query,
    count: results.length,
    results,
    ...(results.length === 0
      ? { note: "No matching docs. Try other words (the product name, the feature, the error text), or call list_docs." }
      : {}),
  };
}

export default defineTool({
  approval: never(),
  description:
    "Search the Sokko docs and site (sokko.ai) for pages that match a query. Returns up to 8 pages with an absolute URL, a title, and a short snippet. Call this before you state any product fact, then call read_page on the best URL.",
  inputSchema: z.object({
    query: z.string().min(1).max(200).describe("Key words from the user's question, for example 'telegram bot token' or 'change plan'."),
    limit: z.number().int().min(1).max(MAX_RESULTS).optional().describe("Maximum pages to return. Default 8."),
  }),
  async execute(input, ctx) {
    return searchDocs(input.query, input.limit ?? MAX_RESULTS, ctx.abortSignal);
  },
});
