// Live check of the three tools against sokko.ai. Needs network access.
//
//   npm run check:live
//   npm run check:live -- "change plan" /docs/plans
//
// It calls the same functions the tools call, so a change in the search
// endpoint or the docs HTML shows up here before it shows up in support chats.

import { listDocs } from "../agent/tools/list_docs.ts";
import { readPage } from "../agent/tools/read_page.ts";
import { searchDocs } from "../agent/tools/search_docs.ts";

const query = process.argv[2] ?? "telegram";
const page = process.argv[3] ?? "https://sokko.ai/docs/quickstart";

console.log(`== search_docs("${query}")`);
const search = await searchDocs(query);
console.log(JSON.stringify(search, null, 2));

console.log(`\n== read_page("${page}")`);
const read = await readPage(page);
if (typeof read === "string") {
  console.log(read);
} else {
  console.log(JSON.stringify({ url: read.url, title: read.title, truncated: read.truncated, totalChars: read.totalChars }, null, 2));
  console.log("--- text (first 1500 chars) ---");
  console.log(read.text.slice(0, 1500));
}

console.log(`\n== list_docs("all")`);
const docs = await listDocs("all");
const summary = {
  docs: docs.docs?.length ?? 0,
  pages: "pages" in docs ? (docs.pages?.length ?? 0) : 0,
  blog: "blog" in docs ? (docs.blog?.length ?? 0) : 0,
  error: "error" in docs ? docs.error : undefined,
  firstDoc: docs.docs?.[0],
  firstPage: "pages" in docs ? docs.pages?.[0] : undefined,
};
console.log(JSON.stringify(summary, null, 2));

const failed =
  typeof search === "string" || search.count === 0 || typeof read === "string" || read.text.length === 0 || "error" in docs;
process.exit(failed ? 1 : 0);
