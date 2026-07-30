import { apiConfig } from "../config/api";
import {
  MobileCarChangeRequestDetail,
  MobileCarChangeRequestImageUploadResponse,
  MobileCarChangeRequestItem,
  MobileCarChangeRequestPayload,
  MobileCarChangeRequestSummary,
} from "../types/carChangeRequest";
import { readStoredSession } from "./sessionStorage";

async function getAuthorizedHeaders() {
  const session = await readStoredSession();

  return {
    "Content-Type": "application/json",
    ...(session?.idToken
      ? {
          Authorization: `Bearer ${session.idToken}`,
        }
      : {}),
  };
}

export async function fetchMobileCarChangeRequestSummary(): Promise<MobileCarChangeRequestSummary> {
  const response = await fetch(`${apiConfig.userApiBaseUrl}/car-change-requests/summary`, {
    headers: await getAuthorizedHeaders(),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to load submission summary.");
  }

  return response.json();
}

export async function fetchMobileCarChangeRequests(params?: {
  status?: string;
  limit?: number;
  offset?: number;
}): Promise<MobileCarChangeRequestItem[]> {
  const searchParams = new URLSearchParams();
  if (params?.status) searchParams.set("status", params.status);
  if (params?.limit) searchParams.set("limit", String(params.limit));
  if (params?.offset) searchParams.set("offset", String(params.offset));

  const query = searchParams.toString();
  const response = await fetch(
    `${apiConfig.userApiBaseUrl}/car-change-requests${query ? `?${query}` : ""}`,
    {
      headers: await getAuthorizedHeaders(),
    }
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to load your suggestions.");
  }

  return response.json();
}

export async function submitMobileCarChangeRequest(
  payload: MobileCarChangeRequestPayload
) {
  const response = await fetch(`${apiConfig.userApiBaseUrl}/car-change-requests`, {
    method: "POST",
    headers: await getAuthorizedHeaders(),
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to submit this suggestion.");
  }

  return response.json();
}

export async function createMobileCarChangeRequestImageUpload(payload: {
  fileName: string;
  contentType: string;
}): Promise<MobileCarChangeRequestImageUploadResponse> {
  const response = await fetch(`${apiConfig.userApiBaseUrl}/car-change-requests/images/upload`, {
    method: "POST",
    headers: await getAuthorizedHeaders(),
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to prepare suggestion image upload.");
  }

  return response.json();
}

export async function fetchMobileCarChangeRequestDetail(
  requestId: string
): Promise<MobileCarChangeRequestDetail> {
  const response = await fetch(
    `${apiConfig.userApiBaseUrl}/car-change-requests/${requestId}`,
    {
      headers: await getAuthorizedHeaders(),
    }
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to load this suggestion.");
  }

  return response.json();
}

export async function updateMobileCarChangeRequest(
  requestId: string,
  payload: Partial<MobileCarChangeRequestPayload>
) {
  const response = await fetch(
    `${apiConfig.userApiBaseUrl}/car-change-requests/${requestId}`,
    {
      method: "POST",
      headers: await getAuthorizedHeaders(),
      body: JSON.stringify(payload),
    }
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to update this suggestion.");
  }

  return response.json();
}
