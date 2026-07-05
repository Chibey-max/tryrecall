/**
 * Thin wrapper around Cognee's memory-lifecycle REST API.
 *
 * SELF-HOSTED (local Docker) — api.cognee.ai was failing TLS handshakes at
 * the OpenSSL layer, so this talks to a local Cognee container instead:
 * `docker run --env-file ./.env -p 8000:8000 --name cognee-app -d cognee/cognee:main`
 *
 * Uses three of Cognee's four lifecycle verbs — remember, recall, forget.
 * The fourth, improve(), was dropped after extensive testing: it depends on
 * fastembed doing a first-time model download inside the container that
 * hung indefinitely and never completed within a reasonable time budget.
 * Rather than ship a 4-verb claim that doesn't actually run, this is an
 * honest 3-verb implementation: remember() writes straight to permanent
 * memory every message (no session-cache/bridge step), recall() reads it
 * back, forget() wipes it. See README for the full story.
 *
 * remember() runs with run_in_background=true so it returns immediately
 * instead of blocking on CPU-based fastembed embedding generation. Both
 * calls use an explicit 60s timeout so a genuinely slow-but-working
 * request can still complete instead of dying at Node's default 5-minute
 * fetch timeout with an unhelpful generic error.
 */

const COGNEE_BASE_URL = process.env.COGNEE_BASE_URL || "http://localhost:8000";
const DATASET_NAME = "tryrecall_wallets";

function headers(): Record<string, string> {
  const apiKey = process.env.COGNEE_API_KEY;
  return apiKey ? { "X-Api-Key": apiKey } : {};
}

function withTimeout(ms: number) {
  const controller = new AbortController();
  setTimeout(() => controller.abort(), ms);
  return controller.signal;
}

/** Writes a fact directly into permanent memory. */
export async function cogneeRemember(
  text: string,
  datasetName: string = DATASET_NAME
): Promise<{ ok: boolean; raw: unknown }> {
  const form = new FormData();
  form.append("data", new Blob([text], { type: "text/plain" }), "memory.txt");
  form.append("datasetName", datasetName);
  form.append("run_in_background", "true");

  try {
    const res = await fetch(`${COGNEE_BASE_URL}/api/v1/remember`, {
      method: "POST",
      headers: headers(),
      body: form,
      signal: withTimeout(60000),
    });

    const raw = await safeJson(res);
    if (!res.ok) {
      console.error("cognee remember failed", res.status, raw);
      return { ok: false, raw };
    }
    return { ok: true, raw };
  } catch (err: any) {
    console.error("cognee remember request failed/timed out", err.message);
    return { ok: false, raw: err.message };
  }
}

/** Queries the permanent memory graph. */
export async function cogneeRecall(
  query: string,
  datasetName: string = DATASET_NAME
): Promise<{ ok: boolean; results: string[] }> {
  try {
    const res = await fetch(`${COGNEE_BASE_URL}/api/v1/recall`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...headers(),
      },
      body: JSON.stringify({
        query,
        datasets: [datasetName],
        search_type: "CHUNKS",
        top_k: 10,
      }),
      signal: withTimeout(60000),
    });

    const raw = await safeJson(res);

    // A 404 from recall always means "nothing to recall yet" — a brand-new
    // wallet with no dataset created yet. Legitimate empty state, not a
    // real failure, so don't show a false "memory failed" warning for it.
    if (res.status === 404) {
      return { ok: true, results: [] };
    }

    if (!res.ok) {
      console.error("cognee recall failed", res.status, raw);
      return { ok: false, results: [] };
    }

    const list = Array.isArray(raw) ? raw : (raw as any)?.results ?? [];
    const results = list
      .map((item: any) => (typeof item === "string" ? item : item?.text ?? ""))
      .filter(Boolean);

    return { ok: true, results };
  } catch (err: any) {
    console.error("cognee recall request failed/timed out", err.message);
    return { ok: false, results: [] };
  }
}

/** Wipes memory. Wired to a "forget my memory" chat command. */
export async function cogneeForget(
  datasetName: string = DATASET_NAME
): Promise<{ ok: boolean }> {
  const res = await fetch(`${COGNEE_BASE_URL}/api/v1/forget`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...headers(),
    },
    body: JSON.stringify({ datasetName }),
  });
  return { ok: res.ok };
}

async function safeJson(res: Response): Promise<unknown> {
  try {
    return await res.json();
  } catch {
    return null;
  }
}