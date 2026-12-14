export type MobileUserProfile = {
  id?: string;
  username?: string;
  role?: "customer" | "admin" | null;
  email?: string | null;
  phoneNumber?: string | null;
  bio?: string | null;
  address?: string | null;
  age?: number | null;
  profileImageUrl?: string | null;
  messageNotificationsMuted?: boolean;
};

export type MobileUpdateUserProfilePayload = {
  username?: string | null;
  bio?: string | null;
  address?: string | null;
  age?: number | null;
  profileImageUrl?: string | null;
  pendingProfileImageKey?: string | null;
  messageNotificationsMuted?: boolean;
};

export type MobileProfileImageUploadPayload = {
  fileName: string;
  contentType: string;
};

export type MobileProfileImageUploadResponse = {
  uploadUrl: string;
  fileUrl: string;
  objectKey: string;
};

export type MobilePublicUserCollectionSummary = {
  carId: string;
  title?: string | null;
  brand?: string | null;
  originalId?: string | null;
  images?: Array<Record<string, any>> | null;
  totalCount?: number | null;
  batchCount?: number | null;
  latestAdded?: string | null;
};

export type MobilePublicUserReviewItem = {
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
};

export type MobilePublicUserReviewListResponse = {
  items: MobilePublicUserReviewItem[];
  total: number;
  limit: number;
  offset: number;
  summary: {
    totalReviews: number;
    averageRating?: number | null;
  };
};

export type MobilePublicUserProfileResponse = {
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
    items: MobilePublicUserCollectionSummary[];
    total: number;
    limit: number;
    offset: number;
  };
  reviews?: {
    summary: MobilePublicUserReviewListResponse["summary"];
    items: MobilePublicUserReviewItem[];
  };
};

export type MobilePublicUserConnectionItem = {
  id: string;
  username?: string | null;
  bio?: string | null;
  profile_image_url?: string | null;
  followed_at?: string | null;
};

export type MobilePublicUserConnectionListResponse = {
  items: MobilePublicUserConnectionItem[];
  total: number;
  limit: number;
  offset: number;
};

export type MobileFollowStatus = {
  following: boolean;
  followedBy: boolean;
  isFriend: boolean;
  blocking: boolean;
  blockedBy: boolean;
};

export type MobileOrderHistoryItem = {
  conversationId: string;
  partnerUserId: string;
  partner: {
    id?: string | null;
    username?: string | null;
    profileImageUrl?: string | null;
    bio?: string | null;
  };
  showroomContext: {
    postId?: string | null;
    title?: string | null;
    imageUrl?: string | null;
    price?: number | null;
    currency?: string | null;
    transactionStatus?: "available" | "pending" | "sold" | "unavailable" | null;
    sellerUserId?: string | null;
    buyerUserId?: string | null;
  };
  lastMessageAt?: string | null;
  lastMessagePreview?: string | null;
  lastMessageSenderId?: string | null;
  role: "selling" | "buying";
  unreadCount: number;
  reviewState?: {
    viewerHasReviewed: boolean;
    partnerHasReviewed: boolean;
  } | null;
};

export type MobileOrderHistoryResponse = {
  items: MobileOrderHistoryItem[];
  total: number;
  limit: number;
  offset: number;
  role: "selling" | "buying";
};

export type MobileDirectMessageItem = {
  id: string;
  senderId: string;
  text: string;
  createdAt: string;
  sortKey?: string;
};

export type MobileDirectConversationResponse = {
  conversationId: string;
  partnerUserId: string;
  mode:
    | "friend"
    | "request_pending"
    | "request_available"
    | "direct_unlocked"
    | "blocking"
    | "blocked_by"
    | "transaction";
  conversationType: "direct" | "showroom_transaction";
  canSend: boolean;
  lockReason?: string | null;
  isFriend: boolean;
  blocking: boolean;
  blockedBy: boolean;
  canSendMedia: boolean;
  hasConversation: boolean;
  unreadCount: number;
  orderId?: string | null;
  showroomContext?: {
    orderId?: string | null;
    postId?: string | null;
    title?: string | null;
    imageUrl?: string | null;
    price?: number | null;
    currency?: string | null;
    transactionStatus?: "available" | "pending" | "sold" | "unavailable" | null;
    sellerUserId?: string | null;
    buyerUserId?: string | null;
  } | null;
  canSellerUpdateTransactionStatus?: boolean;
  transactionReview?: {
    transactionStatus?: "available" | "pending" | "sold" | "unavailable" | null;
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
  messages: MobileDirectMessageItem[];
  nextCursor?: string | null;
  hasMore: boolean;
};

export type MobileDirectConversationListItem = {
  conversationId: string;
  partnerUserId: string;
  conversationType: "direct" | "showroom_transaction";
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
  mode:
    | "friend"
    | "request_pending"
    | "request_available"
    | "direct_unlocked"
    | "blocking"
    | "blocked_by"
    | "transaction";
  isFriend: boolean;
  blocking: boolean;
  blockedBy: boolean;
  canSendMedia: boolean;
  orderId?: string | null;
  showroomContext?: {
    orderId?: string | null;
    postId?: string | null;
    title?: string | null;
    imageUrl?: string | null;
    price?: number | null;
    currency?: string | null;
    transactionStatus?: "available" | "pending" | "sold" | "unavailable" | null;
    sellerUserId?: string | null;
    buyerUserId?: string | null;
  } | null;
};

export type MobileDirectConversationListResponse = {
  items: MobileDirectConversationListItem[];
  totalUnreadCount: number;
};

export type MobileMessageSocketTicketResponse = {
  ticket: string;
  websocketUrl: string;
  expiresAt: number;
};

export type MobileMessageRealtimeEvent = {
  type: "message.updated" | "conversation.read" | "conversation.transaction_status_updated" | string;
  conversationId?: string | null;
  partnerUserId?: string | null;
  conversationType?: "direct" | "showroom_transaction" | string | null;
  showroomPostId?: string | null;
  senderId?: string | null;
  transactionStatus?: "available" | "pending" | "sold" | "unavailable" | null;
  receivedAt: number;
};
