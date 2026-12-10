import { defineTool } from "eve/tools";
import { never } from "eve/tools/approval";
import { z } from "zod";

import { extractTitle, htmlToText, truncateText } from "../lib/html-to-text.ts";
import { describeError, fetchText, toSokkoUrl } from "../lib/sokko-site.ts";

const MAX_CHARS = 12_000;

export interface PageResult {
  url: string;
  title: string | null;
  text: string;
  truncated: boolean;
  totalChars: number;
}

export async function readPage(input: string, signal?: AbortSignal): Promise<PageResult | string> {
  const url = toSokkoUrl(input);
  if (!url) {
    return `Refused: read_page only reads pages on https://sokko.ai. Pass a sokko.ai URL or a path such as /docs/quickstart. Got: ${input.trim().slice(0, 200)}`;
  }

  let response;
  try {
    response = await fetchText(url, { timeoutMs: 15_000, signal });
  } catch (error) {
    return `Could not fetch ${url}: ${describeError(error)}. Try once more. If it fails again, tell the user and hand off to support@sokko.ai.`;
  }

  if (response.status === 404) {
    return `Not found: ${url} answered HTTP 404. Call search_docs or list_docs to find the right page.`;
  }
  if (response.status < 200 || response.status >= 300) {
    return `Could not read ${url}: sokko.ai answered HTTP ${response.status}. Try once more, or hand off to support@sokko.ai.`;
  }

  const contentType = response.contentType.toLowerCase();
  const isHtml = contentType.includes("text/html") || /^\s*<(!doctype|html)/i.test(response.body);
  const text = isHtml ? htmlToText(response.body) : response.body.trim();
  const title = isHtml ? extractTitle(response.body) : null;
  const capped = truncateText(text, MAX_CHARS);

  return {
    url: response.url,
    title,
    text: capped.text,
    truncated: capped.truncated,
    totalChars: capped.totalChars,
  };
}

export default defineTool({
  approval: never(),
  description:
    "Read one page on sokko.ai as plain text (headings, paragraphs, lists, tables, and code kept). Use it on a URL from search_docs or list_docs before you answer. Prefer /docs/*, /pricing, /blog/*, and /llms.txt. Other hosts are refused. Output is capped at about 12,000 characters.",
  inputSchema: z.object({
    url: z
      .string()
      .min(1)
      .max(500)
      .describe("An absolute https://sokko.ai URL, or a path such as /docs/guides/model-access."),
  }),
  async execute(input, ctx) {
    return readPage(input.url, ctx.abortSignal);
  },
});
