import { apiConfig } from "../config/api";
import {
  MobileCreateShowroomPostPayload,
  MobileShowroomComment,
  MobileShowroomCommentListResponse,
  MobileShowroomImageUploadResponse,
  MobileShowroomPost,
  MobileShowroomPostListResponse,
  MobileShowroomTrendingTagResponse,
  MobileShowroomViewerStateResponse,
} from "../types/showroom";
import { apiJson } from "./apiClient";

export async function fetchMobileShowroomPosts(params?: {
  limit?: number;
  offset?: number;
  userId?: string;
  postType?: "display_only" | "selling";
  feedMode?: "recent" | "hot_topics" | "popular";
  tagKey?: string;
  carId?: string;
}): Promise<MobileShowroomPostListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.limit !== undefined)
    searchParams.set("limit", String(params.limit));
  if (params?.offset !== undefined)
    searchParams.set("offset", String(params.offset));
  if (params?.userId) searchParams.set("userId", params.userId);
  if (params?.postType) searchParams.set("postType", params.postType);
  if (params?.feedMode) searchParams.set("feedMode", params.feedMode);
  if (params?.tagKey) searchParams.set("tagKey", params.tagKey);
  if (params?.carId) searchParams.set("carId", params.carId);

  return apiJson<MobileShowroomPostListResponse>(
    `${apiConfig.userApiBaseUrl}/showroom${
      searchParams.toString() ? `?${searchParams.toString()}` : ""
    }`,
    { auth: "none", fallbackMessage: "Failed to load showroom posts." },
  );
}

export async function fetchMobileTrendingShowroomTags(params?: {
  limit?: number;
}): Promise<MobileShowroomTrendingTagResponse> {
  const searchParams = new URLSearchParams();
  if (params?.limit !== undefined)
    searchParams.set("limit", String(params.limit));

  return apiJson<MobileShowroomTrendingTagResponse>(
    `${apiConfig.userApiBaseUrl}/showroom/trending-tags${
      searchParams.toString() ? `?${searchParams.toString()}` : ""
    }`,
    { auth: "none", fallbackMessage: "Failed to load trending tags." },
  );
}

export async function createMobileShowroomPost(
  payload: MobileCreateShowroomPostPayload,
): Promise<MobileShowroomPost> {
  return apiJson<MobileShowroomPost>(`${apiConfig.userApiBaseUrl}/showroom`, {
    auth: "required",
    fallbackMessage: "Failed to create showroom post.",
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function updateMobileShowroomPost(
  postId: string,
  payload: MobileCreateShowroomPostPayload,
): Promise<MobileShowroomPost> {
  return apiJson<MobileShowroomPost>(
    `${apiConfig.userApiBaseUrl}/showroom/${postId}`,
    {
      auth: "required",
      fallbackMessage: "Failed to update showroom post.",
      method: "PUT",
      body: JSON.stringify(payload),
    },
  );
}

export async function createMobileShowroomImageUpload(payload: {
  fileName: string;
  contentType: string;
}): Promise<MobileShowroomImageUploadResponse> {
  return apiJson<MobileShowroomImageUploadResponse>(
    `${apiConfig.userApiBaseUrl}/showroom/images/upload`,
    {
      auth: "required",
      fallbackMessage: "Failed to prepare image upload.",
      method: "POST",
      body: JSON.stringify(payload),
    },
  );
}

export async function fetchMobileShowroomPost(
  postId: string,
): Promise<MobileShowroomPost> {
  return apiJson<MobileShowroomPost>(
    `${apiConfig.userApiBaseUrl}/showroom/${postId}`,
    {
      auth: "none",
      fallbackMessage: "Failed to load showroom post.",
    },
  );
}

export async function fetchMobileShowroomComments(
  postId: string,
  params?: { limit?: number; offset?: number },
): Promise<MobileShowroomCommentListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.limit !== undefined)
    searchParams.set("limit", String(params.limit));
  if (params?.offset !== undefined)
    searchParams.set("offset", String(params.offset));

  return apiJson<MobileShowroomCommentListResponse>(
    `${apiConfig.userApiBaseUrl}/showroom/${postId}/comments${
      searchParams.toString() ? `?${searchParams.toString()}` : ""
    }`,
    { auth: "none", fallbackMessage: "Failed to load comments." },
  );
}

export async function fetchMobileShowroomViewerState(
  postId: string,
): Promise<MobileShowroomViewerStateResponse> {
  return apiJson<MobileShowroomViewerStateResponse>(
    `${apiConfig.userApiBaseUrl}/showroom/${postId}/viewer`,
    { auth: "required", fallbackMessage: "Failed to load viewer state." },
  );
}

export async function likeMobileShowroomPost(
  postId: string,
): Promise<{ viewerHasLiked: boolean; post: MobileShowroomPost }> {
  return apiJson<{ viewerHasLiked: boolean; post: MobileShowroomPost }>(
    `${apiConfig.userApiBaseUrl}/showroom/${postId}/likes`,
    {
      auth: "required",
      fallbackMessage: "Failed to like this post.",
      method: "POST",
    },
  );
}

export async function unlikeMobileShowroomPost(
  postId: string,
): Promise<{ viewerHasLiked: boolean; post: MobileShowroomPost }> {
  return apiJson<{ viewerHasLiked: boolean; post: MobileShowroomPost }>(
    `${apiConfig.userApiBaseUrl}/showroom/${postId}/likes`,
    {
      auth: "required",
      fallbackMessage: "Failed to unlike this post.",
      method: "DELETE",
    },
  );
}

export async function createMobileShowroomComment(
  postId: string,
  content: string,
): Promise<MobileShowroomComment> {
  return apiJson<MobileShowroomComment>(
    `${apiConfig.userApiBaseUrl}/showroom/${postId}/comments`,
    {
      auth: "required",
      fallbackMessage: "Failed to post comment.",
      method: "POST",
      body: JSON.stringify({ content }),
    },
  );
}

export function fetchMobileListingOrigin(postId: string) {
  return apiJson<{ country: "CA"; province: string; postalCode: string }>(
    `${apiConfig.userApiBaseUrl}/showroom/${postId}/selling-origin`,
    {
      auth: "required",
      fallbackMessage: "Could not load this listing’s origin.",
    },
  );
}
export function updateMobileSellingStatus(
  postId: string,
  sellingStatus: "available" | "pending" | "unavailable",
) {
  return apiJson<MobileShowroomPost>(
    `${apiConfig.userApiBaseUrl}/showroom/${postId}/selling-status`,
    {
      auth: "required",
      method: "POST",
      body: JSON.stringify({ sellingStatus }),
      fallbackMessage: "Could not update this listing’s availability.",
    },
  );
}
