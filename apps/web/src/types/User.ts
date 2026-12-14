export type UserProfile = {
    id?: string;
    username?: string;
    role?: 'customer' | 'admin' | null;
    email?: string | null;
    phoneNumber?: string | null;
    bio?: string | null;
    address?: string | null;
    age?: number | null;
    profileImageUrl?: string | null;
    messageNotificationsMuted?: boolean;
};

export type UpdateUserProfilePayload = {
    username?: string | null;
    bio?: string | null;
    address?: string | null;
    age?: number | null;
    profileImageUrl?: string | null;
    pendingProfileImageKey?: string | null;
    messageNotificationsMuted?: boolean | null;
};

export type CreateProfileImageUploadPayload = {
    fileName: string;
    contentType: string;
};

export type ProfileImageUploadResponse = {
    uploadUrl: string;
    objectKey: string;
    fileUrl: string;
};

export type PublicUserCollectionSummary = {
    carId: string;
    title?: string | null;
    brand?: string | null;
    originalId?: string | null;
    images?: Array<Record<string, any>> | null;
    totalCount?: number | null;
    batchCount?: number | null;
    latestAdded?: string | null;
};

export type PublicUserProfileResponse = {
    user: {
        id: string;
        username?: string | null;
        bio?: string | null;
        profile_image_url?: string | null;
        created_at?: string | null;
    };
    stats: {
        followersCount: number;
        followingCount: number;
        collectionsCount: number;
    };
    collections: {
        items: PublicUserCollectionSummary[];
        total: number;
        limit: number;
        offset: number;
    };
    reviews?: {
        summary: {
            totalReviews: number;
            averageRating?: number | null;
        };
        items: Array<{
            id: string;
            showroom_post_id: string;
            rating: number;
            comment: string;
            created_at?: string | null;
            reviewer: {
                id: string;
                username?: string | null;
                profile_image_url?: string | null;
            };
            reviewee: {
                id: string;
                username?: string | null;
                profile_image_url?: string | null;
            };
            showroom_post: {
                id: string;
                title?: string | null;
            };
        }>;
    };
};

export type PublicUserReviewItem = NonNullable<PublicUserProfileResponse["reviews"]>["items"][number];

export type PublicUserReviewListResponse = {
    summary: {
        totalReviews: number;
        averageRating?: number | null;
    };
    items: PublicUserReviewItem[];
    total: number;
    limit: number;
    offset: number;
};

export type FollowStatus = {
    following: boolean;
    followedBy: boolean;
    isFriend: boolean;
    blocking: boolean;
    blockedBy: boolean;
};

export type DirectMessageItem = {
    images?:Array<{id:string;url?:string;expired:boolean;expiresAt?:string|null}>;
    systemKind?: string | null;
    id: string;
    senderId: string;
    text: string;
    createdAt: string;
    sortKey?: string;
};

export type DirectConversationResponse = {
    conversationId: string;
    partnerUserId: string;
    mode: 'friend' | 'request_pending' | 'request_available' | 'direct_unlocked' | 'blocking' | 'blocked_by' | 'transaction';
    conversationType: 'direct' | 'showroom_transaction';
    canSend: boolean;
    lockReason?: string | null;
    isFriend: boolean;
    blocking: boolean;
    blockedBy: boolean;
    canSendMedia: boolean;
    hasConversation: boolean;
    unreadCount: number;
    showroomContext?: {
        orderId?:string|null; bundleItems?:Array<{postId:string;title:string;imageUrl?:string|null;priceCents:number;currency?:string}>;
        postId?: string | null;
        title?: string | null;
        imageUrl?: string | null;
        price?: number | null;
        currency?: string | null;
        transactionStatus?: 'available' | 'pending' | 'sold' | null;
        sellerUserId?: string | null;
        buyerUserId?: string | null;
    } | null;
    canSellerUpdateTransactionStatus?: boolean;
    transactionReview?: {
        transactionStatus?: 'available' | 'pending' | 'sold' | null;
        viewerReview?: {
            id: string;
            rating: number;
            comment: string;
            created_at?: string | null;
            reviewer: {
                id: string;
                username?: string | null;
                profile_image_url?: string | null;
            };
            reviewee: {
                id: string;
                username?: string | null;
                profile_image_url?: string | null;
            };
        } | null;
        partnerReview?: {
            id: string;
            rating: number;
            comment: string;
            created_at?: string | null;
            reviewer: {
                id: string;
                username?: string | null;
                profile_image_url?: string | null;
            };
            reviewee: {
                id: string;
                username?: string | null;
                profile_image_url?: string | null;
            };
        } | null;
        canLeaveReview?: boolean;
    } | null;
    messages: DirectMessageItem[];
    nextCursor?: string | null;
    hasMore: boolean;
};

export type DirectConversationListItem = {
    conversationId: string;
    partnerUserId: string;
    conversationType: 'direct' | 'showroom_transaction';
    partner: {
        id?: string | null;
        username?: string | null;
        profileImageUrl?: string | null;
        bio?: string | null;
    };
    lastMessageAt?: string | null;
    lastMessagePreview?: string | null;
    lastMessageSenderId?: string | null;
    pendingRequest: boolean;
    unreadCount: number;
    mode: 'friend' | 'request_pending' | 'request_available' | 'direct_unlocked' | 'blocking' | 'blocked_by' | 'transaction';
    isFriend: boolean;
    blocking: boolean;
    blockedBy: boolean;
    canSendMedia: boolean;
    showroomContext?: {
        orderId?:string|null; bundleItems?:Array<{postId:string;title:string;imageUrl?:string|null;priceCents:number;currency?:string}>;
        postId?: string | null;
        title?: string | null;
        imageUrl?: string | null;
        price?: number | null;
        currency?: string | null;
        transactionStatus?: 'available' | 'pending' | 'sold' | null;
        sellerUserId?: string | null;
        buyerUserId?: string | null;
    } | null;
};

export type DirectConversationListResponse = {
    items: DirectConversationListItem[];
    totalUnreadCount: number;
};

export type MessageSocketTicketResponse = {
    ticket: string;
    websocketUrl: string;
    expiresAt: number;
};

export type PublicUserConnectionItem = {
    id: string;
    username?: string | null;
    bio?: string | null;
    profile_image_url?: string | null;
    followed_at?: string | null;
};

export type PublicUserConnectionListResponse = {
    items: PublicUserConnectionItem[];
    total: number;
    limit: number;
    offset: number;
};

export type OrderHistoryItem = {
    conversationId: string;
    partnerUserId: string;
    partner: {
        id?: string | null;
        username?: string | null;
        profileImageUrl?: string | null;
        bio?: string | null;
    };
    showroomContext: {
        orderId?:string|null; bundleItems?:Array<{postId:string;title:string;imageUrl?:string|null;priceCents:number;currency?:string}>;
        postId?: string | null;
        title?: string | null;
        imageUrl?: string | null;
        price?: number | null;
        currency?: string | null;
        transactionStatus?: 'available' | 'pending' | 'sold' | null;
        sellerUserId?: string | null;
        buyerUserId?: string | null;
    };
    lastMessageAt?: string | null;
    lastMessagePreview?: string | null;
    lastMessageSenderId?: string | null;
    role: 'selling' | 'buying';
    unreadCount: number;
    reviewState?: {
        viewerHasReviewed: boolean;
        partnerHasReviewed: boolean;
    } | null;
};

export type OrderHistoryResponse = {
    items: OrderHistoryItem[];
    total: number;
    limit: number;
    offset: number;
    role: 'selling' | 'buying';
};
