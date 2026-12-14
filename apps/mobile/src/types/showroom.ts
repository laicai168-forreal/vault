export type MobileShowroomPost = {
  id: string;
  post_type: "display_only" | "selling";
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
  selling_details?: {
    price: number;
    currency: string;
    condition?: string | null;
    location?: string | null;
    shippingSupported?: boolean;
    shipping_supported?: boolean;
    pickup_supported?: boolean;
    pickupSupported?: boolean;
    postal_code?: string | null;
    postalCode?: string | null;
    province?: string | null;
    sellingStatus?: "available" | "pending" | "sold" | "unavailable" | null;
    selling_status?: "available" | "pending" | "sold" | "unavailable" | null;
  } | null;
  images: Array<{
    imageUrl: string;
    sortOrder: number;
  }>;
  tags: string[];
  cars: Array<{
    id: string;
    title?: string | null;
    brand?: string | null;
    originalId?: string | null;
    images?: Array<Record<string, any>> | null;
  }>;
};

export type MobileShowroomPostListResponse = {
  items: MobileShowroomPost[];
  total: number;
  limit: number;
  offset: number;
};

export type MobileShowroomTrendingTag = {
  tagKey: string;
  displayName: string;
  postCount: number;
};

export type MobileShowroomTrendingTagResponse = {
  items: MobileShowroomTrendingTag[];
};

export type MobileCreateShowroomPostPayload = {
  postType: "display_only" | "selling";
  title: string;
  description: string;
  visibility: "public";
  tags: string[];
  carIds: string[];
  images: Array<{
    objectKey: string;
    fileName: string;
    sortOrder: number;
  }>;
  sellingDetails?: {
    price: number;
    currency: string;
    condition?: string | null;
    location?: string | null;
    shippingSupported?: boolean;
    pickupSupported?: boolean;
    postalCode?: string;
    province?: string;
  } | null;
};

export type MobileShowroomImageUploadResponse = {
  uploadUrl: string;
  objectKey: string;
  fileUrl: string;
};

export type MobileShowroomComment = {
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

export type MobileShowroomCommentListResponse = {
  items: MobileShowroomComment[];
  total: number;
  limit: number;
  offset: number;
};

export type MobileShowroomViewerStateResponse = {
  viewerHasLiked: boolean;
};
