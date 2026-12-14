import { apiConfig } from "../config/api";
import { apiJson } from "./apiClient";
import {
  MobileCarChangeRequestDetail,
  MobileCarChangeRequestImageUploadResponse,
  MobileCarChangeRequestItem,
  MobileCarChangeRequestPayload,
  MobileCarChangeRequestSummary,
} from "../types/carChangeRequest";
export async function fetchMobileCarChangeRequestSummary(): Promise<MobileCarChangeRequestSummary> {
  return apiJson<MobileCarChangeRequestSummary>(`${apiConfig.userApiBaseUrl}/car-change-requests/summary`, {
    auth: "required",
    fallbackMessage: "Failed to load submission summary.",
  });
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
  return apiJson<MobileCarChangeRequestItem[]>(
    `${apiConfig.userApiBaseUrl}/car-change-requests${query ? `?${query}` : ""}`,
    {
      auth: "required",
      fallbackMessage: "Failed to load your suggestions.",
    }
  );
}

export async function submitMobileCarChangeRequest(
  payload: MobileCarChangeRequestPayload
) {
  return apiJson<unknown>(`${apiConfig.userApiBaseUrl}/car-change-requests`, {
    auth: "required",
    fallbackMessage: "Failed to submit this suggestion.",
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function createMobileCarChangeRequestImageUpload(payload: {
  fileName: string;
  contentType: string;
}): Promise<MobileCarChangeRequestImageUploadResponse> {
  return apiJson<MobileCarChangeRequestImageUploadResponse>(`${apiConfig.userApiBaseUrl}/car-change-requests/images/upload`, {
    auth: "required",
    fallbackMessage: "Failed to prepare suggestion image upload.",
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function fetchMobileCarChangeRequestDetail(
  requestId: string
): Promise<MobileCarChangeRequestDetail> {
  return apiJson<MobileCarChangeRequestDetail>(
    `${apiConfig.userApiBaseUrl}/car-change-requests/${requestId}`,
    {
      auth: "required",
      fallbackMessage: "Failed to load this suggestion.",
    }
  );
}

export async function updateMobileCarChangeRequest(
  requestId: string,
  payload: Partial<MobileCarChangeRequestPayload>
) {
  return apiJson<unknown>(
    `${apiConfig.userApiBaseUrl}/car-change-requests/${requestId}`,
    {
      auth: "required",
      fallbackMessage: "Failed to update this suggestion.",
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}
