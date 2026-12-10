// Shared helpers for the tools that read sokko.ai. Runs in the app runtime,
// not in the sandbox.

export const SITE_ORIGIN = "https://sokko.ai";

const ALLOWED_HOSTS = new Set(["sokko.ai", "www.sokko.ai"]);

const USER_AGENT = "sokko-support-agent/1.0 (+https://sokko.ai)";

/**
 * Resolve user input to an absolute `https://sokko.ai/...` URL.
 * Accepts a path (`/docs/quickstart`) or an absolute URL on sokko.ai.
 * Returns null for every other host, scheme, or malformed value.
 */
export function toSokkoUrl(input: string): URL | null {
  const raw = input.trim();
  if (raw.length === 0) return null;

  let url: URL;
  try {
    url = raw.startsWith("/") ? new URL(raw, SITE_ORIGIN) : new URL(raw);
  } catch {
    return null;
  }

  if (url.protocol !== "https:" && url.protocol !== "http:") return null;
  if (!ALLOWED_HOSTS.has(url.hostname.toLowerCase())) return null;

  url.protocol = "https:";
  url.hostname = "sokko.ai";
  url.port = "";
  url.hash = "";
  return url;
}

export interface FetchTextOptions {
  timeoutMs?: number;
  accept?: string;
  signal?: AbortSignal;
}

export interface FetchedText {
  url: string;
  status: number;
  contentType: string;
  body: string;
}

/**
 * GET a URL and return its body as text. Throws on a network failure or a
 * timeout. Callers turn the error into a plain explanation for the model.
 */
export async function fetchText(url: URL, options: FetchTextOptions = {}): Promise<FetchedText> {
  const controller = new AbortController();
  const timeoutMs = options.timeoutMs ?? 15_000;
  const timer = setTimeout(() => controller.abort(new Error(`Timed out after ${timeoutMs} ms`)), timeoutMs);
  const onOuterAbort = () => controller.abort(options.signal?.reason);
  options.signal?.addEventListener("abort", onOuterAbort, { once: true });

  try {
    const response = await fetch(url, {
      method: "GET",
      redirect: "follow",
      headers: {
        accept: options.accept ?? "text/html, text/plain;q=0.9, */*;q=0.1",
        "user-agent": USER_AGENT,
      },
      signal: controller.signal,
    });
    const body = await response.text();
    return {
      url: response.url || url.toString(),
      status: response.status,
      contentType: response.headers.get("content-type") ?? "",
      body,
    };
  } finally {
    clearTimeout(timer);
    options.signal?.removeEventListener("abort", onOuterAbort);
  }
}

/** A short, model-readable reason for a failed request. */
export function describeError(error: unknown): string {
  if (error instanceof Error) {
    const cause = error.cause instanceof Error ? ` (${error.cause.message})` : "";
    return `${error.message}${cause}`;
  }
  return String(error);
}
