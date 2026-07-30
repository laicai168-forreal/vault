export type MobileCar = {
  id: string;
  title: string;
  original_id?: string | null;
  brand?: string | null;
  make?: string | null;
  make_ai?: string | null;
  model_ai?: string | null;
  product_line?: string | null;
  scale?: string | null;
  release_date_ai?: string | null;
  release_date_approximate?: string | null;
  images?: Array<{
    s3_url?: string | null;
    original_url?: string | null;
  }>;
  own?: boolean;
  liked?: boolean;
  owners_count?: number;
  likes_count?: number;
};

export type MobileCarsResponse = {
  items: MobileCar[];
  total: number;
  pages: number;
};

export type MobileLikedCarsResponse = {
  page: number;
  pageSize: number;
  totalItems: number;
  totalPages: number;
  query?: string | null;
  items: MobileCar[];
};

export type MobileBrand = {
  id: string;
  name: string;
  is_visible?: boolean;
  car_count?: number;
};

export type MobileCarOwnerPreview = {
  id: string;
  username?: string | null;
  profile_image_url?: string | null;
  latest_owned_at?: string | null;
};

export type MobileCarDetail = MobileCar & {
  image_url?: string | null;
  additional_info?: unknown;
  owners_preview?: MobileCarOwnerPreview[];
};
