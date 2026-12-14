const trimTrailingSlash = (value: string) => value.replace(/\/+$/, '');

const getApiBaseUrl = (envValue: string | undefined, fallback: string) =>
    trimTrailingSlash(envValue || fallback);

const portableApiBaseUrl = getApiBaseUrl(
    process.env.REACT_APP_API_BASE_URL,
    'https://api.garajoy.com'
);

export const apiConfig = {
    commerceApiBaseUrl: getApiBaseUrl(
        process.env.REACT_APP_COMMERCE_API_BASE_URL,
        process.env.REACT_APP_USER_API_BASE_URL || process.env.REACT_APP_COLLECTION_API_BASE_URL || portableApiBaseUrl
    ),
    collectionApiBaseUrl: getApiBaseUrl(
        process.env.REACT_APP_COLLECTION_API_BASE_URL,
        portableApiBaseUrl
    ),
    userApiBaseUrl: getApiBaseUrl(
        process.env.REACT_APP_USER_API_BASE_URL,
        process.env.REACT_APP_COLLECTION_API_BASE_URL || portableApiBaseUrl
    ),
    additionalDataApiBaseUrl: getApiBaseUrl(
        process.env.REACT_APP_ADDITIONAL_DATA_API_BASE_URL,
        portableApiBaseUrl
    ),
    crawlerApiBaseUrl: getApiBaseUrl(
        process.env.REACT_APP_CRAWLER_API_BASE_URL,
        portableApiBaseUrl
    ),
    logApiBaseUrl: getApiBaseUrl(
        process.env.REACT_APP_LOG_API_BASE_URL,
        portableApiBaseUrl
    ),
};
