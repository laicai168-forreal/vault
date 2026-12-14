import { apiConfig } from "../config/api";
import {
  MobileFollowStatus,
  MobileOrderHistoryResponse,
  MobileProfileImageUploadPayload,
  MobileProfileImageUploadResponse,
  MobilePublicUserConnectionListResponse,
  MobilePublicUserProfileResponse,
  MobilePublicUserReviewListResponse,
  MobileUpdateUserProfilePayload,
  MobileUserProfile,
} from "../types/user";
import { apiFetch, apiJson } from "./apiClient";

export async function fetchMobileCurrentUserProfile(): Promise<MobileUserProfile> {
  const data = await apiJson<Record<string, any>>(`${apiConfig.userApiBaseUrl}/users/me`, {
    auth: "required",
    fallbackMessage: "Failed to load your profile.",
  });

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
  await apiFetch(`${apiConfig.userApiBaseUrl}/users/me`, {
    auth: "required",
    fallbackMessage: "Failed to update your profile.",
    method: "POST",
    body: JSON.stringify(payload),
  });

  return fetchMobileCurrentUserProfile();
}

export async function createMobileProfileImageUpload(
  payload: MobileProfileImageUploadPayload
): Promise<MobileProfileImageUploadResponse> {
  return apiJson<MobileProfileImageUploadResponse>(
    `${apiConfig.userApiBaseUrl}/users/profile-image/upload`,
    {
      auth: "required",
      fallbackMessage: "Failed to prepare profile image upload.",
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}

export async function fetchMobilePublicUserProfile(
  userId: string,
  params?: { limit?: number; offset?: number }
): Promise<MobilePublicUserProfileResponse> {
  const searchParams = new URLSearchParams();
  if (params?.limit !== undefined) searchParams.set("limit", String(params.limit));
  if (params?.offset !== undefined) searchParams.set("offset", String(params.offset));

  return apiJson<MobilePublicUserProfileResponse>(
    `${apiConfig.userApiBaseUrl}/profiles/${userId}${
      searchParams.toString() ? `?${searchParams.toString()}` : ""
    }`,
    { auth: "none", fallbackMessage: "Failed to load your public profile." }
  );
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

  return apiJson<MobileOrderHistoryResponse>(
    `${apiConfig.userApiBaseUrl}/users/orders/history?${searchParams.toString()}`,
    { auth: "required", fallbackMessage: "Failed to load order history." }
  );
}

export async function fetchMobilePublicUserReviews(
  userId: string,
  params?: { limit?: number; offset?: number }
): Promise<MobilePublicUserReviewListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.limit !== undefined) searchParams.set("limit", String(params.limit));
  if (params?.offset !== undefined) searchParams.set("offset", String(params.offset));

  return apiJson<MobilePublicUserReviewListResponse>(
    `${apiConfig.userApiBaseUrl}/profiles/${userId}/reviews${
      searchParams.toString() ? `?${searchParams.toString()}` : ""
    }`,
    { auth: "none", fallbackMessage: "Failed to load reviews." }
  );
}

export async function fetchMobilePublicFollowers(
  userId: string,
  params?: { limit?: number; offset?: number }
): Promise<MobilePublicUserConnectionListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.limit !== undefined) searchParams.set("limit", String(params.limit));
  if (params?.offset !== undefined) searchParams.set("offset", String(params.offset));

  return apiJson<MobilePublicUserConnectionListResponse>(
    `${apiConfig.userApiBaseUrl}/profiles/${userId}/followers${
      searchParams.toString() ? `?${searchParams.toString()}` : ""
    }`,
    { auth: "none", fallbackMessage: "Failed to load followers." }
  );
}

export async function fetchMobilePublicFollowing(
  userId: string,
  params?: { limit?: number; offset?: number }
): Promise<MobilePublicUserConnectionListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.limit !== undefined) searchParams.set("limit", String(params.limit));
  if (params?.offset !== undefined) searchParams.set("offset", String(params.offset));

  return apiJson<MobilePublicUserConnectionListResponse>(
    `${apiConfig.userApiBaseUrl}/profiles/${userId}/following${
      searchParams.toString() ? `?${searchParams.toString()}` : ""
    }`,
    { auth: "none", fallbackMessage: "Failed to load following." }
  );
}

export async function fetchMobileFollowStatus(userId: string): Promise<MobileFollowStatus> {
  return apiJson<MobileFollowStatus>(
    `${apiConfig.userApiBaseUrl}/users/follows/${userId}`,
    { auth: "required", fallbackMessage: "Failed to load follow status." }
  );
}

export async function followMobileUser(userId: string): Promise<MobileFollowStatus> {
  return apiJson<MobileFollowStatus>(
    `${apiConfig.userApiBaseUrl}/users/follows/${userId}`,
    {
      auth: "required",
      fallbackMessage: "Failed to follow this user.",
      method: "POST",
    }
  );
}

export async function unfollowMobileUser(userId: string): Promise<MobileFollowStatus> {
  return apiJson<MobileFollowStatus>(
    `${apiConfig.userApiBaseUrl}/users/follows/${userId}`,
    {
      auth: "required",
      fallbackMessage: "Failed to unfollow this user.",
      method: "DELETE",
    }
  );
}
