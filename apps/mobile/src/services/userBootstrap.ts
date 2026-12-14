import { apiConfig } from "../config/api";
import { apiJson } from "./apiClient";

export async function bootstrapCurrentUser(idToken: string) {
  return apiJson<unknown>(`${apiConfig.userApiBaseUrl}/users`, {
    auth: "provided",
    tokenOverride: idToken,
    fallbackMessage: "Failed to create or load current user.",
    method: "POST",
  });
}
