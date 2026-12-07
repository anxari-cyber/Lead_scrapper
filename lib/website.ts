import "server-only";

const MAX_CHARS = 8000;

function decodeEntities(s: string): string {
  return s
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'");
}

export function htmlToText(html: string): { title: string; description: string; text: string } {
  const title = decodeEntities(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? "");
  const description = decodeEntities(
    html.match(/<meta[^>]+name=["']description["'][^>]*content=["']([^"']*)["']/i)?.[1]?.trim() ?? "",
  );
  const text = decodeEntities(
    html
      .replace(/<(script|style|noscript|svg|iframe)[\s\S]*?<\/\1>/gi, " ")
      .replace(/<!--[\s\S]*?-->/g, " ")
      .replace(/<[^>]+>/g, " "),
  )
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, MAX_CHARS);
  return { title, description, text };
}

/** Fetches a website and returns readable text. Throws with a clear message on failure. */
export async function fetchWebsiteText(url: string): Promise<string> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      redirect: "follow",
      headers: {
        "user-agent": "Mozilla/5.0 (compatible; LeadPipelineAgent/1.0)",
        accept: "text/html,application/xhtml+xml",
      },
    });
    if (!res.ok) throw new Error(`the site answered with HTTP ${res.status}`);
    const html = await res.text();
    const { title, description, text } = htmlToText(html);
    const combined = [title && `Title: ${title}`, description && `Description: ${description}`, text]
      .filter(Boolean)
      .join("\n");
    if (combined.length < 40) throw new Error("the page had almost no readable text");
    return combined;
  } catch (err) {
    const aborted = err instanceof Error && err.name === "AbortError";
    const reason = aborted ? "it took too long to load" : err instanceof Error ? err.message : "unknown error";
    throw new Error(`Could not read ${url}: ${reason}.`);
  } finally {
    clearTimeout(timer);
  }
}
