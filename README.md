# Sokko support agent

Sokko's own customer-support assistant, built as an [eve](https://eve.dev)
agent and hosted on [Sokko](https://sokko.ai) like any customer agent.

It answers questions about Sokko: deploying agents (OpenClaw, Hermes, Cursor,
custom Eve/Flue agents), Telegram and Slack channels, models and credits,
devboxes, plans and billing, the `sokko` CLI, teams, and API keys. It grounds
app availability in the live Sokko MCP catalogue and other product claims
in pages it fetches from sokko.ai during the conversation. It hands off to support@sokko.ai when it is unsure or when
a human must act.

It is also a complete example of a support agent that answers from a public
docs site. See [Use it as a template](#use-it-as-a-template).

It runs on Eve 0.67.2 with `@sokko/eve` 0.8. The chat of an agent in the Sokko
dashboard needs Eve 0.67.2 (session protocol version 5).

What is in the repo:

- `agent/agent.ts` — the agent definition. It uses the model Sokko injects.
- `agent/instructions.md` — the support persona, the answer procedure, the hand-off rule, and the boundaries.
- `agent/skills/sokko-support.md` — the triage → search → read → answer → escalate procedure, with a FAQ map from common questions to doc paths.
- `agent/tools/search_docs.ts` — searches `https://sokko.ai/api/search` (the docs' Orama index). Returns up to 8 pages with URL, title, and snippet.
- `agent/tools/read_page.ts` — reads one sokko.ai page as plain text. Refuses every other host. Caps output at about 12,000 characters.
- `agent/tools/list_docs.ts` — returns the docs pages, and optionally the site pages and blog posts, from `https://sokko.ai/llms.txt` (cached 10 minutes).
- `agent/lib/html-to-text.ts` — a dependency-free HTML to text converter used by `read_page`.
- `agent/lib/docs-index.ts` — a copy of the docs tree (path, title, description). `list_docs` uses it only when `llms.txt` does not answer.
- `agent/channels/eve.ts` — the eve channel, with Sokko's attach auth first in the auth list.
- `agent/channels/sokko-slack.ts`, `agent/channels/sokko-telegram.ts` — the Slack and Telegram channels, for Sokko's own workspace and bot.
- `agent/sandbox.ts` — the `just-bash` sandbox. No Docker, no microsandbox.
- `Dockerfile` — the image Sokko builds and runs.
- `tests/` — unit tests for the HTML converter, the URL guard, and the `llms.txt` parser (`node --test`).
- `scripts/live-check.ts` — calls the three tools against the live site (`npm run check:live`).

## How it is deployed

Sokko builds the image from this repo and runs it as an `eve` custom code
agent. The dashboard's Support tab talks to it through a server-side proxy,
and the agent's own Chat tab talks to it directly from the Sokko server.
Both authenticate with HTTP Basic `sokko:<SOKKO_EVE_ATTACH_TOKEN>`, which
the `sokkoAttachAuth()` entry in `agent/channels/eve.ts` accepts. That entry
must stay first in the auth list. Never add `none()`.

To deploy a new version:

1. Push the commit to `main` on GitHub.
2. Make sure the Sokko GitHub App has access to this repository.
3. Run `npx @sokko/cli deploy` from inside the repo, or click Redeploy in the dashboard.

Sokko builds the image at the pushed commit and rolls the agent. Check
progress with `npx @sokko/cli status`.

## Run locally

You need Node.js 24 and a model key.

```sh
npm ci
OPENAI_API_KEY=sk-... EVE_MODEL=gpt-5 npm run dev
```

Or with Anthropic:

```sh
ANTHROPIC_API_KEY=sk-ant-... SOKKO_MODEL_PROVIDER=anthropic EVE_MODEL=claude-sonnet-4-5 npm run dev
```

`npm run dev` starts the local runtime and the interactive terminal UI. The
tools call the live sokko.ai, so local runs need network access.

Other commands:

```sh
npm run typecheck   # tsc, no model key needed
npm run build       # eve build, no model key needed
npm test            # node --test tests/*.test.ts
npm start -- --host 0.0.0.0   # serve the production build on PORT (default 3000)
```

## Environment

Sokko sets these in the pod. Set them by hand for a local run.

| Variable | Read by | Purpose |
| --- | --- | --- |
| `SOKKO_MODEL_PROVIDER`, `SOKKO_MODEL_CREDENTIAL_MODE` | `sokkoAgentModel()` | Which provider and credential mode Sokko picked in the Model tab. |
| `OPENAI_API_KEY`, `OPENROUTER_API_KEY`, `ANTHROPIC_API_KEY`, `EVE_API_KEY` | `sokkoAgentModel()` | The model credential. One of them is set. |
| `OPENAI_BASE_URL`, `OPENROUTER_BASE_URL`, `EVE_BASE_URL` | `sokkoAgentModel()` | Optional base URL for OpenAI-compatible providers. |
| `SOKKO_OPENAI_AUTH_MODE`, `SOKKO_OPENAI_OAUTH_ACCESS`, `SOKKO_OPENAI_OAUTH_ACCOUNT_ID` | `sokkoAgentModel()` | ChatGPT subscription mode. |
| `EVE_MODEL` | `sokkoAgentModel()` | The model id. Required. |
| `EVE_MODEL_CONTEXT_WINDOW` | `sokkoAgentModel()` | Context window in tokens for models the AI Gateway catalog does not list. Default `128000`. |
| `SOKKO_EVE_ATTACH_TOKEN` | `sokkoAttachAuth()` | The Basic-auth password the Support proxy, the Chat tab, and the attach terminal use. With no value the entry is inert. |
| `SLACK_BOT_TOKEN`, `SLACK_SIGNING_SECRET` | `sokko-slack.ts` | Optional. Set by the Channels tab. |
| `TELEGRAM_BOT_TOKEN`, `TELEGRAM_WEBHOOK_SECRET_TOKEN` | `sokko-telegram.ts` | Optional. Set by the Channels tab. |
| `PORT` | eve | The port eve listens on. Sokko expects `3000`. |

The agent reads no other secrets. It never sends the user's messages anywhere
except to the model provider and, as search terms and page requests, to
sokko.ai.

## Build safety

`eve build` evaluates `agent/agent.ts` with no credentials. The model resolves
inside a `defineDynamic` resolver on `step.started`, so nothing reads the
environment at build time. The resolver also returns
`modelContextWindowTokens`, because Sokko's OpenRouter model ids are not in
the AI Gateway catalog and eve needs a context window for them.

## Use it as a template

To build the same agent for your own product:

1. Copy this repository.
2. In `agent/lib/sokko-site.ts`, set `SITE_ORIGIN` and `ALLOWED_HOSTS` to your site. `read_page` refuses every other host.
3. In `agent/tools/search_docs.ts`, call your own search endpoint. This one reads a fumadocs Orama endpoint (`/api/search?query=`).
4. In `agent/tools/list_docs.ts`, read your own page list. This one reads the `## Docs`, `## Pages` and `## Blog` sections of an `llms.txt` file.
5. Replace `agent/lib/docs-index.ts` with a copy of your docs tree. It is the fallback list.
6. Rewrite `agent/instructions.md` and `agent/skills/sokko-support.md` for your product: what the agent helps with, when it hands off, and the map from common questions to pages.
7. Run `npm run typecheck`, `npm test`, `npm run build` and `npm run check:live`.
8. Deploy with `npx @sokko/cli deploy`.

Keep these parts as they are: `agent/agent.ts` (the model that Sokko injects),
`agent/channels/eve.ts` (the auth list), and `agent/sandbox.ts`.
