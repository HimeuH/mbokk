const API_URL = process.env.EXPO_PUBLIC_API_URL;

let sessionToken: string | null = null;
let onExpired: (() => void) | null = null;

/** These two are for the session only. */
export function setApiToken(token: string | null) {
  sessionToken = token;
}
export function setApiExpired(handler: (() => void) | null) {
  onExpired = handler;
}

export class ApiError extends Error {
  constructor(
    message: string,
    /** 0 when the server could not be reached. */
    public status: number,
    public errors?: Record<string, string[]>,
  ) {
    super(message);
  }
}

interface Options {
  method?: "GET" | "POST" | "PUT" | "DELETE";
  body?: unknown;
  /** Used right after signing in, before the session is saved. */
  token?: string;
  signal?: AbortSignal;
}

/** The only place that talks to the API. Returns `data` from its envelope. */
export async function api<T>(path: string, { method = "GET", body, token, signal }: Options = {}): Promise<T> {
  const bearer = token ?? sessionToken;
  const isForm = body instanceof FormData;

  let response: Response;
  try {
    response = await fetch(`${API_URL}/api${path}`, {
      method,
      signal,
      headers: {
        Accept: "application/json",
        // A form sets its own boundary.
        ...(body && !isForm ? { "Content-Type": "application/json" } : {}),
        ...(bearer ? { Authorization: `Bearer ${bearer}` } : {}),
      },
      body: isForm ? body : body ? JSON.stringify(body) : undefined,
    });
  } catch (error) {
    if (signal?.aborted) throw error;
    throw new ApiError("offline", 0);
  }

  const json = await response.json().catch(() => null);

  if (!response.ok) {
    if (response.status === 401 && bearer && bearer === sessionToken) onExpired?.();
    throw new ApiError(json?.message ?? "", response.status, json?.errors);
  }
  return (json && typeof json === "object" && "data" in json ? json.data : json) as T;
}

/**
 * What to tell the person: the server's own French reason for a refused form,
 * otherwise one of our sentences.
 */
export function errorText(error: unknown, t: (key: "offline" | "failed") => string): string {
  if (!(error instanceof ApiError)) return t("failed");
  if (error.status === 0) return t("offline");
  const reason = Object.values(error.errors ?? {})[0]?.[0];
  if (reason) return reason;
  return error.status < 500 && error.message ? error.message : t("failed");
}
