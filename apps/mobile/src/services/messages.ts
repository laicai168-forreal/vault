import { apiConfig } from "../config/api";
import {
  MobileDirectConversationListResponse,
  MobileDirectConversationResponse,
  MobileMessageSocketTicketResponse,
} from "../types/user";
import { apiFetch, apiJson } from "./apiClient";

export async function fetchMobileConversations(): Promise<MobileDirectConversationListResponse> {
  return apiJson<MobileDirectConversationListResponse>(
    `${apiConfig.userApiBaseUrl}/users/messages/direct`,
    { auth: "required", fallbackMessage: "Failed to load messages." }
  );
}

export async function createMobileMessageSocketTicket(): Promise<MobileMessageSocketTicketResponse> {
  return apiJson<MobileMessageSocketTicketResponse>(
    `${apiConfig.userApiBaseUrl}/users/messages/socket-ticket`,
    {
      auth: "required",
      fallbackMessage: "Failed to open realtime messaging.",
      method: "POST",
    }
  );
}

export async function fetchMobileDirectConversation(
  userId: string,
  params?: { limit?: number; before?: string }
): Promise<MobileDirectConversationResponse> {
  const searchParams = new URLSearchParams();
  if (params?.limit !== undefined) searchParams.set("limit", String(params.limit));
  if (params?.before) searchParams.set("before", params.before);

  return apiJson<MobileDirectConversationResponse>(
    `${apiConfig.userApiBaseUrl}/users/messages/direct/${userId}${
      searchParams.toString() ? `?${searchParams.toString()}` : ""
    }`,
    { auth: "required", fallbackMessage: "Failed to load this conversation." }
  );
}

export async function fetchMobileShowroomConversation(
  postId: string,
  userId: string,
  params?: { limit?: number; before?: string; orderId?: string }
): Promise<MobileDirectConversationResponse> {
  const searchParams = new URLSearchParams();
  if (params?.orderId) searchParams.set("orderId", params.orderId);
  if (params?.limit !== undefined) searchParams.set("limit", String(params.limit));
  if (params?.before) searchParams.set("before", params.before);

  return apiJson<MobileDirectConversationResponse>(
    `${apiConfig.userApiBaseUrl}/users/messages/showroom/${postId}/${userId}${
      searchParams.toString() ? `?${searchParams.toString()}` : ""
    }`,
    {
      auth: "required",
      fallbackMessage: "Failed to load this transaction conversation.",
    }
  );
}

export async function sendMobileDirectMessage(
  userId: string,
  text: string
): Promise<MobileDirectConversationResponse> {
  return apiJson<MobileDirectConversationResponse>(
    `${apiConfig.userApiBaseUrl}/users/messages/direct/${userId}`,
    {
      auth: "required",
      fallbackMessage: "Failed to send this message.",
      method: "POST",
      body: JSON.stringify({ text }),
    }
  );
}

export async function sendMobileShowroomMessage(
  postId: string,
  userId: string,
  text: string,
  orderId?: string
): Promise<MobileDirectConversationResponse> {
  return apiJson<MobileDirectConversationResponse>(
    `${apiConfig.userApiBaseUrl}/users/messages/showroom/${postId}/${userId}`,
    {
      auth: "required",
      fallbackMessage: "Failed to send this transaction message.",
      method: "POST",
      body: JSON.stringify({ text, orderId }),
    }
  );
}

export async function markMobileDirectConversationRead(userId: string) {
  await apiFetch(`${apiConfig.userApiBaseUrl}/users/messages/direct/${userId}/read`, {
    auth: "required",
    fallbackMessage: "Failed to mark conversation as read.",
    method: "POST",
  });
}

export async function markMobileShowroomConversationRead(postId: string, userId: string, orderId?: string) {
  await apiFetch(
    `${apiConfig.userApiBaseUrl}/users/messages/showroom/${postId}/${userId}/read${orderId ? `?orderId=${encodeURIComponent(orderId)}` : ""}`,
    {
      auth: "required",
      fallbackMessage: "Failed to mark transaction conversation as read.",
      method: "POST",
    }
  );
}

export async function updateMobileShowroomConversationStatus(
  postId: string,
  userId: string,
  transactionStatus: "available" | "pending" | "sold"
): Promise<MobileDirectConversationResponse> {
  return apiJson<MobileDirectConversationResponse>(
    `${apiConfig.userApiBaseUrl}/users/messages/showroom/${postId}/${userId}/status`,
    {
      auth: "required",
      fallbackMessage: "Failed to update transaction status.",
      method: "POST",
      body: JSON.stringify({ transactionStatus }),
    }
  );
}

export async function createMobileShowroomTransactionReview(
  postId: string,
  userId: string,
  payload: { rating: number; comment: string }
): Promise<MobileDirectConversationResponse> {
  return apiJson<MobileDirectConversationResponse>(
    `${apiConfig.userApiBaseUrl}/users/messages/showroom/${postId}/${userId}/review`,
    {
      auth: "required",
      fallbackMessage: "Failed to submit this review.",
      method: "POST",
      body: JSON.stringify(payload),
    }
  );
}
