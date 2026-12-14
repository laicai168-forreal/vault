import axios from "axios";

import { applyAuthInterceptors } from "./applyAuthInterceptors";
import { apiConfig } from "./config";
import { getBearerAuthHeaders } from "./authHeaders";
import {
    CreateShowroomImageUploadPayload,
    CreateShowroomPostPayload,
    ShowroomComment,
    ShowroomFeedMode,
    ShowroomCommentListResponse,
    ShowroomImageUploadResponse,
    ShowroomPost,
    ShowroomPostListResponse,
    ShowroomReportResponse,
    ShowroomSaleCandidateResponse,
    ShowroomTrendingTagResponse,
    ShowroomViewerStateResponse,
} from "../types/Showroom";

const api = axios.create({
    baseURL: apiConfig.userApiBaseUrl,
    headers: {
        "Content-Type": "application/json",
    },
});

applyAuthInterceptors(api);

export const listShowroomPosts = async (params?: {
    limit?: number;
    offset?: number;
    userId?: string;
    postType?: "display_only" | "selling";
    feedMode?: "recent" | "hot_topics" | "popular";
    tagKey?: string;
    carId?: string;
    keyword?: string;
    sellerQuery?: string;
    minPrice?: number;
    maxPrice?: number;
    shippingSupported?: boolean;
    sellingStatus?: "available" | "pending" | "sold" | "unavailable";
}): Promise<ShowroomPostListResponse> => {
    const response = await api.get("/showroom", { params });
    return response.data;
};

export const listShowroomFeed = async (
    feedMode: ShowroomFeedMode,
    params?: {
        limit?: number;
        offset?: number;
        postType?: "display_only" | "selling";
        tagKey?: string;
        carId?: string;
        keyword?: string;
        sellerQuery?: string;
        minPrice?: number;
        maxPrice?: number;
        shippingSupported?: boolean;
        sellingStatus?: "available" | "pending" | "sold" | "unavailable";
    },
): Promise<ShowroomPostListResponse> => {
    const response = await api.get(`/showroom/feed/${feedMode}`, { params });
    return response.data;
};

export const listTrendingShowroomTags = async (params?: {
    limit?: number;
}): Promise<ShowroomTrendingTagResponse> => {
    const response = await api.get("/showroom/trending-tags", { params });
    return response.data;
};

export const getShowroomPost = async (postId: string): Promise<ShowroomPost> => {
    const response = await api.get(`/showroom/${postId}`);
    return response.data;
};

export const createShowroomImageUpload = async (
    payload: CreateShowroomImageUploadPayload,
    idToken?: string,
): Promise<ShowroomImageUploadResponse> => {
    const response = await api.post("/showroom/images/upload", payload, {
        headers: getBearerAuthHeaders(idToken),
    });
    return response.data;
};

export const createShowroomPost = async (
    payload: CreateShowroomPostPayload,
    idToken?: string,
): Promise<ShowroomPost> => {
    const response = await api.post("/showroom", payload, {
        headers: getBearerAuthHeaders(idToken),
    });
    return response.data;
};

export const updateShowroomPost = async (
    postId: string,
    payload: CreateShowroomPostPayload,
    idToken?: string,
): Promise<ShowroomPost> => {
    const response = await api.put(`/showroom/${postId}`, payload, {
        headers: getBearerAuthHeaders(idToken),
    });
    return response.data;
};

export const updateShowroomSellingStatus = async (
    postId: string,
    payload: { sellingStatus: "available" | "pending" | "sold" | "unavailable" },
    idToken?: string,
): Promise<ShowroomPost> => {
    const response = await api.post(`/showroom/${postId}/selling-status`, payload, {
        headers: getBearerAuthHeaders(idToken),
    });
    return response.data;
};

export const listShowroomSaleCandidates = async (
    postId: string,
    idToken?: string,
): Promise<ShowroomSaleCandidateResponse> => {
    const response = await api.post(`/showroom/${postId}/sale-candidates`, undefined, {
        headers: getBearerAuthHeaders(idToken),
    });
    return response.data;
};

export const confirmShowroomSaleBuyer = async (
    postId: string,
    payload: { buyerUserId: string },
    idToken?: string,
): Promise<{ transaction: ShowroomSaleCandidateResponse["transaction"] }> => {
    const response = await api.post(`/showroom/${postId}/sale-transaction`, payload, {
        headers: getBearerAuthHeaders(idToken),
    });
    return response.data;
};

export const listShowroomComments = async (
    postId: string,
    params?: { limit?: number; offset?: number },
): Promise<ShowroomCommentListResponse> => {
    const response = await api.get(`/showroom/${postId}/comments`, { params });
    return response.data;
};

export const getShowroomViewerState = async (
    postId: string,
    idToken?: string,
): Promise<ShowroomViewerStateResponse> => {
    const response = await api.get(`/showroom/${postId}/viewer`, {
        headers: getBearerAuthHeaders(idToken),
    });
    return response.data;
};

export const createShowroomComment = async (
    postId: string,
    payload: { content: string },
    idToken?: string,
): Promise<ShowroomComment> => {
    const response = await api.post(`/showroom/${postId}/comments`, payload, {
        headers: getBearerAuthHeaders(idToken),
    });
    return response.data;
};

export const deleteShowroomComment = async (
    commentId: string,
    idToken?: string,
): Promise<{ message: string }> => {
    const response = await api.delete(`/showroom/comments/${commentId}`, {
        headers: getBearerAuthHeaders(idToken),
    });
    return response.data;
};

export const likeShowroomPost = async (
    postId: string,
    idToken?: string,
): Promise<{ viewerHasLiked: boolean; post: ShowroomPost }> => {
    const response = await api.post(`/showroom/${postId}/likes`, undefined, {
        headers: getBearerAuthHeaders(idToken),
    });
    return response.data;
};

export const unlikeShowroomPost = async (
    postId: string,
    idToken?: string,
): Promise<{ viewerHasLiked: boolean; post: ShowroomPost }> => {
    const response = await api.delete(`/showroom/${postId}/likes`, {
        headers: getBearerAuthHeaders(idToken),
    });
    return response.data;
};

export const deleteShowroomPost = async (
    postId: string,
    idToken?: string,
): Promise<{ message: string }> => {
    const response = await api.delete(`/showroom/${postId}`, {
        headers: getBearerAuthHeaders(idToken),
    });
    return response.data;
};

export const reportShowroomPost = async (
    postId: string,
    payload: { reason: string; details?: string },
    idToken?: string,
): Promise<ShowroomReportResponse> => {
    const response = await api.post(`/showroom/${postId}/reports`, payload, {
        headers: getBearerAuthHeaders(idToken),
    });
    return response.data;
};

export const reportShowroomComment = async (
    commentId: string,
    payload: { reason: string; details?: string },
    idToken?: string,
): Promise<ShowroomReportResponse> => {
    const response = await api.post(`/showroom/comments/${commentId}/reports`, payload, {
        headers: getBearerAuthHeaders(idToken),
    });
    return response.data;
};

export async function getListingOrigin(id:string):Promise<{country:"CA";province:string;postalCode:string}>{return (await api.get(`/showroom/${id}/selling-origin`)).data;}

export const listSavedSellingPosts = async (params?: {limit?: number; offset?: number; postIds?: string}): Promise<ShowroomPostListResponse> => {
    const response = await api.get('/showroom/saved/selling', {params});
    return response.data;
};
