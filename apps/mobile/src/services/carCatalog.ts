import { apiConfig } from "../config/api";
import { readStoredSession } from "../services/sessionStorage";
import { MobileBrand, MobileCarDetail, MobileCarsResponse } from "../types/car";

type FetchMobileCarsParams = {
  limit?: number;
  offset?: number;
  keyword?: string;
  brandId?: string;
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
