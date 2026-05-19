const trimTrailingSlash = (value: string) => value.replace(/\/+$/, "");

export const apiConfig = {
  userApiBaseUrl: trimTrailingSlash(
    "https://29367920u8.execute-api.us-east-1.amazonaws.com"
  ),
};
