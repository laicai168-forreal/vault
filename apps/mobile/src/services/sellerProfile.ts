import { apiConfig } from "../config/api";
import { apiJson } from "./apiClient";
export type MobileSellerProfile = {
  canManage: boolean;
  enabled: boolean;
  country: "CA";
  province: string;
  postalCode: string;
};
export function fetchMobileSellerProfile() {
  return apiJson<MobileSellerProfile>(
    `${apiConfig.userApiBaseUrl}/commerce/seller-profile`,
    {
      auth: "required",
      fallbackMessage: "Could not load your seller defaults.",
    },
  );
}
export function saveMobileSellerProfile(body: {
  enabled: boolean;
  country: "CA";
  province: string;
  postalCode: string;
}) {
  return apiJson<MobileSellerProfile>(
    `${apiConfig.userApiBaseUrl}/commerce/seller-profile`,
    {
      auth: "required",
      method: "PUT",
      body: JSON.stringify(body),
      fallbackMessage: "Could not save your seller defaults.",
    },
  );
}
