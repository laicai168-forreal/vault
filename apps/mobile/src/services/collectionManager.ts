import { apiConfig } from "../config/api";
import {
  MobileCollectionByCarResponse,
  MobileCollectionEntry,
  MobileCollectionMetadataResponse,
} from "../types/collection";
import { readStoredSession } from "./sessionStorage";

async function requestWithSession(
  input: string,
  init: RequestInit = {}
): Promise<Response> {
  const session = await readStoredSession();

  return fetch(input, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(session?.idToken
        ? {
            Authorization: `Bearer ${session.idToken}`,
          }
        : {}),
      ...(init.headers || {}),
    },
  });
}

async function extractErrorDetail(response: Response, fallback: string) {
  const raw = await response.text();
  if (!raw) {
    return `${fallback} (HTTP ${response.status})`;
  }

  try {
    const parsed = JSON.parse(raw);
    const detail = parsed?.detail || parsed?.error || parsed?.message || parsed?.body;
    if (detail) {
      return `${fallback} (HTTP ${response.status}): ${detail}`;
    }
  } catch {
    // fall through
  }

  return `${fallback} (HTTP ${response.status}): ${raw}`;
}

export async function fetchMobileCollectionMetadata(): Promise<MobileCollectionMetadataResponse> {
  const response = await requestWithSession(
    `${apiConfig.userApiBaseUrl}/collections?metadata=true`
  );

  if (!response.ok) {
    throw new Error(await extractErrorDetail(response, "Failed to load collection metadata."));
  }

  return response.json();
}

export async function fetchMobileCollectionByCar(
  carId: string
): Promise<MobileCollectionByCarResponse> {
  const response = await requestWithSession(
    `${apiConfig.userApiBaseUrl}/collections?carId=${encodeURIComponent(carId)}`
  );

  if (!response.ok) {
    throw new Error(await extractErrorDetail(response, "Failed to load collection details."));
  }

  return response.json();
}

export async function upsertMobileCollectionEntries(
  items: MobileCollectionEntry[]
): Promise<{ message: string; data: { created: Array<{ id: string; carId: string }>; updated: Array<{ id: string; carId: string }> } }> {
  const response = await requestWithSession(`${apiConfig.userApiBaseUrl}/collections`, {
    method: "POST",
    body: JSON.stringify({ items }),
  });

  if (!response.ok) {
    throw new Error(await extractErrorDetail(response, "Failed to save collection changes."));
  }

  return response.json();
}

export async function deleteMobileCollectionEntry(carId: string, itemId: string) {
  const searchParams = new URLSearchParams();
  searchParams.set("carId", carId);
  searchParams.set("itemId", itemId);

  const response = await requestWithSession(
    `${apiConfig.userApiBaseUrl}/collections?${searchParams.toString()}`,
    { method: "DELETE" }
  );

  if (!response.ok) {
    throw new Error(await extractErrorDetail(response, "Failed to delete this collection entry."));
  }

  return response.json();
}
