import { apiConfig } from "../config/api";
import { readStoredSession } from "./sessionStorage";
import {
  MobileOrderHistoryResponse,
  MobilePublicUserProfileResponse,
  MobilePublicUserReviewListResponse,
  MobileUpdateUserProfilePayload,
  MobileUserProfile,
} from "../types/user";

async function getAuthorizedHeaders() {
  const session = await readStoredSession();

  if (!session?.idToken) {
    throw new Error("You need to log in again.");
  }

  return {
    Authorization: `Bearer ${session.idToken}`,
  };
}

export async function fetchMobileCurrentUserProfile(): Promise<MobileUserProfile> {
  const response = await fetch(`${apiConfig.userApiBaseUrl}/users/me`, {
    headers: await getAuthorizedHeaders(),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to load your profile.");
  }

  const data = await response.json();
  return {
    id: data?.id,
    username: data?.username,
    role: data?.role ?? null,
    email: data?.email ?? null,
    phoneNumber: data?.phone_number ?? data?.phoneNumber ?? null,
    bio: data?.bio ?? null,
    address: data?.address ?? null,
    age: data?.age ?? null,
    profileImageUrl: data?.profile_image_url ?? data?.profileImageUrl ?? null,
    messageNotificationsMuted: !!(
      data?.message_notifications_muted ?? data?.messageNotificationsMuted
    ),
  };
}

export async function updateMobileCurrentUserProfile(
  payload: MobileUpdateUserProfilePayload
): Promise<MobileUserProfile> {
  const response = await fetch(`${apiConfig.userApiBaseUrl}/users/me`, {
    method: "POST",
    headers: {
      ...(await getAuthorizedHeaders()),
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to update your profile.");
  }

  return fetchMobileCurrentUserProfile();
}

export async function fetchMobilePublicUserProfile(
  userId: string,
  params?: { limit?: number; offset?: number }
): Promise<MobilePublicUserProfileResponse> {
  const searchParams = new URLSearchParams();
  if (params?.limit !== undefined) {
    searchParams.set("limit", String(params.limit));
  }
  if (params?.offset !== undefined) {
    searchParams.set("offset", String(params.offset));
  }

  const response = await fetch(
    `${apiConfig.userApiBaseUrl}/profiles/${userId}${
      searchParams.toString() ? `?${searchParams.toString()}` : ""
    }`
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to load your public profile.");
  }

  return response.json();
}

export async function fetchMobileOrderHistory(params: {
  role: "selling" | "buying";
  limit?: number;
  offset?: number;
}): Promise<MobileOrderHistoryResponse> {
  const searchParams = new URLSearchParams();
  searchParams.set("role", params.role);
  searchParams.set("limit", String(params.limit ?? 20));
  searchParams.set("offset", String(params.offset ?? 0));

  const response = await fetch(
    `${apiConfig.userApiBaseUrl}/users/orders/history?${searchParams.toString()}`,
    {
      headers: await getAuthorizedHeaders(),
    }
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to load order history.");
  }

  return response.json();
}

export async function fetchMobilePublicUserReviews(
  userId: string,
  params?: { limit?: number; offset?: number }
): Promise<MobilePublicUserReviewListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.limit !== undefined) {
    searchParams.set("limit", String(params.limit));
  }
  if (params?.offset !== undefined) {
    searchParams.set("offset", String(params.offset));
  }

  const response = await fetch(
    `${apiConfig.userApiBaseUrl}/profiles/${userId}/reviews${
      searchParams.toString() ? `?${searchParams.toString()}` : ""
    }`
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to load reviews.");
  }

  return response.json();
}
