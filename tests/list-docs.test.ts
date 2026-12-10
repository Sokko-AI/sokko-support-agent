import assert from "node:assert/strict";
import { test } from "node:test";

import { DOCS_INDEX } from "../agent/lib/docs-index.ts";
import { docsOrBuiltIn, parseLlmsTxt } from "../agent/tools/list_docs.ts";

const LLMS_TXT = `# Sokko

## Pages

- [Pricing](https://sokko.ai/pricing): Plans and add-ons.

## Blog

- [Welcome to Sokko](https://sokko.ai/blog/welcome-to-sokko): A first post.

## Docs

- [API keys](https://sokko.ai/docs/account/api-keys): Create keys for the CLI.
- [Agent webhooks](https://sokko.ai/docs/guides/agent-webhooks): Let another system send events.

## Optional

- [llms-full.txt](https://sokko.ai/llms-full.txt): the whole corpus.
`;

test("parseLlmsTxt reads the pages, blog and docs sections", () => {
  const index = parseLlmsTxt(LLMS_TXT);
  assert.deepEqual(index.pages, [{ title: "Pricing", url: "https://sokko.ai/pricing", description: "Plans and add-ons." }]);
  assert.deepEqual(index.blog, [{ title: "Welcome to Sokko", url: "https://sokko.ai/blog/welcome-to-sokko" }]);
  assert.deepEqual(
    index.docs.map((entry) => entry.url),
    ["https://sokko.ai/docs/account/api-keys", "https://sokko.ai/docs/guides/agent-webhooks"],
  );
  assert.equal(index.docs[0]?.description, "Create keys for the CLI.");
});

test("docsOrBuiltIn keeps the live list when it has entries", () => {
  const live = parseLlmsTxt(LLMS_TXT).docs;
  assert.deepEqual(docsOrBuiltIn(live), live);
});

test("docsOrBuiltIn uses the built-in index when the live list is empty", () => {
  const docs = docsOrBuiltIn([]);
  assert.equal(docs.length, DOCS_INDEX.length);
  assert.ok(docs.every((entry) => entry.url.startsWith("https://sokko.ai/docs")));
});
