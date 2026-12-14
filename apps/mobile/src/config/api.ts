const trimTrailingSlash = (value: string) => value.replace(/\/+$/, "");

export const apiConfig = {
  userApiBaseUrl: trimTrailingSlash(
    process.env.EXPO_PUBLIC_API_BASE_URL || "https://api.garajoy.com"
  ),
};
