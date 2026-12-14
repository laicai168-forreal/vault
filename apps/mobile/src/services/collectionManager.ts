import { apiConfig } from "../config/api";
import {
  MobileCollectionByCarResponse,
  MobileCollectionEntry,
  MobileCollectionMetadataResponse,
} from "../types/collection";
import { apiJson } from "./apiClient";

type CollectionMutationResponse = {
  message: string;
  data: {
    created: Array<{ id: string; carId: string }>;
    updated: Array<{ id: string; carId: string }>;
  };
};

export async function fetchMobileCollectionMetadata(): Promise<MobileCollectionMetadataResponse> {
  return apiJson<MobileCollectionMetadataResponse>(
    `${apiConfig.userApiBaseUrl}/collections?metadata=true`,
    {
      auth: "required",
      fallbackMessage: "Failed to load collection metadata.",
    }
  );
}

export async function fetchMobileCollectionByCar(
  carId: string
): Promise<MobileCollectionByCarResponse> {
  return apiJson<MobileCollectionByCarResponse>(
    `${apiConfig.userApiBaseUrl}/collections?carId=${encodeURIComponent(carId)}`,
    {
      auth: "required",
      fallbackMessage: "Failed to load collection details.",
    }
  );
}

export async function upsertMobileCollectionEntries(
  items: MobileCollectionEntry[]
): Promise<CollectionMutationResponse> {
  return apiJson<CollectionMutationResponse>(`${apiConfig.userApiBaseUrl}/collections`, {
    auth: "required",
    fallbackMessage: "Failed to save collection changes.",
    method: "POST",
    body: JSON.stringify({ items }),
  });
}

export async function deleteMobileCollectionEntry(carId: string, itemId: string) {
  const searchParams = new URLSearchParams();
  searchParams.set("carId", carId);
  searchParams.set("itemId", itemId);

  return apiJson<unknown>(
    `${apiConfig.userApiBaseUrl}/collections?${searchParams.toString()}`,
    {
      auth: "required",
      fallbackMessage: "Failed to delete this collection entry.",
      method: "DELETE",
    }
  );
}
