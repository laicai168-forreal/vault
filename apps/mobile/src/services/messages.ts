import { apiConfig } from "../config/api";
import {
  MobileDirectConversationListResponse,
  MobileDirectConversationResponse,
  MobileMessageSocketTicketResponse,
} from "../types/user";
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

export async function fetchMobileConversations(): Promise<MobileDirectConversationListResponse> {
  const response = await fetch(`${apiConfig.userApiBaseUrl}/users/messages/direct`, {
    headers: await getAuthorizedHeaders(),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to load messages.");
  }

  return response.json();
}

export async function createMobileMessageSocketTicket(): Promise<MobileMessageSocketTicketResponse> {
  const response = await fetch(`${apiConfig.userApiBaseUrl}/users/messages/socket-ticket`, {
    method: "POST",
    headers: await getAuthorizedHeaders(),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to open realtime messaging.");
  }

  return response.json();
}

export async function fetchMobileDirectConversation(
  userId: string,
  params?: { limit?: number; before?: string }
): Promise<MobileDirectConversationResponse> {
  const searchParams = new URLSearchParams();
  if (params?.limit !== undefined) {
    searchParams.set("limit", String(params.limit));
  }
  if (params?.before) {
    searchParams.set("before", params.before);
  }

  const response = await fetch(
    `${apiConfig.userApiBaseUrl}/users/messages/direct/${userId}${
      searchParams.toString() ? `?${searchParams.toString()}` : ""
    }`,
    {
      headers: await getAuthorizedHeaders(),
    }
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to load this conversation.");
  }

  return response.json();
}

export async function fetchMobileShowroomConversation(
  postId: string,
  userId: string,
  params?: { limit?: number; before?: string }
): Promise<MobileDirectConversationResponse> {
  const searchParams = new URLSearchParams();
  if (params?.limit !== undefined) {
    searchParams.set("limit", String(params.limit));
  }
  if (params?.before) {
    searchParams.set("before", params.before);
  }

  const response = await fetch(
    `${apiConfig.userApiBaseUrl}/users/messages/showroom/${postId}/${userId}${
      searchParams.toString() ? `?${searchParams.toString()}` : ""
    }`,
    {
      headers: await getAuthorizedHeaders(),
    }
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to load this transaction conversation.");
  }

  return response.json();
}

export async function sendMobileDirectMessage(
  userId: string,
  text: string
): Promise<MobileDirectConversationResponse> {
  const response = await fetch(`${apiConfig.userApiBaseUrl}/users/messages/direct/${userId}`, {
    method: "POST",
    headers: await getAuthorizedHeaders(),
    body: JSON.stringify({ text }),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to send this message.");
  }

  return response.json();
}

export async function sendMobileShowroomMessage(
  postId: string,
  userId: string,
  text: string
): Promise<MobileDirectConversationResponse> {
  const response = await fetch(
    `${apiConfig.userApiBaseUrl}/users/messages/showroom/${postId}/${userId}`,
    {
      method: "POST",
      headers: await getAuthorizedHeaders(),
      body: JSON.stringify({ text }),
    }
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to send this transaction message.");
  }

  return response.json();
}

export async function markMobileDirectConversationRead(userId: string) {
  const response = await fetch(
    `${apiConfig.userApiBaseUrl}/users/messages/direct/${userId}/read`,
    {
      method: "POST",
      headers: await getAuthorizedHeaders(),
    }
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to mark conversation as read.");
  }
}

export async function markMobileShowroomConversationRead(postId: string, userId: string) {
  const response = await fetch(
    `${apiConfig.userApiBaseUrl}/users/messages/showroom/${postId}/${userId}/read`,
    {
      method: "POST",
      headers: await getAuthorizedHeaders(),
    }
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to mark transaction conversation as read.");
  }
}

export async function updateMobileShowroomConversationStatus(
  postId: string,
  userId: string,
  transactionStatus: "available" | "pending" | "sold"
): Promise<MobileDirectConversationResponse> {
  const response = await fetch(
    `${apiConfig.userApiBaseUrl}/users/messages/showroom/${postId}/${userId}/status`,
    {
      method: "POST",
      headers: await getAuthorizedHeaders(),
      body: JSON.stringify({ transactionStatus }),
    }
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to update transaction status.");
  }

  return response.json();
}

export async function createMobileShowroomTransactionReview(
  postId: string,
  userId: string,
  payload: { rating: number; comment: string }
): Promise<MobileDirectConversationResponse> {
  const response = await fetch(
    `${apiConfig.userApiBaseUrl}/users/messages/showroom/${postId}/${userId}/review`,
    {
      method: "POST",
      headers: await getAuthorizedHeaders(),
      body: JSON.stringify(payload),
    }
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to submit this review.");
  }

  return response.json();
}
