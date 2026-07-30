import { apiConfig } from "../config/api";
import { readStoredSession } from "../services/sessionStorage";
import {
  MobileBrand,
  MobileCar,
  MobileCarDetail,
  MobileCarsResponse,
  MobileLikedCarsResponse,
} from "../types/car";

type FetchMobileCarsParams = {
  limit?: number;
  offset?: number;
  keyword?: string;
  brandId?: string;
};

type MobileCollectionListResponse = {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  query?: string | null;
  items: Array<{
    carId: string;
    title?: string | null;
    brand?: string | null;
    originalId?: string | null;
    images?: Array<{
      s3_url?: string | null;
      original_url?: string | null;
    }> | null;
    totalCount?: number | null;
    batchCount?: number | null;
    latestAdded?: string | null;
  }>;
};

const CAR_CDN_BASE_URL = "https://d1iyu83jkaexuj.cloudfront.net";

const buildSizedUrl = (path: string, width?: number) =>
  `${CAR_CDN_BASE_URL}/${path}${width ? `?width=${width}` : ""}`;

export const getMobileCarImageUrl = (s3Url?: string | null, width?: number) => {
  if (!s3Url) {
    return undefined;
  }

  try {
    const parsed = new URL(s3Url);
    const objectKey = parsed.pathname.replace(/^\/+/, "");
    if (!objectKey) {
      return undefined;
    }
    return buildSizedUrl(objectKey, width);
  } catch {
    const objectKey = s3Url.replace(/^\/+/, "");
    if (!objectKey) {
      return undefined;
    }
    return buildSizedUrl(objectKey, width);
  }
};

export async function fetchMobileCars(
  params: FetchMobileCarsParams = {}
): Promise<MobileCarsResponse> {
  const session = await readStoredSession();
  const searchParams = new URLSearchParams();
  searchParams.set("limit", String(params.limit ?? 20));
  searchParams.set("offset", String(params.offset ?? 0));

  if (params.keyword?.trim()) {
    searchParams.set("keyword", params.keyword.trim());
  }

  if (params.brandId?.trim()) {
    searchParams.set("bid", params.brandId.trim());
  }

  const response = await fetch(
    `${apiConfig.userApiBaseUrl}/cars?${searchParams.toString()}`,
    {
      headers: session?.idToken
        ? {
            Authorization: `Bearer ${session.idToken}`,
          }
        : undefined,
    }
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to load cars.");
  }

  return response.json();
}

export async function fetchMobileOwnedCars(
  params: {
    page?: number;
    pageSize?: number;
    keyword?: string;
    brandName?: string;
  } = {}
): Promise<MobileCarsResponse> {
  const session = await readStoredSession();
  const targetPage = Math.max(params.page ?? 1, 1);
  const targetPageSize = Math.max(params.pageSize ?? 20, 1);
  const keyword = params.keyword?.trim() || undefined;
  const brandName = params.brandName?.trim().toLowerCase() || undefined;

  const matchedItems: MobileCar[] = [];
  let sourcePage = 1;
  let totalSourcePages = 1;

  do {
    const searchParams = new URLSearchParams();
    searchParams.set("page", String(sourcePage));
    searchParams.set("pageSize", "50");

    if (keyword) {
      searchParams.set("q", keyword);
    }

    const response = await fetch(
      `${apiConfig.userApiBaseUrl}/collections?${searchParams.toString()}`,
      {
        headers: session?.idToken
          ? {
              Authorization: `Bearer ${session.idToken}`,
            }
          : undefined,
      }
    );

    if (!response.ok) {
      const detail = await response.text();
      throw new Error(detail || "Failed to load owned cars.");
    }

    const payload: MobileCollectionListResponse = await response.json();
    totalSourcePages = payload.totalPages || 1;

    for (const item of payload.items || []) {
      if (
        brandName &&
        (item.brand || "").trim().toLowerCase() !== brandName
      ) {
        continue;
      }

      matchedItems.push({
        id: item.carId,
        title: item.title || "Untitled car",
        original_id: item.originalId ?? null,
        brand: item.brand ?? null,
        images: item.images || [],
        own: true,
        liked: false,
      });
    }

    sourcePage += 1;
  } while (sourcePage <= totalSourcePages);

  const totalItems = matchedItems.length;
  const totalPages = Math.ceil(totalItems / targetPageSize);
  const start = (targetPage - 1) * targetPageSize;

  return {
    items: matchedItems.slice(start, start + targetPageSize),
    total: totalItems,
    pages: totalPages,
  };
}

export async function fetchMobileBrands(): Promise<MobileBrand[]> {
  const session = await readStoredSession();

  const response = await fetch(`${apiConfig.userApiBaseUrl}/brands`, {
    headers: session?.idToken
      ? {
          Authorization: `Bearer ${session.idToken}`,
        }
      : undefined,
  });

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to load brands.");
  }

  return response.json();
}

export async function fetchMobileCarDetail(
  carId: string
): Promise<MobileCarDetail> {
  const session = await readStoredSession();
  const searchParams = new URLSearchParams();
  searchParams.set("cid", carId);

  const response = await fetch(
    `${apiConfig.userApiBaseUrl}/cars?${searchParams.toString()}`,
    {
      headers: session?.idToken
        ? {
            Authorization: `Bearer ${session.idToken}`,
          }
        : undefined,
    }
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to load car details.");
  }

  return response.json();
}

export async function fetchMobileLikedCars(params: {
  page?: number;
  pageSize?: number;
  keyword?: string;
} = {}): Promise<MobileLikedCarsResponse> {
  const session = await readStoredSession();
  const searchParams = new URLSearchParams();
  searchParams.set("page", String(params.page ?? 1));
  searchParams.set("pageSize", String(params.pageSize ?? 20));

  if (params.keyword?.trim()) {
    searchParams.set("q", params.keyword.trim());
  }

  const response = await fetch(
    `${apiConfig.userApiBaseUrl}/likes?${searchParams.toString()}`,
    {
      headers: session?.idToken
        ? {
            Authorization: `Bearer ${session.idToken}`,
          }
        : undefined,
    }
  );

  if (!response.ok) {
    const detail = await response.text();
    throw new Error(detail || "Failed to load liked cars.");
  }

  return response.json();
}
