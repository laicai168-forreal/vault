export type ShowroomPostType = "display_only" | "selling";
export type ShowroomFeedMode = "recent" | "following" | "friends" | "hot_topics" | "popular";

export type ShowroomPendingImage = {
    objectKey: string;
    fileName: string;
    sortOrder: number;
    fileUrl?: string;
};

export type ShowroomSellingDetails = {
    quantity?:number; availableQuantity?:number;
    price: number;
    currency: string;
    condition?: string | null;
    location?: string | null;
    shippingSupported?: boolean;
    shipping_supported?: boolean;
    pickupSupported?: boolean; pickup_supported?: boolean;
    postalCode?:string|null; postal_code?:string|null; postal_prefix?:string|null; province?:string|null;
    sellingStatus?: "available" | "pending" | "sold" | "unavailable" | null;
    selling_status?: "available" | "pending" | "sold" | "unavailable" | null;
};

export type CreateShowroomImageUploadPayload = {
    fileName: string;
    contentType: string;
};

export type ShowroomImageUploadResponse = {
    uploadUrl: string;
    objectKey: string;
    fileUrl: string;
};

export type CreateShowroomPostPayload = {
    postType: ShowroomPostType;
    title: string;
    description: string;
    visibility: "public";
    tags: string[];
    carIds: string[];
    images: ShowroomPendingImage[];
    sellingDetails?: {
        quantity?:number;
        price: number;
        currency: string;
        condition?: string | null;
        location?: string | null;
        shippingSupported?: boolean;
        pickupSupported?: boolean; postalCode?:string|null; province?:string|null;
    } | null;
};

export type ShowroomCarSummary = {
    id: string;
    title?: string | null;
    brand?: string | null;
    originalId?: string | null;
    images?: Array<Record<string, any>> | null;
};

export type ShowroomPost = {
    id: string;
    post_type: ShowroomPostType;
    title: string;
    description: string;
    visibility: string;
    status: string;
    like_count: number;
    comment_count: number;
    image_count: number;
    created_at?: string | null;
    updated_at?: string | null;
    published_at?: string | null;
    author: {
        id: string;
        username?: string | null;
        profile_image_url?: string | null;
    };
    selling_details?: ShowroomSellingDetails | null;
    images: Array<{
        imageUrl: string;
        sortOrder: number;
    }>;
    tags: string[];
    cars: ShowroomCarSummary[];
};

export type ShowroomPostListResponse = {
    items: ShowroomPost[];
    total: number;
    limit: number;
    offset: number;
};

export type ShowroomComment = {
    id: string;
    post_id: string;
    content: string;
    created_at?: string | null;
    updated_at?: string | null;
    author: {
        id: string;
        username?: string | null;
        profile_image_url?: string | null;
    };
};

export type ShowroomCommentListResponse = {
    items: ShowroomComment[];
    total: number;
    limit: number;
    offset: number;
};

export type ShowroomViewerStateResponse = {
    viewerHasLiked: boolean;
};

export type ShowroomSaleTransaction = {
    id: string;
    post_id: string;
    seller_user_id: string;
    buyer: {
        id: string;
        username?: string | null;
        profile_image_url?: string | null;
    };
    created_at?: string | null;
    updated_at?: string | null;
};

export type ShowroomSaleCandidate = {
    userId: string;
    username?: string | null;
    profileImageUrl?: string | null;
    blocking?: boolean;
    blockedBy?: boolean;
};

export type ShowroomSaleCandidateResponse = {
    items: ShowroomSaleCandidate[];
    transaction: ShowroomSaleTransaction | null;
};

export type ShowroomTrendingTag = {
    tagKey: string;
    displayName: string;
    postCount: number;
};

export type ShowroomTrendingTagResponse = {
    items: ShowroomTrendingTag[];
    limit: number;
};

export type ShowroomReportResponse = {
    id: string;
    status: string;
    reason: string;
    details?: string | null;
    createdAt?: string | null;
};
