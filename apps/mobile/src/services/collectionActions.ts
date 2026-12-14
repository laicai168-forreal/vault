import { apiConfig } from "../config/api";
import { apiJson } from "./apiClient";

export async function addCarToCollection(carId: string) {
  return apiJson<unknown>(`${apiConfig.userApiBaseUrl}/collections`, {
    auth: "required",
    fallbackMessage: "Failed to add this car to your collection.",
    method: "POST",
    body: JSON.stringify({ items: [{ carId, count: 1 }] }),
  });
}

export async function removeCarFromCollection(carId: string) {
  const searchParams = new URLSearchParams();
  searchParams.set("carId", carId);
  searchParams.set("deleteAll", "true");

  return apiJson<unknown>(
    `${apiConfig.userApiBaseUrl}/collections?${searchParams.toString()}`,
    {
      auth: "required",
      fallbackMessage: "Failed to remove this car from your collection.",
      method: "DELETE",
    }
  );
}

export async function likeCar(carId: string) {
  return apiJson<unknown>(`${apiConfig.userApiBaseUrl}/likes`, {
    auth: "required",
    fallbackMessage: "Failed to like this car.",
    method: "POST",
    body: JSON.stringify({ carId }),
  });
}

export async function dislikeCar(carId: string) {
  const searchParams = new URLSearchParams();
  searchParams.set("carId", carId);

  return apiJson<unknown>(
    `${apiConfig.userApiBaseUrl}/likes?${searchParams.toString()}`,
    {
      auth: "required",
      fallbackMessage: "Failed to remove this like.",
      method: "DELETE",
    }
  );
}
