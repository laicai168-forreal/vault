import axios, { InternalAxiosRequestConfig } from 'axios';
import { applyAuthInterceptors } from './applyAuthInterceptors';
import { apiConfig } from './config';
import { getBearerAuthHeaders } from './authHeaders';

const adminApi = axios.create({
	baseURL: apiConfig.userApiBaseUrl,
	headers: {
		'Content-Type': 'application/json',
	},
});

applyAuthInterceptors(adminApi);

interface ApiConfigData {

}

export type GetCarParams = {
	limit?: number;
	offset?: number;
	bid?: string;
	keyword?: string;
	obrd?: string;
	includeHidden?: boolean;
	carImagesState?: "has_images" | "no_images";
}

export type AdminCarPayload = {
	code?: string;
	brand_id?: string;
	brand?: string;
	title?: string;
	make_id?: string;
	make?: string;
	model_ai?: string;
	scale?: string;
	product_line_id?: string;
	product_line?: string;
	original_id?: string;
	source_url?: string;
	release_date_approximate?: string;
	description_ai?: string;
	is_visible?: boolean;
	is_chase?: boolean;
	is_limited?: boolean;
	limited_pieces?: number | null;
	images?: Array<Record<string, unknown>>;
};

// Customer suggestion payload. The backend stores this as a pending review request
// instead of mutating the `cars` table directly.
export type CarChangeRequestPayload = {
	car_id?: string;
	request_type: string;
	payload: Record<string, unknown>;
	uploaded_images?: Array<Record<string, unknown>>;
};

export type CarChangeRequestImageUploadResponse = {
	uploadUrl: string;
	objectKey: string;
	fileUrl: string;
};

export type AdminCarImageFromUrlResponse = {
	s3_url: string;
	original_url: string;
};

export type AdminCarNeighborsResponse = {
	previous_id: string | null;
	next_id: string | null;
};

// Lightweight quota summary used by the customer editor banner and submit guard.
export type CarChangeRequestSummary = {
	weeklyLimit: number;
	usedCount: number;
	remainingCount: number;
	windowDays: number;
	resetAt: string | null;
};

export type CarOwner = {
	id: string;
	username?: string | null;
	profile_image_url?: string | null;
	latest_owned_at?: string | null;
};

export type CarOwnersResponse = {
	items: CarOwner[];
	total: number;
	limit: number;
	offset: number;
};

export type CarChangeRequestItem = {
	id: string;
	car_id?: string | null;
	car_title?: string | null;
	submitted_by?: string;
	submitted_by_username?: string | null;
	reviewed_by?: string | null;
	reviewed_by_username?: string | null;
	status: 'pending' | 'approved' | 'rejected';
	request_type: string;
	payload: Record<string, any>;
	uploaded_images?: Array<Record<string, any>>;
	review_notes?: string | null;
	created_at: string;
	reviewed_at?: string | null;
};

export type CarChangeRequestDetail = {
	request: CarChangeRequestItem;
	currentCar: Record<string, any> | null;
};

export type ReviewCarChangeRequestPayload = {
	status: 'approved' | 'rejected';
	reviewNotes?: string;
	finalPayload?: Record<string, unknown>;
};

export type CarFormLookupOption = {
	id: string;
	name: string;
	brand_id?: string;
};

export type AdminCarFormOptions = {
	brands: CarFormLookupOption[];
	makes: CarFormLookupOption[];
	productLines: CarFormLookupOption[];
};

export type AdminCarAiCleanupRequestPayload = {
	carIds?: string[];
	brandIds?: string[];
	limit?: number;
	dryRun?: boolean;
	suspiciousOnly?: boolean;
	mergeCaseInsensitiveMakeDuplicates?: boolean;
	minConfidence?: number;
	overrideProcessed?: boolean;
};

export type AdminCarAiCleanupDuplicateSummary = {
	normalizedName: string;
	canonical: {
		id: string;
		name: string;
	};
	mergedAliases: Array<{
		id: string;
		name: string;
		reassignedCars?: number;
	}>;
};

export type AdminCarAiCleanupResult = {
	carId: string;
	title?: string | null;
	before?: {
		make?: string | null;
		make_ai?: string | null;
		model_ai?: string | null;
		release_date_approximate?: string | null;
	};
	proposal?: {
		make?: string | null;
		make_id?: string | null;
		make_ai?: string | null;
		model_ai?: string | null;
		release_date_approximate?: string | null;
	};
	aiDecision?: {
		canonical_make?: string | null;
		canonical_model?: string | null;
		release_year?: number | null;
		confidence?: number;
		should_update?: boolean;
		reason?: string;
	};
	trackedAsProcessed?: boolean;
	aiCleanupStatus?: string;
	applied?: boolean;
	updatedCar?: Record<string, unknown> | null;
};

export type AdminCarAiCleanupResponse = {
	dryRun: boolean;
	minConfidence: number;
	overrideProcessed: boolean;
	requestedCarIds: string[];
	candidatesReviewed: number;
	updatedCount: number;
	skippedCount: number;
	duplicateMakeCleanup: {
		groups: AdminCarAiCleanupDuplicateSummary[];
		groupsMerged: number;
		carRowsTouched: number;
	};
	results: AdminCarAiCleanupResult[];
};

export type HotWheelsStagingItem = {
	id: string;
	job_id?: string | null;
	imported_car_id?: string | null;
	imported_car_has_images?: boolean;
	imported_car_image_count?: number;
	source_url: string;
	page_title: string;
	page_type: string;
	release_year?: number | null;
	series_name?: string | null;
	section_name?: string | null;
	sku: string;
	title: string;
	notes?: string | null;
	raw_html_s3_key?: string | null;
	raw_row: Record<string, unknown>;
	parser_version: string;
	parse_status: "parsed" | "skipped" | "error";
	review_status: "pending" | "approved" | "rejected" | "imported" | "flagged";
	review_notes?: string | null;
	created_at: string;
	updated_at: string;
};

export type HotWheelsImageCandidate = {
	candidate_id: string;
	search_query?: string;
	rank?: number;
	status: "pending" | "approved" | "rejected";
	title?: string | null;
	image_source_url?: string | null;
	source_page_url?: string | null;
	review_file_url?: string | null;
	content_type?: string | null;
	size?: number | null;
};

export type HotWheelsStagingListResponse = {
	items: HotWheelsStagingItem[];
	total: number;
	limit: number;
	offset: number;
};

export type HotWheelsStagingJob = {
	job_id: string;
	source_urls?: string[];
	latest_updated_at: string;
	first_created_at: string;
	row_count: number;
	pending_count: number;
	approved_count: number;
	rejected_count: number;
	flagged_count?: number;
};

export type HotWheelsStagingJobListResponse = {
	items: HotWheelsStagingJob[];
	total: number;
	limit: number;
	offset: number;
};

export type BrandSummary = {
	id: string;
	name: string;
	is_visible?: boolean;
	car_count?: number;
};

adminApi.interceptors.request.use((config: InternalAxiosRequestConfig<ApiConfigData>) => {
	const { store } = require('../store/store');
	const userId = store.getState().auth.authData?.userData?.sub;

	if (userId) {
		// list of routes that need user context
		const userRoutes = ['/cars'];

		// check if this request needs user info
		if (config.url && userRoutes.some(route => config.url?.includes(route))) {
			if (config.method && ['post', 'put', 'patch'].includes(config.method)) {
				config.data = { ...(config.data || {}), userId };
			}

			if (config.method === 'get') {
				config.params = { ...(config.params || {}), userId };
			}
		}

		// optional: always add header for debugging/logging
		// config.headers['X-User-Id'] = userId;
	}

	return config;
});

export const fetchCars = async ({ limit, offset, bid, keyword, obrd, includeHidden, carImagesState }: GetCarParams) => {
	const params: GetCarParams = {
		limit: limit || 20,
		bid,
	}
	if (offset) params.offset = offset;
	if (keyword) params.keyword = keyword;
	if (obrd !== undefined) params.obrd = obrd;
	if (includeHidden) params.includeHidden = true;
	if (carImagesState) params.carImagesState = carImagesState;
	const response = await adminApi.get('/cars', {
		params,
		headers: getBearerAuthHeaders(),
	});
	return response.data;
};

export const fetchCarById = async (cid: string, options?: { includeHidden?: boolean }) => {
	const response = await adminApi.get('/cars', {
		params: {
			cid,
			...(options?.includeHidden ? { includeHidden: true } : {}),
		},
		headers: getBearerAuthHeaders(),
	});
	return response.data;
};

export const fetchCarOwners = async (cid: string, params?: { limit?: number; offset?: number }): Promise<CarOwnersResponse> => {
	const response = await adminApi.get('/cars', {
		params: {
			cid,
			ownersOnly: 1,
			limit: params?.limit ?? 20,
			offset: params?.offset ?? 0,
		},
		headers: getBearerAuthHeaders(),
	});
	return response.data;
};

export const fetchBrands = async (): Promise<BrandSummary[]> => {
	const response = await adminApi.get('/brands', {
		headers: getBearerAuthHeaders(),
	});
	return response.data;
};

export const fetchAdminBrands = async (): Promise<BrandSummary[]> => {
	const response = await adminApi.get('/admin/brands', {
		headers: getBearerAuthHeaders(),
	});
	return response.data;
};

export const updateAdminBrandVisibility = async (brandId: string, isVisible: boolean): Promise<BrandSummary> => {
	const response = await adminApi.post(`/admin/brands/${brandId}/visibility`, {
		isVisible,
	}, {
		headers: getBearerAuthHeaders(),
	});
	return response.data;
};

// Admin-only direct create. This calls the user/admin API because writes are gated by role.
export const createAdminCar = async (payload: AdminCarPayload) => {
	const response = await adminApi.post('/admin/cars', payload, {
		headers: getBearerAuthHeaders(),
	});
	return response.data;
};

// Admin-only direct update for an existing car row.
export const updateAdminCar = async (carId: string, payload: AdminCarPayload) => {
	const response = await adminApi.post(`/admin/cars/${carId}`, payload, {
		headers: getBearerAuthHeaders(),
	});
	return response.data;
};

// Admin-only hard delete for maintenance workflows.
export const deleteAdminCar = async (carId: string) => {
	const response = await adminApi.delete(`/admin/cars/${carId}`, {
		headers: getBearerAuthHeaders(),
	});
	return response.data;
};

// Admin-only duplicate endpoint. The backend clones the source car, then applies overrides from payload.
export const duplicateAdminCar = async (carId: string, payload: AdminCarPayload) => {
	const response = await adminApi.post(`/admin/cars/${carId}/duplicate`, payload, {
		headers: getBearerAuthHeaders(),
	});
	return response.data;
};

// Customer-facing suggestion submit. This creates a pending request for admin review.
export const submitCarChangeRequest = async (payload: CarChangeRequestPayload) => {
	const response = await adminApi.post('/car-change-requests', payload, {
		headers: getBearerAuthHeaders(),
	});
	return response.data;
};

export const createCarChangeRequestImageUpload = async (
	payload: { fileName: string; contentType: string }
): Promise<CarChangeRequestImageUploadResponse> => {
	const response = await adminApi.post('/car-change-requests/images/upload', payload, {
		headers: getBearerAuthHeaders(),
	});
	return response.data;
};

export const createAdminCarImageFromUrl = async (
	imageUrl: string
): Promise<AdminCarImageFromUrlResponse> => {
	const response = await adminApi.post(
		"/admin/cars/images/from-url",
		{ imageUrl },
		{ headers: getBearerAuthHeaders() }
	);
	return response.data;
};

export const fetchAdminCarNeighbors = async (
	carId: string
): Promise<AdminCarNeighborsResponse> => {
	const response = await adminApi.get(`/admin/cars/${carId}/neighbors`, {
		headers: getBearerAuthHeaders(),
	});
	return response.data;
};

// Customer-facing quota summary used to show remaining weekly chances in the editor.
export const fetchCarChangeRequestSummary = async (): Promise<CarChangeRequestSummary> => {
	const response = await adminApi.get('/car-change-requests/summary', {
		headers: getBearerAuthHeaders(),
	});
	return response.data;
};

// Admin-only lookup data for normalized car fields.
// `productLines` includes `brand_id` so the editor can filter options by selected brand.
export const fetchAdminCarFormOptions = async (): Promise<AdminCarFormOptions> => {
	const response = await adminApi.get('/admin/car-form-options', {
		headers: getBearerAuthHeaders(),
	});
	return response.data;
};

export const runAdminCarAiCleanup = async (
	payload: AdminCarAiCleanupRequestPayload
): Promise<AdminCarAiCleanupResponse> => {
	const response = await adminApi.post('/admin/cars/ai-cleanup', payload, {
		headers: getBearerAuthHeaders(),
	});
	return response.data;
};

export const fetchAdminCarChangeRequests = async (params?: {
	status?: string;
	limit?: number;
	offset?: number;
}): Promise<CarChangeRequestItem[]> => {
	// Admin queue listing used by the maintenance/review surface.
	const response = await adminApi.get('/admin/car-change-requests', {
		headers: getBearerAuthHeaders(),
		params,
	});
	return response.data;
};

export const fetchAdminCarChangeRequestDetail = async (requestId: string): Promise<CarChangeRequestDetail> => {
	// Includes both the request row and the latest linked car for side-by-side review.
	const response = await adminApi.get(`/admin/car-change-requests/${requestId}`, {
		headers: getBearerAuthHeaders(),
	});
	return response.data;
};

export const reviewAdminCarChangeRequest = async (
	requestId: string,
	payload: ReviewCarChangeRequestPayload,
): Promise<{ request: CarChangeRequestItem; car?: Record<string, unknown> | null }> => {
	// Admin review can either reject, or approve with a refined final payload.
	const response = await adminApi.post(`/admin/car-change-requests/${requestId}/review`, payload, {
		headers: getBearerAuthHeaders(),
	});
	return response.data;
};

export const fetchAdminHotWheelsStaging = async (params?: {
	reviewStatus?: string;
	pageType?: string;
	keyword?: string;
	jobId?: string;
	carImagesState?: "has_images" | "no_images";
	limit?: number;
	offset?: number;
}): Promise<HotWheelsStagingListResponse> => {
	const response = await adminApi.get('/admin/hot-wheels-staging', {
		headers: getBearerAuthHeaders(),
		params,
	});
	return response.data;
};

export const fetchAdminHotWheelsStagingItem = async (itemId: string): Promise<HotWheelsStagingItem> => {
	const response = await adminApi.get(`/admin/hot-wheels-staging/${itemId}`, {
		headers: getBearerAuthHeaders(),
	});
	return response.data;
};

export const reviewAdminHotWheelsStagingItem = async (
	itemId: string,
	payload: { reviewStatus: "pending" | "approved" | "rejected" | "flagged"; reviewNotes?: string }
): Promise<HotWheelsStagingItem> => {
	const response = await adminApi.post(`/admin/hot-wheels-staging/${itemId}/review`, payload, {
		headers: getBearerAuthHeaders(),
	});
	return response.data;
};

export const batchReviewAdminHotWheelsStagingItems = async (
	payload: { itemIds: string[]; reviewStatus: "pending" | "approved" | "rejected" | "flagged"; reviewNotes?: string; force?: boolean }
): Promise<HotWheelsStagingItem[]> => {
	const response = await adminApi.post('/admin/hot-wheels-staging/review', payload, {
		headers: getBearerAuthHeaders(),
	});
	return response.data;
};

export const fetchAdminHotWheelsStagingJobs = async (params?: {
	limit?: number;
	offset?: number;
}): Promise<HotWheelsStagingJobListResponse> => {
	const response = await adminApi.get('/admin/hot-wheels-staging/jobs', {
		headers: getBearerAuthHeaders(),
		params,
	});
	return response.data;
};

export const deleteAdminHotWheelsStagingJob = async (jobId: string): Promise<{ jobId: string; deletedCount: number }> => {
	const response = await adminApi.delete(`/admin/hot-wheels-staging/jobs/${jobId}`, {
		headers: getBearerAuthHeaders(),
	});
	return response.data;
};

export const enrichAdminHotWheelsStagingImages = async (payload: {
	itemIds: string[];
	limitPerItem?: number;
	query?: string;
}): Promise<HotWheelsStagingItem[]> => {
	const response = await adminApi.post('/admin/hot-wheels-staging/images/enrich', payload, {
		headers: getBearerAuthHeaders(),
	});
	return response.data;
};

export const reviewAdminHotWheelsImageCandidate = async (
	itemId: string,
	payload: { candidateId: string; action: "approve" | "reject" | "delete" | "pending" }
): Promise<HotWheelsStagingItem> => {
	const response = await adminApi.post(`/admin/hot-wheels-staging/${itemId}/images/review`, payload, {
		headers: getBearerAuthHeaders(),
	});
	return response.data;
};

export const batchReviewAdminHotWheelsImageCandidates = async (
	itemId: string,
	payload: { candidateIds: string[]; action: "approve" | "reject" | "delete" | "pending" }
): Promise<HotWheelsStagingItem> => {
	const response = await adminApi.post(`/admin/hot-wheels-staging/${itemId}/images/review/batch`, payload, {
		headers: getBearerAuthHeaders(),
	});
	return response.data;
};

export const fetchMyCarChangeRequests = async (params?: {
	status?: string;
	limit?: number;
	offset?: number;
}): Promise<CarChangeRequestItem[]> => {
	// Customer history list for "My Suggestions".
	const response = await adminApi.get('/car-change-requests', {
		headers: getBearerAuthHeaders(),
		params,
	});
	return response.data;
};

export const fetchMyCarChangeRequestDetail = async (requestId: string): Promise<CarChangeRequestDetail> => {
	// Rehydrates a pending request back into the customer editor for updates.
	const response = await adminApi.get(`/car-change-requests/${requestId}`, {
		headers: getBearerAuthHeaders(),
	});
	return response.data;
};

export const updateMyCarChangeRequest = async (
	requestId: string,
	payload: Partial<CarChangeRequestPayload>,
): Promise<CarChangeRequestDetail> => {
	// Partial update so the editor can revise just the pending request fields it owns.
	const response = await adminApi.post(`/car-change-requests/${requestId}`, payload, {
		headers: getBearerAuthHeaders(),
	});
	return response.data;
};
