import { apiConfig } from "../config/api";
import {
  invalidateSession,
  refreshSessionAfterUnauthorized,
  requireValidSession,
  restoreSession,
  SessionExpiredError,
} from "./sessionManager";

type AuthMode = "none" | "optional" | "required" | "provided";

type ApiFetchOptions = RequestInit & {
  auth?: AuthMode;
  fallbackMessage: string;
  tokenOverride?: string;
};

export class ApiError extends Error {
  constructor(
    message: string,
    readonly status: number,
    readonly detail?: string
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function sessionTokenIsRejected(token: string) {
  try {
    const response = await fetch(`${apiConfig.userApiBaseUrl}/users/me`, {
      headers: buildHeaders({}, token),
    });
    return response.status === 401;
  } catch {
    // A failed probe cannot prove that the credentials are invalid.
    return false;
  }
}

async function extractErrorDetail(response: Response): Promise<string | undefined> {
  const raw = await response.text();
  if (!raw) return undefined;

  try {
    const parsed = JSON.parse(raw);
    const detail = parsed?.detail || parsed?.error || parsed?.message || parsed?.body;
    if (typeof detail === "string") {
      return detail;
    }
    if (detail !== undefined) {
      return JSON.stringify(detail);
    }
  } catch {
    // Use the raw response when the backend did not return JSON.
  }

  return raw;
}

async function throwApiError(response: Response, fallbackMessage: string): Promise<never> {
  const detail = await extractErrorDetail(response);
  const suffix = detail ? `: ${detail}` : "";
  throw new ApiError(
    `${fallbackMessage} (HTTP ${response.status})${suffix}`,
    response.status,
    detail
  );
}

function buildHeaders(init: RequestInit, token?: string) {
  const headers = new Headers(init.headers);
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  if (typeof init.body === "string" && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  return headers;
}

export async function apiFetch(
  input: string,
  options: ApiFetchOptions
): Promise<Response> {
  const {
    auth = "none",
    fallbackMessage,
    tokenOverride,
    ...init
  } = options;

  let token = tokenOverride;
  if (auth === "required") {
    token = (await requireValidSession()).idToken;
  } else if (auth === "optional") {
    token = (await restoreSession())?.idToken;
  } else if (auth === "provided" && !tokenOverride) {
    throw new SessionExpiredError();
  }

  const performRequest = (requestToken?: string) =>
    fetch(input, {
      ...init,
      headers: buildHeaders(init, requestToken),
    });

  let response = await performRequest(token);

  if (response.status === 401 && (auth === "required" || auth === "optional") && token) {
    try {
      const refreshedSession = await refreshSessionAfterUnauthorized(token);
      token = refreshedSession.idToken;
      response = await performRequest(token);
    } catch (error) {
      if (error instanceof SessionExpiredError) {
        throw error;
      }
      throw error;
    }

    if (response.status === 401) {
      if (await sessionTokenIsRejected(token)) {
        await invalidateSession();
        throw new SessionExpiredError();
      }

      return throwApiError(response, fallbackMessage);
    }
  }

  if (!response.ok) {
    return throwApiError(response, fallbackMessage);
  }

  return response;
}

export async function apiJson<T>(
  input: string,
  options: ApiFetchOptions
): Promise<T> {
  const response = await apiFetch(input, options);
  return response.json() as Promise<T>;
}
