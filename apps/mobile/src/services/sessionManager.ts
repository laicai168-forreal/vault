import { AuthSession } from "../types/auth";
import {
  isInvalidCognitoSessionError,
  refreshCognitoSession,
} from "./cognitoAuth";
import {
  clearStoredSession,
  persistSession,
  readStoredSession,
} from "./sessionStorage";

const SESSION_REFRESH_BUFFER_MS = 60 * 1000;

export class SessionExpiredError extends Error {
  readonly code = "SESSION_EXPIRED";

  constructor(message = "Your session has expired. Please log in again.") {
    super(message);
    this.name = "SessionExpiredError";
  }
}

type SessionInvalidatedListener = () => void;

const invalidatedListeners = new Set<SessionInvalidatedListener>();
let refreshPromise: Promise<AuthSession> | null = null;
let invalidationPromise: Promise<void> | null = null;
let sessionRevision = 0;

function isUsableSession(session: AuthSession | null): session is AuthSession {
  return !!(
    session?.idToken &&
    session.accessToken &&
    session.refreshToken &&
    session.username &&
    Number.isFinite(session.expiresAt)
  );
}

export function subscribeToSessionInvalidation(
  listener: SessionInvalidatedListener
) {
  invalidatedListeners.add(listener);
  return () => {
    invalidatedListeners.delete(listener);
  };
}

export async function invalidateSession() {
  if (!invalidationPromise) {
    sessionRevision += 1;
    invalidationPromise = clearStoredSession()
      .catch(() => {
        // The UI must still leave the protected shell if storage cleanup fails.
      })
      .then(() => {
        invalidatedListeners.forEach((listener) => listener());
      })
      .finally(() => {
        invalidationPromise = null;
      });
  }

  return invalidationPromise;
}

export async function establishSession(session: AuthSession) {
  sessionRevision += 1;
  await persistSession(session);
}

async function refreshStoredSession(
  staleIdToken?: string
): Promise<AuthSession> {
  const latestSession = await readStoredSession();

  if (!isUsableSession(latestSession)) {
    await invalidateSession();
    throw new SessionExpiredError();
  }

  if (staleIdToken && latestSession.idToken !== staleIdToken) {
    return latestSession;
  }

  if (!refreshPromise) {
    const refreshRevision = sessionRevision;
    refreshPromise = refreshCognitoSession(
      latestSession.username,
      latestSession.refreshToken
    )
      .then(async (nextSession) => {
        if (sessionRevision !== refreshRevision) {
          throw new SessionExpiredError();
        }
        await persistSession(nextSession);
        return nextSession;
      })
      .catch(async (error) => {
        if (
          sessionRevision === refreshRevision &&
          isInvalidCognitoSessionError(error)
        ) {
          await invalidateSession();
        }
        if (error instanceof SessionExpiredError) {
          throw error;
        }
        if (!isInvalidCognitoSessionError(error)) {
          throw error;
        }
        throw new SessionExpiredError();
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

export async function restoreSession(): Promise<AuthSession | null> {
  const session = await readStoredSession();
  if (!isUsableSession(session)) {
    if (session) {
      await invalidateSession();
    }
    return null;
  }

  if (session.expiresAt <= Date.now() + SESSION_REFRESH_BUFFER_MS) {
    return refreshStoredSession(session.idToken);
  }

  return session;
}

export async function requireValidSession(): Promise<AuthSession> {
  const session = await restoreSession();
  if (!session) {
    await invalidateSession();
    throw new SessionExpiredError();
  }

  return session;
}

export async function refreshSessionAfterUnauthorized(staleIdToken: string) {
  return refreshStoredSession(staleIdToken);
}
