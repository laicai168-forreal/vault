import {sessionId, trackEvent} from "../observability/events";
import { AxiosError, AxiosInstance, InternalAxiosRequestConfig } from "axios";
import { getBearerAuthHeaders } from "./authHeaders";

type RetryableRequestConfig = InternalAxiosRequestConfig & {
    _retryAfterRefresh?: boolean;
};

let refreshInFlight: Promise<string | undefined> | null = null;

const refreshIdToken = async (): Promise<string | undefined> => {
    if (!refreshInFlight) {
        refreshInFlight = (async () => {
            const { store } = await import("../store/store");
            const { refreshToken } = await import("../store/auth/authSlice");
            const action = await store.dispatch(refreshToken());

            if (!refreshToken.fulfilled.match(action)) {
                return undefined;
            }

            return action.payload?.idToken;
        })().finally(() => {
            refreshInFlight = null;
        });
    }

    return refreshInFlight;
};

export const applyAuthInterceptors = (api: AxiosInstance) => {
    api.interceptors.request.use((config) => {
        config.headers["X-Garajoy-Session"] = sessionId();
        const authHeaders = getBearerAuthHeaders();

        if (authHeaders.Authorization) {
            config.headers = config.headers ?? {};
            config.headers.Authorization = authHeaders.Authorization;
        }

        return config;
    });

    api.interceptors.response.use(
        (response) => response,
        async (error: AxiosError) => {
            if (!error.response) trackEvent("error", "API request failed without a response", error.stack || "");
            const status = error.response?.status;
            const originalRequest = error.config as RetryableRequestConfig | undefined;

            if (status !== 401 || !originalRequest || originalRequest._retryAfterRefresh) {
                return Promise.reject(error);
            }

            const refreshedIdToken = await refreshIdToken();
            if (!refreshedIdToken) {
                return Promise.reject(error);
            }

            originalRequest._retryAfterRefresh = true;
            originalRequest.headers = originalRequest.headers ?? {};
            originalRequest.headers.Authorization = `Bearer ${refreshedIdToken}`;

            return api.request(originalRequest);
        }
    );
};
