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
};

export type FollowStatus = {
    following: boolean;
    followedBy: boolean;
    isFriend: boolean;
    blocking: boolean;
    blockedBy: boolean;
};

export type DirectMessageItem = {
    id: string;
    senderId: string;
    text: string;
    createdAt: string;
    sortKey?: string;
};

export type DirectConversationResponse = {
    conversationId: string;
    partnerUserId: string;
    mode: 'friend' | 'request_pending' | 'request_available' | 'direct_unlocked' | 'blocking' | 'blocked_by';
    canSend: boolean;
    lockReason?: string | null;
    isFriend: boolean;
    blocking: boolean;
    blockedBy: boolean;
    canSendMedia: boolean;
    hasConversation: boolean;
    unreadCount: number;
    messages: DirectMessageItem[];
    nextCursor?: string | null;
    hasMore: boolean;
};

export type DirectConversationListItem = {
    conversationId: string;
    partnerUserId: string;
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
    mode: 'friend' | 'request_pending' | 'request_available' | 'direct_unlocked' | 'blocking' | 'blocked_by';
    isFriend: boolean;
    blocking: boolean;
    blockedBy: boolean;
    canSendMedia: boolean;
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
