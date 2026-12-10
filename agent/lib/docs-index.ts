// The Sokko docs tree, by path. list_docs reads the live list from
// https://sokko.ai/llms.txt first and uses this copy only when that request
// fails. Titles and descriptions come from each page's frontmatter. Paths are
// relative to https://sokko.ai. Snapshot of 2026-12-10.

export interface DocEntry {
  path: string;
  title: string;
  description: string;
}

export const DOCS_INDEX: readonly DocEntry[] = [
  { path: "/docs", title: "What is Sokko?", description: "Deploy an always-on AI agent in the cloud in a couple of clicks. No servers to run, no config files to babysit." },
  { path: "/docs/quickstart", title: "Deploy your first agent", description: "From sign-up to a running agent in about a minute, all from the dashboard." },
  { path: "/docs/plans", title: "Plans and pricing", description: "What each plan includes, what add-ons cost, and how AI credits work." },
  { path: "/docs/agents/overview", title: "Choosing an agent", description: "The agents you can deploy on Sokko, and which one fits your job." },
  { path: "/docs/agents/cursor", title: "Cursor", description: "Cursor's coding agent on an always-on worker — it writes code, opens pull requests, and replies to reviews on your repository." },
  { path: "/docs/agents/hermes", title: "Hermes", description: "A research and memory agent that gets better at a task each time it does it." },
  { path: "/docs/agents/openclaw", title: "OpenClaw", description: "A chat assistant that lives in your messaging apps, with a large library of ready-made skills." },
  { path: "/docs/agents/opensre", title: "OpenSRE", description: "An AI site-reliability engineer that watches your systems — coming soon to Sokko." },
  { path: "/docs/guides/agent-webhooks", title: "Agent webhooks", description: "Let another system send events to your agent. The agent handles each event with your prompt and can post its answer in Slack." },
  { path: "/docs/guides/change-agent-facts", title: "Change what your agent says", description: "Moved shop, new opening hours, new prices? Here is where each fact lives, so every agent says the new thing." },
  { path: "/docs/guides/claude-and-codex", title: "Claude and Codex", description: "Use your Sokko workspace from Claude Code, Codex CLI, Cursor, claude.ai, Claude Desktop or ChatGPT: create agents, hand them tasks, and share your memory and skills." },
  { path: "/docs/guides/company-profile", title: "Company profile", description: "Tell your agents once what your company does, who it serves, and how they should behave." },
  { path: "/docs/guides/connect-telegram", title: "Connect Telegram", description: "Talk to your agent from your phone. Scan a code, confirm, and it starts answering in Telegram." },
  { path: "/docs/guides/custom-mcp", title: "Custom MCP servers", description: "Add an MCP server from your agent's chat, with private credential entry and persistent Sokko configuration." },
  { path: "/docs/guides/files", title: "Files and cloud storage", description: "Transfer local files to connected apps or keep a private cloud copy." },
  { path: "/docs/guides/integrations", title: "Connected apps", description: "Connect apps from your agent's chat, or find a documented integration route for an app outside the catalogue." },
  { path: "/docs/guides/manage-agent", title: "Managing an agent", description: "Pause, resume, redeploy, and delete your agents, and read what their status means." },
  { path: "/docs/guides/memory", title: "Memory", description: "Give your agents long-term memory so they remember past work instead of starting fresh each time." },
  { path: "/docs/guides/model-access", title: "Model access", description: "Two ways to pay for the AI your agent uses: Sokko credits, or bring your own key." },
  { path: "/docs/guides/secrets", title: "Secrets and API keys", description: "Give your agent access to other tools and services without putting keys in your code or your chat." },
  { path: "/docs/guides/team", title: "Team and roles", description: "Invite teammates, give them roles, and share agents across your organization." },
  { path: "/docs/guides/tunnels", title: "Tunnels: Tailscale & Cloudflare", description: "Reach your agent over your own network — privately through your Tailscale tailnet, or publicly on your own domain through a Cloudflare Tunnel." },
  { path: "/docs/guides/web-tools", title: "Web search & browser", description: "Let your agents search the web out of the box, and give them a real browser to act on websites." },
  { path: "/docs/devboxes", title: "Devboxes", description: "Disposable branch-preview machines your agents deploy to. What they are, how to create one, and what each plan includes." },
  { path: "/docs/devboxes/agents", title: "Devboxes from your agent", description: "Ask an agent to deploy a branch and hand you a link. What it can do, what it will ask you first, and how to correct a wrong guess." },
  { path: "/docs/devboxes/compose", title: "Compose stacks", description: "Run your repo's own docker-compose.yml in a devbox — the app plus its databases and queues. Which features work, which are rejected, and why." },
  { path: "/docs/devboxes/configuration", title: "sokko.devbox.yml", description: "The optional file that tells Sokko how to run your repo — the command, the port, and the health check. Most repos never need it; here is what it does when you want one." },
  { path: "/docs/devboxes/secrets", title: "Secrets and environment", description: "Where a devbox's environment variables come from, which layer wins, and where real secrets belong." },
  { path: "/docs/devboxes/troubleshooting", title: "Troubleshooting", description: "What every devbox state and error code means, and the fix for each one." },
  { path: "/docs/cli/overview", title: "The sokko CLI", description: "Deploy a custom code agent from your repository, manage your agents, and move a local setup into Sokko from your terminal." },
  { path: "/docs/cli/commands", title: "Command reference", description: "Every sokko command and flag, with examples." },
  { path: "/docs/cli/migrate", title: "Migrate a local agent", description: "Move an agent you run on your own machine into Sokko — its keys, memory, and files — in one command." },
  { path: "/docs/account/api-keys", title: "API keys", description: "Create keys to use the sokko CLI and reach your account from your own scripts." },
  { path: "/docs/account/billing", title: "Billing", description: "Change plans, add capacity, and understand how AI credits are billed." },
  { path: "/docs/platform-api", title: "Platform API", description: "Run agents inside your own product: one workspace for each of your customers, created and driven from your server." },
  { path: "/docs/platform-api/agents", title: "Agents", description: "Create an agent in a workspace, wait until it is ready, then change, suspend, redeploy or delete it." },
  { path: "/docs/platform-api/authentication", title: "Authentication", description: "Platform keys, the Authorization header, rate limits, and the one error format of the Platform API." },
  { path: "/docs/platform-api/conversations", title: "Conversations", description: "Open a conversation for one of your end users, send messages, read the answer as JSON or as an event stream, answer the agent's questions, attach files and stop a turn." },
  { path: "/docs/platform-api/credits", title: "Credits", description: "How your subscription covers every workspace, and how to move AI credits to a workspace, read its balance and usage, and top it up automatically." },
  { path: "/docs/platform-api/data-and-privacy", title: "Data and privacy", description: "Where the conversations of your end users are stored, who can read them, how to delete the data of one end user, and what that call does not remove." },
  { path: "/docs/platform-api/integrations", title: "Integrations", description: "Let your customer connect an app such as Gmail or Google Calendar to an agent, from a button in your own product." },
  { path: "/docs/platform-api/limits", title: "Limits", description: "Every numeric limit of the Platform API in one place." },
  { path: "/docs/platform-api/memory", title: "Memory", description: "Search, add to and import the shared memory of a workspace." },
  { path: "/docs/platform-api/recipes", title: "Recipes", description: "Describe your standard agent once, publish it as a numbered version, apply it for each customer with that customer's values, and upgrade agents to a newer version." },
  { path: "/docs/platform-api/schedules", title: "Schedules", description: "Make an agent run a task on a cron schedule: create, list and delete schedules." },
  { path: "/docs/platform-api/skills-and-mcp", title: "Skills and MCP servers", description: "Import a skill into a workspace, register an MCP server with its token, and give both to an agent." },
  { path: "/docs/platform-api/testing-recipes", title: "Testing recipes", description: "Run the tests of a recipe version in your sandbox workspace, read the result, and test with real app accounts on a long-lived sandbox agent." },
  { path: "/docs/platform-api/webhooks", title: "Webhooks", description: "Register an endpoint, receive signed events for agents, turns, connections and credits, verify the signature, and handle retries." },
  { path: "/docs/platform-api/workspaces", title: "Workspaces", description: "Create one workspace for each of your customers, then list, read, rename and delete them." },
];
