export type MobileCarChangeRequestSummary = {
  weeklyLimit: number;
  usedCount: number;
  remainingCount: number;
  windowDays: number;
  resetAt: string | null;
};

export type MobileCarChangeRequestItem = {
  id: string;
  car_id?: string | null;
  car_title?: string | null;
  status: "pending" | "approved" | "rejected";
  request_type: string;
  payload: Record<string, any>;
  uploaded_images?: MobileCarChangeRequestUploadedImage[];
  review_notes?: string | null;
  created_at: string;
  reviewed_at?: string | null;
};

export type MobileCarChangeRequestUploadedImage = {
  file_name?: string | null;
  content_type?: string | null;
  size?: number | null;
  object_key?: string | null;
  file_url?: string | null;
  local_uri?: string | null;
};

export type MobileCarChangeRequestPayload = {
  car_id?: string;
  request_type: string;
  payload: Record<string, unknown>;
  uploaded_images?: MobileCarChangeRequestUploadedImage[];
};

export type MobileCarChangeRequestDetail = {
  request: MobileCarChangeRequestItem;
  currentCar: Record<string, any> | null;
};

export type MobileCarChangeRequestImageUploadResponse = {
  uploadUrl: string;
  objectKey: string;
  fileUrl: string;
};
