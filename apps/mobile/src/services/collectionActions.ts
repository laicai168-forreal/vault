import { apiConfig } from "../config/api";
import { readStoredSession } from "./sessionStorage";

async function requestWithSession(
  input: string,
  init: RequestInit = {}
): Promise<Response> {
  const session = await readStoredSession();

  return fetch(input, {
    ...init,
    headers: {
      "Content-Type": "application/json",
      ...(session?.idToken
        ? {
            Authorization: `Bearer ${session.idToken}`,
          }
        : {}),
      ...(init.headers || {}),
    },
  });
}

export async function addCarToCollection(carId: string) {
  const response = await requestWithSession(
    `${apiConfig.userApiBaseUrl}/collections`,
    {
      method: "POST",
      body: JSON.stringify({
        items: [{ carId, count: 1 }],
      }),
    }
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to add this car to your collection.");
  }

  return response.json();
}

export async function removeCarFromCollection(carId: string) {
  const searchParams = new URLSearchParams();
  searchParams.set("carId", carId);
  searchParams.set("deleteAll", "true");

  const response = await requestWithSession(
    `${apiConfig.userApiBaseUrl}/collections?${searchParams.toString()}`,
    {
      method: "DELETE",
    }
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to remove this car from your collection.");
  }

  return response.json();
}

export async function likeCar(carId: string) {
  const response = await requestWithSession(`${apiConfig.userApiBaseUrl}/likes`, {
    method: "POST",
    body: JSON.stringify({ carId }),
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to like this car.");
  }

  return response.json();
}

export async function dislikeCar(carId: string) {
  const searchParams = new URLSearchParams();
  searchParams.set("carId", carId);

  const response = await requestWithSession(
    `${apiConfig.userApiBaseUrl}/likes?${searchParams.toString()}`,
    {
      method: "DELETE",
    }
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to remove this like.");
  }

  return response.json();
}
