import axios from "axios";
import { applyAuthInterceptors } from "./applyAuthInterceptors";
import { apiConfig } from "./config";

export type CanadaDestination = { country: "CA"; province: string; postalCode: string };
export type SellerProfile = CanadaDestination & { enabled: boolean; canManage: boolean; canReviewReports?: boolean; canReviewConnectedPayments?: boolean };
export type MarketplaceOrder = {
    shippingAddress?: BuyerShippingAddress | null; addressSaved?:boolean;
    id: string;
    status: "quote_requested" | "quoted" | "quote_expired" | "reserved" | "reservation_expired" | "cancelled" | "paid" | "shipped" | "completed" | "refund_pending" | "refunded" | "return_pending" | "returned";
    ownerCheckout?: OwnerCheckoutState | null;
    fundedReceipt?: { paymentId: string; mode: "test" | "live"; rehearsal: boolean; state: string; paymentState: "paid" | "refund_pending" | "refunded"; currency: "CAD"; itemSubtotalCents: number; shippingCents: number; taxCents: number; totalCents: number; commissionCents: 0; paidAt: string } | null;
    currency: "CAD";
    buyer: { id: string; username: string };
    seller: { id: string; username: string };
    viewerRole: "buying" | "selling";
    deliveryMethod: "shipping" | "pickup";
    destination: CanadaDestination;
    destinationUpdatedAt?:string|null;
    itemSubtotalCents: number;
    shippingCents: number | null;
    taxCents: null;
    payableTotalCents: null;
    paymentsEnabled: boolean;
    stripeTest?: { accounting?: StripeTestAccounting | null; fulfillment?: StripeTestFulfillment | null; enabled: boolean; state: "creating" | "open" | "succeeded" | "expired" | "review" | null; amountCents: number | null; expiresAt: string | null; commissionCents: 0; taxMode: "test_only_no_tax" | "verified_live"; attemptId?: string | null; cancelRequested?: boolean; canCancelOrder?: boolean; refund?: { state: "creating" | "pending" | "succeeded" | "failed" | "canceled"; amountCents: number } | null } | null;
    shareAddressForQuote?:boolean;quoteAddress?:{line1:string;line2?:string;city:string;province:string;postalCode:string}|null;quoteProposedAt?:string|null; originalItemSubtotalCents?:number; quoteRevision: number;
    quoteNote: string;
    quoteParcel?: ShippingParcel | null;
    negotiationHoldUntil?: string | null;
    quoteExpiresAt: string | null;
    reservedUntil: string | null;
    createdAt: string;
    updatedAt: string;
    items: Array<{ quantity?:number; unitPriceCents?:number; availability?:string; canQuote?:boolean; postId: string; title: string; imageUrl: string | null; condition: string | null; priceCents: number; currency: "CAD" }>;
};
export type StripeTestFulfillment = {
    state: "awaiting_dispatch" | "awaiting_pickup" | "shipped" | "received" | "picked_up" | "returned" | "cancelled";
    label: string; revision: number; carrier: string | null; trackingNumber: string | null;
    shippedAt: string | null; receivedAt: string | null; returnedAt: string | null;
    deliveryAddress?: { name: string; line1: string; line2: string; city: string; province: string; postalCode: string; country: "CA" } | null;
    parcel?: ShippingParcel | null; bookingProvider?: "direct" | "stallion" | "manual" | null; serviceName?: string | null;
};
export type ShippingParcel = { weightGrams: number; lengthCm: number; widthCm: number; heightCm: number };
export type StripeTestDeliveryRequest = {
    attemptId: string; expectedRevision: number; action: "dispatch" | "receive" | "pickup" | "return";
    carrier?: "canada_post" | "ups" | "fedex" | "purolator" | "uniuni" | "dragonfly" | "other";
    trackingNumber?: string;
    bookingProvider?: "direct" | "stallion" | "manual"; serviceName?: string; parcel?: ShippingParcel;
};
export type CreateMarketplaceOrder = {
    quantities?:Record<string,number>; itemIds: string[]; destination: CanadaDestination; deliveryMethod: "shipping" | "pickup"; requestKey: string };

const api = axios.create({ baseURL: apiConfig.commerceApiBaseUrl, headers: { "Content-Type": "application/json" } });

export type SalesTotals = {
    paymentCount:number; itemSubtotalCents:number; shippingCents:number; taxCents:number;
    commissionCents:number; collectedCents:number; fullyRefundedCollectedCents:number;
    grossBeforeTaxCents:number; fullyRefundedBeforeTaxCents:number;
};
export type SalesMonitorReport = {
    scope:"seller"|"platform"; currency:"CAD"; asOf:string; timeZone:string; basis:string;
    windows:{key:string;label:string;start:string;end:string;canada:SalesTotals;bc:SalesTotals;
        qc?:SalesTotals;blockedDestinations?:SalesTotals;byProvince?:Record<string,SalesTotals>}[];
    reviewMarkers:{key:string;window:string;region:string;observedCents:number;reviewAtCents:number;
        urgentAtCents:number;referenceCents:number;label?:string;level:"below_review"|"review_due"|"urgent_review"|"reference_reached"}[];
    shippingPolicy?:{blockedProvinces:string[];reason:string};
    limitations:string[]; collectionPolicyChanged:false;
};
export async function getSalesMonitor(scope:"seller"|"platform"="seller"):Promise<SalesMonitorReport> {
    return (await api.get('/commerce/sales-monitor',{params:{scope}})).data;
}
applyAuthInterceptors(api);

export async function createMarketplaceOrder(body: CreateMarketplaceOrder): Promise<MarketplaceOrder> {
    return (await api.post("/commerce/orders", body)).data;
}
export async function getMarketplaceOrder(id: string): Promise<MarketplaceOrder> {
    return (await api.get(`/commerce/orders/${id}`)).data;
}
export async function listMarketplaceOrders(role: "buying" | "selling", offset = 0): Promise<{ items: MarketplaceOrder[]; total: number }> {
    return (await api.get("/commerce/orders", { params: { role, limit: 20, offset } })).data;
}
export async function quoteMarketplaceOrder(id: string, body: { shippingCents: number; itemSubtotalCents?:number; note: string; validHours: number; expectedRevision: number; parcel?: ShippingParcel | null }): Promise<MarketplaceOrder> {
    return (await api.post(`/commerce/orders/${id}/quote`, body, {timeout:20000})).data;
}
export async function negotiateMarketplaceShipping(id: string, body: { action: "request_quote" | "hold" | "release_hold"; expectedRevision: number; holdHours?: 1 | 4 | 24 }): Promise<MarketplaceOrder> {
    return (await api.post(`/commerce/orders/${id}/shipping-negotiation`, body)).data;
}
export async function cancelMarketplaceOrder(id: string): Promise<MarketplaceOrder> {
    return (await api.post(`/commerce/orders/${id}/cancel`)).data;
}
export async function getSellerProfile(): Promise<SellerProfile> {
    return (await api.get("/commerce/seller-profile")).data;
}
export async function saveSellerProfile(body: CanadaDestination & { enabled: boolean }): Promise<SellerProfile> {
    return (await api.put("/commerce/seller-profile", body)).data;
}

export function commerceError(error: any): string {
    const detail = error?.response?.data?.detail;
    return typeof detail === "string" ? detail : typeof detail?.message === "string" ? detail.message : Array.isArray(detail) ? "Check your Canadian province and postal code, then try again." : error?.message || "This action couldn’t be completed. Please try again.";
}

export type OrderReport = { id: string; orderId: string; category: string; details: string; status: "open" | "reviewed" | "dismissed"; revision: number; createdAt: string; canReview?: boolean };
export async function getOwnOrderReport(id: string): Promise<{ report: OrderReport | null }> {
    return (await api.get(`/commerce/orders/${id}/report`)).data;
}
export async function reportMarketplaceOrder(id: string, body: { category: string; details: string }): Promise<OrderReport> {
    return (await api.post(`/commerce/orders/${id}/report`, body)).data;
}
export async function listOrderReports(status = "open", offset = 0): Promise<{ items: OrderReport[]; total: number }> {
    return (await api.get('/commerce/reports', { params: { status, limit: 20, offset } })).data;
}
export async function reviewOrderReport(id: string, status: "reviewed" | "dismissed", expectedRevision: number): Promise<OrderReport> {
    return (await api.post(`/commerce/reports/${id}/review`, { status, expectedRevision })).data;
}


export async function startStripeTestCheckout(id: string, expectedRevision: number): Promise<{ url: string; mode: "test" }> {
    return (await api.post(`/commerce/orders/${id}/stripe-test/checkout`, { expectedRevision })).data;
}
export async function reconcileStripeTestCheckout(id: string): Promise<MarketplaceOrder> {
    return (await api.post(`/commerce/orders/${id}/stripe-test/reconcile`)).data;
}

export async function cancelStripeTestCheckout(id: string, attemptId: string): Promise<MarketplaceOrder> {
    return (await api.post(`/commerce/orders/${id}/stripe-test/cancel`, { attemptId })).data;
}
export async function refundStripeTestPayment(id: string, attemptId: string): Promise<MarketplaceOrder> {
    return (await api.post(`/commerce/orders/${id}/stripe-test/refund`, { attemptId })).data;
}

export async function updateStripeTestFulfillment(id: string, body: StripeTestDeliveryRequest): Promise<MarketplaceOrder> {
    return (await api.post(`/commerce/orders/${id}/stripe-test/fulfillment`, body)).data;
}

export type StripeTestAccounting = {
    state: "ready" | "pending" | "review"; reason: string | null; currency: "CAD"; commissionCents: 0;
    capturedCents: number; processingFeeCents: number | null; paymentNetCents: number | null;
    refundedCents: number; refundFeeCents: number | null; refundBalanceImpactCents: number | null;
    balanceImpactCents: number | null; chargeFundsStatus: "pending" | "available" | null; checkedAt: string;
};
export async function refreshStripeTestAccounting(id: string, attemptId: string): Promise<MarketplaceOrder> {
    return (await api.post(`/commerce/orders/${id}/stripe-test/accounting`, { attemptId })).data;
}

export type OrderReturnRequest = {state:'requested'|'approved'|'in_transit'|'received'|'declined';reason:string;responseNote:string;carrier:string|null;trackingNumber:string|null;revision:number;createdAt:string;updatedAt:string};
export type OwnerCheckoutState = {
    returnRequest?: OrderReturnRequest | null;
    returnPolicy?: {eligible:boolean;reason:string;deliveredAt:string|null;expiresAt:string|null;confirmedBy:string|null}|null;
    collectionEnabled?: boolean;
    checkoutAllowed?: boolean;
    checkoutUnavailableReason?: string | null;
    canStartNewCheckout?: boolean;
    routeType?: "connected";
    financialReview?: PaymentFinancialReview | null;
    enabled: boolean; mode: "test" | "live"; paymentId: string | null; state: "creating" | "open" | "paid" | "expired" | "review" | "refund_pending" | "refunded" | null;
    cancelRequested: boolean; taxPolicy: string; totalCents: number | null; taxCents: number | null; errorCode: string | null;
    refund: { state: "creating" | "pending" | "succeeded" | "failed" | "canceled"; amountCents: number } | null;
    fulfillment: StripeTestFulfillment | null; accounting: StripeTestAccounting | null;
};
export async function startOwnerCheckout(id: string, expectedRevision: number): Promise<{ url: string; sessionId: string; mode: "test" | "live" }> {
    return (await api.post(`/commerce/orders/${id}/checkout/start`, { expectedRevision })).data;
}
export async function ownerCheckoutAction(id: string, action: "reconcile" | "cancel" | "refund" | "accounting", paymentId?: string): Promise<MarketplaceOrder> {
    return (await api.post(`/commerce/orders/${id}/checkout/${action}`, paymentId ? { attemptId: paymentId } : undefined)).data;
}
export async function updateOwnerDelivery(id: string, body: StripeTestDeliveryRequest): Promise<MarketplaceOrder> {
    return (await api.post(`/commerce/orders/${id}/checkout/delivery`, body)).data;
}

export type PaymentRecoveryItem = { financialReview?: PaymentFinancialReview | null; paymentId: string; orderId: string; state: string; reason: string | null; failures: number; revision: number; nextAttemptAt: string; lastCheckedAt: string | null };
export async function listPaymentRecovery(state: string, offset = 0): Promise<{ items: PaymentRecoveryItem[] }> {
    return (await api.get('/commerce/payment-recovery', { params: { state, offset, limit: 25 } })).data;
}
export async function retryPaymentRecovery(item: PaymentRecoveryItem): Promise<void> {
    await api.post(`/commerce/payment-recovery/${item.paymentId}/retry`, { expectedRevision: item.revision });
}

export type PaymentFinancialReview = {
    inventoryRelease?: InventoryReview | null;
    allowedActions?: FinancialResolutionAction[]; deliveryRevision?: number | null; deliveryState?: string | null;
    resolution?: { id: string; action: FinancialResolutionAction; createdAt: string } | null;
    requiresReview: boolean; revision?: number; checkedAt?: string | null; reason?: string | null;
    capturedCents?: number; refundedCents?: number; pendingRefundCents?: number; externalRefundCents?: number;
    refunds?: { id: string; amountCents: number; status: string; source: 'app' | 'external' }[];
    disputes?: { id: string; amountCents: number; status: string; dueBy: number | null }[];
};
export async function refreshPaymentFinancialReview(paymentId: string): Promise<PaymentFinancialReview> {
    return (await api.post(`/commerce/payment-recovery/${paymentId}/financial-check`)).data;
}

export type FinancialResolutionAction = 'keep_paused' | 'resume_delivery' | 'close_refunded';
export type FinancialResolutionRequest = { requestId: string; action: FinancialResolutionAction; expectedRevision: number; expectedDeliveryRevision?: number | null; confirmReview: true };
export async function resolveFinancialReview(paymentId: string, body: FinancialResolutionRequest): Promise<{ resolutionId: string; action: FinancialResolutionAction; replayed: boolean }> {
    return (await api.post(`/commerce/payment-recovery/${paymentId}/resolve`, body)).data;
}

export type InventoryReleaseAction = 'not_dispatched' | 'returned';
export type InventoryReview = {
    released: boolean; allowedActions: InventoryReleaseAction[];
    inventoryHash?: string; deliveryRevision?: number; heldItemCount?: number;
    items?: {postId: string; title: string; condition?: string | null}[];
    releaseId?: string; action?: InventoryReleaseAction; releasedAt?: string; itemCount?: number;
};
export type InventoryReleaseRequest = {
    requestId: string; action: InventoryReleaseAction; expectedRevision: number; expectedDeliveryRevision: number;
    expectedInventoryHash: string; itemIds: string[]; confirmCompleteCustody: true; confirmListingAccuracy: true;
};
export async function releaseRefundedInventory(paymentId: string, body: InventoryReleaseRequest): Promise<{releaseId:string;replayed:boolean}> {
    return (await api.post(`/commerce/payment-recovery/${paymentId}/restock`,body)).data;
}

export type SellerPaymentSetup = {
    enabled: boolean; canOnboard: boolean; mode: "test" | "live";
    state: "disabled" | "not_started" | "creating" | "pending" | "ready" | "restricted" | "review" | "disconnected";
    accountLinked: boolean; paymentsEnabled: boolean; lastCheckedAt: string | null;
};
export async function getSellerPaymentSetup(): Promise<SellerPaymentSetup> {
    try { return (await api.get("/commerce/seller-payments")).data; }
    catch (failure) {
        // A staged frontend can run against the earlier payment-disabled API.
        if (axios.isAxiosError(failure) && failure.response?.status === 404) return { enabled: false, canOnboard: false, mode: "test", state: "disabled", accountLinked: false, paymentsEnabled: false, lastCheckedAt: null };
        throw failure;
    }
}
export async function startSellerPaymentSetup(mode: "test" | "live" = "test"): Promise<{ url: string; expiresAt: string; mode: "test" | "live" }> {
    return (await api.post("/commerce/seller-payments/onboard", mode === "live" ? { confirmLive: true } : { confirmSandbox: true })).data;
}
export async function refreshSellerPaymentSetup(): Promise<SellerPaymentSetup> {
    return (await api.post("/commerce/seller-payments/refresh", {})).data;
}

export async function updateOrderDestination(id:string,body:{destination:CanadaDestination;expectedRevision:number}):Promise<MarketplaceOrder>{return (await api.put(`/commerce/orders/${id}/destination`,body)).data;}

export async function getPendingCartOrders():Promise<{orders:Array<{id:string;itemIds:string[];quantities?:Record<string,number>}>}>{return (await api.get('/commerce/cart-state')).data;}
export type BuyerShippingAddress=CanadaDestination & {name:string;line1:string;line2:string;city:string;email:string};
export async function getBuyerAddress():Promise<{address:BuyerShippingAddress|null}>{return (await api.get('/commerce/buyer-address')).data;}
export async function saveBuyerAddress(id:string,body:{address:BuyerShippingAddress;expectedRevision:number;saveDefault:boolean;shareWithSeller?:boolean}):Promise<MarketplaceOrder>{return (await api.put(`/commerce/orders/${id}/shipping-address`,body)).data;}
export async function submitFeedback(body:{requestKey:string;category:string;details:string;sourcePath:string}):Promise<{id:string;saved:boolean}>{return (await api.post('/commerce/feedback',body,{timeout:20000})).data;}
export type SiteFeedback={id:string;category:string;details:string;sourcePath:string;reviewed:boolean;createdAt:string};
export async function listFeedback(offset=0):Promise<{items:SiteFeedback[]}>{return (await api.get('/commerce/feedback',{params:{offset}})).data;}
export async function reviewFeedback(id:string):Promise<{saved:boolean}>{return (await api.post(`/commerce/feedback/${id}/review`)).data;}

export async function removeUnavailableOrderItems(id:string,body:{expectedRevision:number;itemIds:string[]}):Promise<MarketplaceOrder>{return (await api.post(`/commerce/orders/${id}/remove-unavailable-items`,body,{timeout:20000})).data;}
export type SellerPolicyRow={user_id:string;username:string;enabled:boolean|null;tax_policy:'reviewed_no_tax'|'stripe_tax'|null;review_reference:string|null;product_tax_code:string|null;revision:number|null};
export async function listSellerPolicies():Promise<{items:SellerPolicyRow[]}>{return (await api.get('/commerce/seller-payment-policies')).data;}
export async function saveSellerPolicy(id:string,body:{expectedRevision:number;enabled:boolean;taxPolicy:string;reviewReference:string;productTaxCode:string|null}){return (await api.post(`/commerce/seller-payment-policies/${id}`,body)).data;}

export async function updateOrderReturn(id:string,body:{requestId:string;expectedRevision:number;action:'request'|'approve'|'decline'|'ship'|'receive';note?:string;carrier?:string;trackingNumber?:string}):Promise<MarketplaceOrder>{
    return (await api.post(`/commerce/orders/${id}/return-request`,body)).data;
}

export type ShipmentTrackingData={enabled:boolean;previewAvailable?:boolean;canEdit?:boolean;deliveryRevision?:number|null;carrier?:string|null;trackingNumber?:string|null;tracking:null|{provider:'17TRACK';state:'queued'|'active'|'review';status:string|null;events:Array<{at:string;description:string;location:string;stage:string|null}>;checkedAt:string|null;deliveredAt:string|null;deliveryVerified:boolean;verificationReason:string|null;error:string|null;trackingUrl:string}};
export async function getShipmentTracking(id:string):Promise<ShipmentTrackingData>{return (await api.get(`/commerce/orders/${id}/tracking`)).data;}
export async function refreshShipmentTracking(id:string):Promise<ShipmentTrackingData>{return (await api.post(`/commerce/orders/${id}/tracking/refresh`)).data;}
export type TrackingCorrection={requestId:string;expectedRevision:number;carrier:NonNullable<StripeTestDeliveryRequest['carrier']>;trackingNumber:string};
export async function correctShipmentTracking(id:string,body:TrackingCorrection):Promise<MarketplaceOrder>{return (await api.post(`/commerce/orders/${id}/tracking/correct`,body)).data;}
