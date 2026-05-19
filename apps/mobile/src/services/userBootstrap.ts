import { apiConfig } from "../config/api";

export async function bootstrapCurrentUser(idToken: string) {
  const response = await fetch(`${apiConfig.userApiBaseUrl}/users`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${idToken}`,
    },
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to create or load current user.");
  }

  return response.json();
}
