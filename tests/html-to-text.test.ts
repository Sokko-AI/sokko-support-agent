import assert from "node:assert/strict";
import { test } from "node:test";

import { decodeEntities, extractTitle, htmlToText, selectContentRoot, truncateText } from "../agent/lib/html-to-text.ts";
import { toSokkoUrl } from "../agent/lib/sokko-site.ts";

// A cut-down copy of the markup fumadocs renders on sokko.ai/docs pages:
// a heading with an anchor and a copy button, a code block made of shiki
// spans, a table, and a list.
const DOCS_PAGE = `<!DOCTYPE html><html><head><title>Deploy your first agent · Sokko Docs</title>
<style>.x{color:red}</style><script>window.__x = 1;</script></head>
<body>
<header><nav><a href="/">Home</a><a href="/pricing">Pricing</a></nav></header>
<aside><ul><li>Sidebar link</li></ul></aside>
<article id="nd-page">
  <h1 class="text-xl">Deploy your first agent</h1>
  <p class="lead">From sign-up to a running agent in about a minute.</p>
  <div class="prose">
    <p>You do not need to write any code.</p>
    <h3 id="sign-up"><a href="#sign-up">Sign up and pick a plan</a><button aria-label="Copy"><svg><path d="M1 1"/></svg></button></h3>
    <p>Create an account &amp; pick a plan. Use <code>sokko login</code> next.</p>
    <figure><div><button>Copy</button></div><pre class="min-w-full"><code><span class="line"><span>sokko</span><span> login</span></span>
<span class="line"><span>sokko</span><span> deploy</span><span> --yes</span></span></code></pre></figure>
    <table><thead><tr><th>Option</th><th>Meaning</th></tr></thead>
    <tbody><tr><td><code>--key &lt;key&gt;</code></td><td>Use this key.</td></tr></tbody></table>
    <ol><li>Open the dashboard.</li><li>Click <strong>Deploy</strong>.</li></ol>
    <ul><li>Alpha<ul><li>Nested</li></ul></li><li>Beta</li></ul>
  </div>
</article>
<footer><p>Footer text</p></footer>
<script type="module">console.log("app")</script>
</body></html>`;

test("htmlToText keeps the article content and drops chrome, scripts, and buttons", () => {
  const text = htmlToText(DOCS_PAGE);
  assert.match(text, /^# Deploy your first agent\n/);
  assert.ok(text.includes("From sign-up to a running agent in about a minute."));
  assert.ok(text.includes("### Sign up and pick a plan"));
  assert.ok(!text.includes("Sidebar link"), "aside must be dropped");
  assert.ok(!text.includes("Home"), "nav inside header must be dropped");
  assert.ok(!text.includes("Footer text"), "footer must be dropped");
  assert.ok(!text.includes("Copy"), "buttons must be dropped");
  assert.ok(!text.includes("window.__x"), "scripts must be dropped");
  assert.ok(!text.includes("color:red"), "styles must be dropped");
  assert.ok(!text.includes("M1 1"), "svg must be dropped");
});

test("htmlToText renders code blocks, inline code, tables, and lists", () => {
  const text = htmlToText(DOCS_PAGE);
  assert.ok(text.includes("```\nsokko login\nsokko deploy --yes\n```"), `code block missing in:\n${text}`);
  assert.ok(text.includes("Use `sokko login` next."));
  assert.ok(text.includes("Option | Meaning\n`--key <key>` | Use this key."), `table rows must be adjacent in:\n${text}`);
  assert.ok(text.includes("1. Open the dashboard.\n2. Click Deploy."));
  assert.ok(text.includes("- Alpha\n  - Nested\n- Beta"), `nested list shape in:\n${text}`);
  assert.ok(text.includes("Create an account & pick a plan."));
  assert.ok(!/\n{3,}/.test(text), "no runs of blank lines");
});

test("htmlToText removes nested dropped elements in full", () => {
  const html = "<body><header>outer <header>inner</header> tail</header><p>Kept</p></body>";
  assert.equal(htmlToText(html), "Kept");
});

test("htmlToText falls back to main and then body", () => {
  assert.equal(htmlToText("<body><nav>x</nav><main><p>Main text</p></main><p>Outside</p></body>"), "Main text");
  assert.equal(htmlToText("<html><body><p>Body text</p></body></html>"), "Body text");
  assert.equal(htmlToText("<p>Loose &lt;b&gt;</p>"), "Loose <b>");
  assert.equal(selectContentRoot("<div>no root</div>"), "<div>no root</div>");
});

test("decodeEntities handles named, decimal, and hex forms", () => {
  assert.equal(decodeEntities("a &amp; b &lt; c &#39;d&#x27; &nbsp;e &rarr; f &bogus;"), "a & b < c 'd'  e → f &bogus;");
});

test("extractTitle reads the document title", () => {
  assert.equal(extractTitle(DOCS_PAGE), "Deploy your first agent · Sokko Docs");
  assert.equal(extractTitle("<html><body>none</body></html>"), null);
});

test("truncateText caps long text and notes the cut", () => {
  const line = "line of text\n";
  const long = line.repeat(200);
  const capped = truncateText(long, 500);
  assert.equal(capped.truncated, true);
  assert.equal(capped.totalChars, long.length);
  assert.ok(capped.text.length < 700);
  assert.match(capped.text, /\[Truncated: the page has \d+ characters of text; this is the first \d+\.\]$/);
  const short = truncateText("short", 500);
  assert.deepEqual(short, { text: "short", truncated: false, totalChars: 5 });
});

test("toSokkoUrl accepts sokko.ai only", () => {
  assert.equal(toSokkoUrl("/docs/quickstart")?.toString(), "https://sokko.ai/docs/quickstart");
  assert.equal(toSokkoUrl("https://sokko.ai/docs/plans#credits")?.toString(), "https://sokko.ai/docs/plans");
  assert.equal(toSokkoUrl("http://www.sokko.ai/pricing")?.toString(), "https://sokko.ai/pricing");
  assert.equal(toSokkoUrl("https://evil.example/sokko.ai"), null);
  assert.equal(toSokkoUrl("https://sokko.ai.evil.example/docs"), null);
  assert.equal(toSokkoUrl("file:///etc/passwd"), null);
  assert.equal(toSokkoUrl("docs/quickstart"), null);
  assert.equal(toSokkoUrl(""), null);
});
