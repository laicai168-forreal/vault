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
import { readStoredSession } from "./sessionStorage";

async function getAuthorizedHeaders() {
  const session = await readStoredSession();

  if (!session?.idToken) {
    throw new Error("You need to log in again.");
  }

  return {
    "Content-Type": "application/json",
    Authorization: `Bearer ${session.idToken}`,
  };
}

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

  if (params?.limit !== undefined) {
    searchParams.set("limit", String(params.limit));
  }
  if (params?.offset !== undefined) {
    searchParams.set("offset", String(params.offset));
  }
  if (params?.userId) {
    searchParams.set("userId", params.userId);
  }
  if (params?.postType) {
    searchParams.set("postType", params.postType);
  }
  if (params?.feedMode) {
    searchParams.set("feedMode", params.feedMode);
  }
  if (params?.tagKey) {
    searchParams.set("tagKey", params.tagKey);
  }
  if (params?.carId) {
    searchParams.set("carId", params.carId);
  }

  const response = await fetch(
    `${apiConfig.userApiBaseUrl}/showroom${
      searchParams.toString() ? `?${searchParams.toString()}` : ""
    }`
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to load showroom posts.");
  }

  return response.json();
}

export async function fetchMobileTrendingShowroomTags(params?: {
  limit?: number;
}): Promise<MobileShowroomTrendingTagResponse> {
  const searchParams = new URLSearchParams();
  if (params?.limit !== undefined) {
    searchParams.set("limit", String(params.limit));
  }

  const response = await fetch(
    `${apiConfig.userApiBaseUrl}/showroom/trending-tags${
      searchParams.toString() ? `?${searchParams.toString()}` : ""
    }`
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to load trending tags.");
  }

  return response.json();
}

export async function createMobileShowroomPost(
  payload: MobileCreateShowroomPostPayload
): Promise<MobileShowroomPost> {
  const response = await fetch(`${apiConfig.userApiBaseUrl}/showroom`, {
    method: "POST",
    headers: await getAuthorizedHeaders(),
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to create showroom post.");
  }

  return response.json();
}

export async function updateMobileShowroomPost(
  postId: string,
  payload: MobileCreateShowroomPostPayload
): Promise<MobileShowroomPost> {
  const response = await fetch(`${apiConfig.userApiBaseUrl}/showroom/${postId}`, {
    method: "PUT",
    headers: await getAuthorizedHeaders(),
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to update showroom post.");
  }

  return response.json();
}

export async function createMobileShowroomImageUpload(payload: {
  fileName: string;
  contentType: string;
}): Promise<MobileShowroomImageUploadResponse> {
  const response = await fetch(`${apiConfig.userApiBaseUrl}/showroom/images/upload`, {
    method: "POST",
    headers: await getAuthorizedHeaders(),
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to prepare image upload.");
  }

  return response.json();
}

export async function fetchMobileShowroomPost(
  postId: string
): Promise<MobileShowroomPost> {
  const response = await fetch(`${apiConfig.userApiBaseUrl}/showroom/${postId}`);

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to load showroom post.");
  }

  return response.json();
}

export async function fetchMobileShowroomComments(
  postId: string,
  params?: { limit?: number; offset?: number }
): Promise<MobileShowroomCommentListResponse> {
  const searchParams = new URLSearchParams();
  if (params?.limit !== undefined) {
    searchParams.set("limit", String(params.limit));
  }
  if (params?.offset !== undefined) {
    searchParams.set("offset", String(params.offset));
  }

  const response = await fetch(
    `${apiConfig.userApiBaseUrl}/showroom/${postId}/comments${
      searchParams.toString() ? `?${searchParams.toString()}` : ""
    }`
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to load comments.");
  }

  return response.json();
}

export async function fetchMobileShowroomViewerState(
  postId: string
): Promise<MobileShowroomViewerStateResponse> {
  const response = await fetch(`${apiConfig.userApiBaseUrl}/showroom/${postId}/viewer`, {
    headers: await getAuthorizedHeaders(),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to load viewer state.");
  }

  return response.json();
}

export async function likeMobileShowroomPost(
  postId: string
): Promise<{ viewerHasLiked: boolean; post: MobileShowroomPost }> {
  const response = await fetch(`${apiConfig.userApiBaseUrl}/showroom/${postId}/likes`, {
    method: "POST",
    headers: await getAuthorizedHeaders(),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to like this post.");
  }

  return response.json();
}

export async function unlikeMobileShowroomPost(
  postId: string
): Promise<{ viewerHasLiked: boolean; post: MobileShowroomPost }> {
  const response = await fetch(`${apiConfig.userApiBaseUrl}/showroom/${postId}/likes`, {
    method: "DELETE",
    headers: await getAuthorizedHeaders(),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to unlike this post.");
  }

  return response.json();
}

export async function createMobileShowroomComment(
  postId: string,
  content: string
): Promise<MobileShowroomComment> {
  const response = await fetch(`${apiConfig.userApiBaseUrl}/showroom/${postId}/comments`, {
    method: "POST",
    headers: await getAuthorizedHeaders(),
    body: JSON.stringify({ content }),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to post comment.");
  }

  return response.json();
}
