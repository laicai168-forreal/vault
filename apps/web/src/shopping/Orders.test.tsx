import { configureStore } from "@reduxjs/toolkit";
import { Provider } from "react-redux";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import * as api from "../api/commerceApi";
import { MarketplaceOrder } from "../api/commerceApi";
import QuoteRequestForm from "./QuoteRequestForm";
import OrderDetailPage, { shippingAmountCents } from "./OrderDetailPage";
import SellerSetupPage from "./SellerSetupPage";
import OrdersPage from "./OrdersPage";

jest.mock("../api/commerceApi", () => ({ getBuyerAddress:async()=>({address:null}),getPendingCartOrders:async()=>({orders:[]}),
    getSellerPaymentSetup: jest.fn(), refreshSellerPaymentSetup: jest.fn(), startSellerPaymentSetup: jest.fn(),
    createMarketplaceOrder: jest.fn(), getMarketplaceOrder: jest.fn(), listMarketplaceOrders: jest.fn(),
    quoteMarketplaceOrder: jest.fn(), cancelMarketplaceOrder: jest.fn(), startStripeTestCheckout: jest.fn(), reconcileStripeTestCheckout: jest.fn(), cancelStripeTestCheckout: jest.fn(), refundStripeTestPayment: jest.fn(), updateStripeTestFulfillment: jest.fn(), getSellerProfile: jest.fn(), saveSellerProfile: jest.fn(),
    ownerCheckoutAction: jest.fn(), negotiateMarketplaceShipping: jest.fn(),
    commerceError: (error: Error) => error.message,
}));

const itemId = "11111111-1111-4111-8111-111111111111";
const order: MarketplaceOrder = {
    id: "22222222-2222-4222-8222-222222222222", status: "quote_requested", currency: "CAD",
    buyer: { id: "buyer", username: "Buyer" }, seller: { id: "seller", username: "Seller" }, viewerRole: "buying",
    deliveryMethod: "shipping", destination: { country: "CA", province: "BC", postalCode: "V6B 1A1" },
    itemSubtotalCents: 2010, shippingCents: null, taxCents: null, payableTotalCents: null, paymentsEnabled: false,
    quoteRevision: 0, quoteNote: "", quoteExpiresAt: null, reservedUntil: null,
    createdAt: "2026-11-23T12:00:00Z", updatedAt: "2026-11-23T12:00:00Z",
    items: [{ postId: itemId, title: "Little treasure", imageUrl: null, condition: "New", priceCents: 2010, currency: "CAD" }],
};
function Destination() { const location = useLocation(); return <div>Opened {location.pathname}</div>; }
function view(component: React.ReactNode, path = "/") {
    const store = configureStore({ reducer: { auth: () => ({ isAuthenticated: true }), user: () => ({ currentUser: { id: "buyer" } }) } });
    return render(<Provider store={store}><MemoryRouter initialEntries={[path]}><Routes>
        <Route path="/" element={component} /><Route path="/purchases/:orderId" element={path === "/" ? <Destination /> : component} />
    </Routes></MemoryRouter></Provider>);
}
beforeEach(() => {
    jest.resetAllMocks(); sessionStorage.clear();
    (api.getSellerPaymentSetup as jest.Mock).mockResolvedValue({ enabled: false, canOnboard: false, mode: "test", state: "disabled", accountLinked: false, paymentsEnabled: false, lastCheckedAt: null });
    Object.defineProperty(window, "crypto", { configurable: true, value: {
        subtle: { digest: jest.fn().mockResolvedValue(new Uint8Array([1, 2, 3]).buffer) },
        randomUUID: jest.fn().mockReturnValue("33333333-3333-4333-8333-333333333333"),
    } });
});

test("checkout return retries a webhook revision race without creating another payment", async () => {
    (api.ownerCheckoutAction as jest.Mock).mockRejectedValueOnce({ response: { status: 503 }, message: "Financial context changed" }).mockResolvedValueOnce(order);
    view(<OrderDetailPage />, `/purchases/${order.id}?checkout=returned`);
    expect(await screen.findByRole("heading", { name: "Order details" })).toBeInTheDocument();
    expect(api.ownerCheckoutAction).toHaveBeenCalledTimes(2);
    expect(api.ownerCheckoutAction).toHaveBeenLastCalledWith(order.id, "reconcile");
    expect(api.startStripeTestCheckout).not.toHaveBeenCalled();
});

test("checkout return bounds transient retries and offers a manual status check", async () => {
    (api.ownerCheckoutAction as jest.Mock).mockRejectedValue({ response: { status: 503 }, message: "Please retry" });
    view(<OrderDetailPage />, `/purchases/${order.id}?checkout=returned`);
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("Please retry"), { timeout: 2500 });
    expect(api.ownerCheckoutAction).toHaveBeenCalledTimes(3);
    (api.ownerCheckoutAction as jest.Mock).mockResolvedValue(order);
    fireEvent.click(screen.getByRole("button", { name: "Check order again" }));
    expect(await screen.findByRole("heading", { name: "Order details" })).toBeInTheDocument();
});

test('return page refreshes a pending payment into its verified receipt without creating checkout',async()=>{
    const connected={enabled:true,mode:'live',routeType:'connected',paymentId:'payment',state:'open',taxPolicy:'reviewed_no_tax',totalCents:null,taxCents:null} as api.OwnerCheckoutState;
    (api.ownerCheckoutAction as jest.Mock).mockResolvedValueOnce({...order,status:'reserved',ownerCheckout:connected})
        .mockResolvedValue({...order,status:'paid',ownerCheckout:{...connected,state:'paid',totalCents:2010,taxCents:0}});
    view(<OrderDetailPage/>,`/purchases/${order.id}?checkout=returned`);
    expect(await screen.findByText(/please don’t pay again/)).toBeInTheDocument();
    await waitFor(()=>expect(screen.getByText(/Payment confirmed/)).toBeInTheDocument(),{timeout:3000});
    expect(api.ownerCheckoutAction).toHaveBeenCalledTimes(2);
    expect(api.startStripeTestCheckout).not.toHaveBeenCalled();
});

test("buyer requests a Canada quote; retry uses the same idempotency key and saves no postal code locally", async () => {
    (api.createMarketplaceOrder as jest.Mock).mockRejectedValueOnce(new Error("Please retry")).mockResolvedValueOnce(order);
    view(<QuoteRequestForm itemIds={[itemId]} shippingSupported />);
    fireEvent.change(screen.getByLabelText("Province or territory"), { target: { value: "BC" } });
    fireEvent.change(screen.getByLabelText("Postal code"), { target: { value: "V6B1A1" } });
    fireEvent.click(screen.getByRole("button", { name: "Request a quote" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("Please retry");
    expect(JSON.stringify(sessionStorage)).not.toContain("V6B");
    fireEvent.click(screen.getByRole("button", { name: "Request a quote" }));
    expect(await screen.findByText(`Opened /purchases/${order.id}`)).toBeInTheDocument();
    const [first, second] = (api.createMarketplaceOrder as jest.Mock).mock.calls;
    expect(first[0].requestKey).toBe(second[0].requestKey);
    expect(first[0]).toEqual({ itemIds: [itemId], deliveryMethod: "shipping", destination: { country: "CA", province: "BC", postalCode: "V6B1A1" }, quantities: {[itemId]: 1}, requestKey: "33333333-3333-4333-8333-333333333333" });
});

test("buyer sees the persisted quote and must confirm cancellation", async () => {
    (api.getMarketplaceOrder as jest.Mock).mockResolvedValue({ ...order, status: "quoted", shippingCents: 1250, quoteRevision: 1 });
    (api.cancelMarketplaceOrder as jest.Mock).mockResolvedValue({ ...order, status: "cancelled" });
    view(<OrderDetailPage />, `/purchases/${order.id}`);
    expect(await screen.findByText("Quote ready")).toBeInTheDocument();
    expect(screen.getByText("CAD 32.60")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Online payment unavailable" })).toBeDisabled();
    fireEvent.click(screen.getByRole("button", { name: "Cancel request" }));
    expect(api.cancelMarketplaceOrder).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Yes, cancel request" }));
    expect(await screen.findByText("Cancelled")).toBeInTheDocument();
    expect(api.cancelMarketplaceOrder).toHaveBeenCalledWith(order.id);
});

test("seller submits one exact CAD delivery amount with quote revision control", async () => {
    (api.getMarketplaceOrder as jest.Mock).mockResolvedValue({ ...order, viewerRole: "selling" });
    (api.quoteMarketplaceOrder as jest.Mock).mockResolvedValue({ ...order, viewerRole: "selling", status: "quoted", shippingCents: 1450, quoteRevision: 1 });
    view(<OrderDetailPage />, `/purchases/${order.id}`);
    const input = await screen.findByLabelText("Combined shipping price (CAD)");
    fireEvent.change(input, { target: { value: "14.50" } });
    fireEvent.change(screen.getByLabelText("Delivery details (optional)"), { target: { value: "Tracked parcel for both finds" } });
    fireEvent.click(screen.getByRole("button", { name: "Propose shipping quote" }));
    await waitFor(() => expect(api.quoteMarketplaceOrder).toHaveBeenCalledWith(order.id, { shippingCents: 1450,itemSubtotalCents:order.itemSubtotalCents, note: "Tracked parcel for both finds", validHours: 24, expectedRevision: 0, parcel: null }));
    expect(await screen.findByText("Quote ready")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Online payment unavailable" })).toBeDisabled();
});

test("seller saves a complete optional packed estimate with the shipping quote", async () => {
    (api.getMarketplaceOrder as jest.Mock).mockResolvedValue({ ...order, viewerRole: "selling" });
    const parcel={weightGrams:500,lengthCm:20,widthCm:15,heightCm:10};
    (api.quoteMarketplaceOrder as jest.Mock).mockResolvedValue({ ...order, viewerRole: "selling", status:"quoted", shippingCents:1200,quoteParcel:parcel,quoteRevision:1 });
    view(<OrderDetailPage />, `/purchases/${order.id}`);
    fireEvent.change(await screen.findByLabelText("Combined shipping price (CAD)"),{target:{value:"12.00"}});
    fireEvent.change(screen.getByLabelText("Estimated packed weight (g)",{exact:false}),{target:{value:"500"}});
    for(const [label,value] of [["Estimated parcel length (cm)","20"],["Estimated parcel width (cm)","15"],["Estimated parcel height (cm)","10"]])fireEvent.change(screen.getByLabelText(label,{exact:false}),{target:{value}});
    fireEvent.click(screen.getByRole("button",{name:"Propose shipping quote"}));
    await waitFor(()=>expect(api.quoteMarketplaceOrder).toHaveBeenCalledWith(order.id,{shippingCents:1200,itemSubtotalCents:order.itemSubtotalCents,note:"",validHours:24,expectedRevision:0,parcel}));
    expect(await screen.findByRole("region",{name:"Quoted parcel estimate"})).toHaveTextContent("500 g");
});

test("seller setup requires an explicit save and never sends client privileges", async () => {
    const profile = { country: "CA", province: "", postalCode: "", enabled: false, canManage: true };
    (api.getSellerProfile as jest.Mock).mockResolvedValue(profile);
    (api.saveSellerProfile as jest.Mock).mockResolvedValue({ ...profile, province: "BC", postalCode: "V6B 1A1", enabled: true });
    view(<SellerSetupPage />);
    fireEvent.change(await screen.findByLabelText("Province or territory"), { target: { value: "BC" } });
    fireEvent.change(screen.getByLabelText("Origin postal code"), { target: { value: "V6B1A1" } });
    fireEvent.click(screen.getByLabelText("Accept quote requests for my CAD listings"));
    expect(api.saveSellerProfile).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Save seller settings" }));
    expect(await screen.findByText("Seller settings saved.")).toBeInTheDocument();
    expect(api.saveSellerProfile).toHaveBeenCalledWith({ country: "CA", province: "BC", postalCode: "V6B1A1", enabled: true });
});

test("ordinary buyers cannot self-enable a seller store in the UI", async () => {
    (api.getSellerProfile as jest.Mock).mockResolvedValue({ country: "CA", province: "", postalCode: "", enabled: false, canManage: false });
    view(<SellerSetupPage />);
    expect(await screen.findByText("More seller storefronts are coming")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Save seller settings" })).not.toBeInTheDocument();
});

test("buying and selling order tabs query only the chosen server-scoped role", async () => {
    (api.listMarketplaceOrders as jest.Mock).mockResolvedValue({ items: [order], total: 1 });
    view(<OrdersPage />);
    expect(await screen.findByText("Little treasure")).toBeInTheDocument();
    expect(api.listMarketplaceOrders).toHaveBeenCalledWith("buying", 0);
    fireEvent.click(screen.getByRole("button", { name: "Selling" }));
    await waitFor(() => expect(api.listMarketplaceOrders).toHaveBeenCalledWith("selling", 0));
    expect(await screen.findByText(/Buyer: Buyer/)).toBeInTheDocument();
});

test.each([["0", 0], ["14.50", 1450], ["0.10", 10], ["10000", 1000000], ["-1", null], ["1.234", null], ["1e3", null], ["10000.01", null]])(
    "delivery amount %s converts without accepting fractional cents", (value, expected) => {
        expect(shippingAmountCents(String(value))).toBe(expected);
    }
);

test("owner-only launch shows no commission deduction", async () => {
    (api.getMarketplaceOrder as jest.Mock).mockResolvedValue({ ...order, viewerRole: "selling", itemSubtotalCents: 10000, shippingCents: 2000, status: "quoted" });
    view(<OrderDetailPage />, `/purchases/${order.id}`);
    expect(await screen.findByRole("heading", { name: "Order summary" })).toBeInTheDocument();
    expect(screen.queryByText(/Garajoy commission/)).not.toBeInTheDocument();
    expect(screen.queryByRole("region", { name: "Seller fee estimate" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Online payment unavailable" })).toBeDisabled();
});


const stripeTest = { enabled: true, state: null, amountCents: null, expiresAt: null, commissionCents: 0, taxMode: "test_only_no_tax" } as const;

test("buyer opens hosted test checkout with revision only and sees an explicit sandbox label", async () => {
    (api.getMarketplaceOrder as jest.Mock).mockResolvedValue({ ...order, status: "quoted", stripeTest });
    (api.startStripeTestCheckout as jest.Mock).mockResolvedValue({ url: "https://checkout.stripe.com/c/pay/cs_test_fixture", mode: "test" });
    view(<OrderDetailPage />, `/purchases/${order.id}`);
    fireEvent.click(await screen.findByRole("button", { name: "Open Stripe test checkout" }));
    expect(await screen.findByRole("link", { name: "Continue on Stripe" })).toHaveAttribute("href", "https://checkout.stripe.com/c/pay/cs_test_fixture");
    expect(api.startStripeTestCheckout).toHaveBeenCalledWith(order.id, order.quoteRevision);
    expect(screen.getByText(/No real money or shipment/)).toBeInTheDocument();
});

test("returning from Stripe checks server status rather than assuming success", async () => {
    (api.reconcileStripeTestCheckout as jest.Mock).mockResolvedValue({ ...order, status: "reserved", stripeTest: { ...stripeTest, state: "open" } });
    view(<OrderDetailPage />, `/purchases/${order.id}?stripe_test=returned`);
    expect(await screen.findByRole("heading", { name: "Stripe test checkout" })).toBeInTheDocument();
    expect(api.reconcileStripeTestCheckout).toHaveBeenCalledWith(order.id);
    expect(screen.queryByText(/Test payment confirmed/)).not.toBeInTheDocument();
});

test("confirmed test payments show no real sale and cannot be started again", async () => {
    (api.getMarketplaceOrder as jest.Mock).mockResolvedValue({ ...order, stripeTest: { ...stripeTest, state: "succeeded" } });
    view(<OrderDetailPage />, `/purchases/${order.id}`);
    expect(await screen.findByText(/Test payment confirmed by Stripe/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Open Stripe test checkout" })).not.toBeInTheDocument();
});

test("seller cannot open buyer checkout", async () => {
    (api.getMarketplaceOrder as jest.Mock).mockResolvedValue({ ...order, viewerRole: "selling", stripeTest });
    view(<OrderDetailPage />, `/purchases/${order.id}`);
    expect(await screen.findByRole("heading", { name: "Stripe test checkout" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Open Stripe test checkout" })).not.toBeInTheDocument();
});

test("checkout errors remain retryable and unsafe redirect responses cannot become links", async () => {
    (api.getMarketplaceOrder as jest.Mock).mockResolvedValue({ ...order, status: "quoted", stripeTest });
    (api.startStripeTestCheckout as jest.Mock).mockResolvedValue({ url: "https://checkout.stripe.com.attacker.test/pay", mode: "test" });
    view(<OrderDetailPage />, `/purchases/${order.id}`);
    fireEvent.click(await screen.findByRole("button", { name: "Open Stripe test checkout" }));
    expect(await screen.findByText("Invalid Stripe checkout destination")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: "Continue on Stripe" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Open Stripe test checkout" })).toBeEnabled();
});


const attemptId = "44444444-4444-4444-8444-444444444444";

test("seller confirms a full test refund and sends only the saved attempt identity", async () => {
    const paid = { ...order, viewerRole: "selling", status: "quoted", stripeTest: { ...stripeTest, state: "succeeded", attemptId, amountCents: 2750, canCancelOrder: false } };
    (api.getMarketplaceOrder as jest.Mock).mockResolvedValue(paid);
    (api.refundStripeTestPayment as jest.Mock).mockResolvedValue({ ...paid, stripeTest: { ...paid.stripeTest, canCancelOrder: true, refund: { state: "succeeded", amountCents: 2750 } } });
    view(<OrderDetailPage />, `/purchases/${order.id}`);
    fireEvent.click(await screen.findByRole("button", { name: "Refund test payment" }));
    expect(api.refundStripeTestPayment).not.toHaveBeenCalled();
    expect(screen.getByText(/Refund the full test payment of CAD 27.50/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Confirm full test refund" }));
    expect(await screen.findByText(/Test refund confirmed by Stripe: CAD 27.50/)).toBeInTheDocument();
    expect(api.refundStripeTestPayment).toHaveBeenCalledWith(order.id, attemptId);
    expect(screen.queryByRole("button", { name: "Refund test payment" })).not.toBeInTheDocument();
});

test("buyer cannot refund a payment or cancel a paid request directly", async () => {
    (api.getMarketplaceOrder as jest.Mock).mockResolvedValue({ ...order, stripeTest: { ...stripeTest, state: "succeeded", attemptId, canCancelOrder: false } });
    view(<OrderDetailPage />, `/purchases/${order.id}`);
    expect(await screen.findByText(/Test payment confirmed by Stripe/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Refund test payment" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancel request" })).not.toBeInTheDocument();
});

test("open checkout cancellation is explicit and updates from the provider result", async () => {
    const open = { ...order, status: "reserved", stripeTest: { ...stripeTest, state: "open", attemptId, canCancelOrder: false } };
    (api.getMarketplaceOrder as jest.Mock).mockResolvedValue(open);
    (api.cancelStripeTestCheckout as jest.Mock).mockResolvedValue({ ...open, status: "quoted", stripeTest: { ...open.stripeTest, state: "expired", canCancelOrder: true } });
    view(<OrderDetailPage />, `/purchases/${order.id}`);
    fireEvent.click(await screen.findByRole("button", { name: "Cancel test checkout" }));
    expect(api.cancelStripeTestCheckout).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Confirm test checkout cancellation" }));
    expect(await screen.findByText(/Test checkout expired/)).toBeInTheDocument();
    expect(api.cancelStripeTestCheckout).toHaveBeenCalledWith(order.id, attemptId);
});

test("uncertain cancellation shows retry without a resume payment button", async () => {
    (api.getMarketplaceOrder as jest.Mock).mockResolvedValue({ ...order, status: "reserved", stripeTest: { ...stripeTest, state: "open", attemptId, cancelRequested: true, canCancelOrder: false } });
    view(<OrderDetailPage />, `/purchases/${order.id}`);
    expect(await screen.findByRole("button", { name: "Retry cancelling test checkout" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Open Stripe test checkout" })).not.toBeInTheDocument();
});

test("pending refund never claims completed refund and cannot create a second one", async () => {
    (api.getMarketplaceOrder as jest.Mock).mockResolvedValue({ ...order, viewerRole: "selling", stripeTest: { ...stripeTest, state: "succeeded", attemptId, canCancelOrder: false, refund: { state: "pending", amountCents: 2750 } } });
    view(<OrderDetailPage />, `/purchases/${order.id}`);
    expect(await screen.findByText(/Test refund is processing/)).toBeInTheDocument();
    expect(screen.queryByText(/Test refund confirmed by Stripe/)).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Refund test payment" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Quote this bundle" })).not.toBeInTheDocument();
});


test("opening a checkout immediately refreshes its cancellable session identity", async () => {
    (api.getMarketplaceOrder as jest.Mock).mockResolvedValueOnce({ ...order, status: "quoted", stripeTest })
        .mockResolvedValue({ ...order, status: "reserved", stripeTest: { ...stripeTest, state: "open", attemptId, canCancelOrder: false } });
    (api.startStripeTestCheckout as jest.Mock).mockResolvedValue({ url: "https://checkout.stripe.com/c/pay/cs_test_fixture", mode: "test" });
    view(<OrderDetailPage />, `/purchases/${order.id}`);
    fireEvent.click(await screen.findByRole("button", { name: "Open Stripe test checkout" }));
    expect(await screen.findByRole("button", { name: "Cancel test checkout" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Continue on Stripe" })).toBeInTheDocument();
});


const testAddress = { name: "Synthetic Buyer", line1: "123 Test Street", line2: "Unit 2", city: "Test City", province: "BC", postalCode: "V6B 1A1", country: "CA" } as const;
const testParcel = { weightGrams: 500, lengthCm: 25, widthCm: 20, heightCm: 10 };
const deliveryReady = { deliveryAddress: testAddress, state: "awaiting_dispatch", label: "Test order paid · Awaiting shipment", revision: 1, carrier: null, trackingNumber: null, shippedAt: null, receivedAt: null, returnedAt: null } as const;

test("seller reviews one test shipment for the whole bundle before saving", async () => {
    const value = { ...order, viewerRole: "selling", stripeTest: { ...stripeTest, state: "succeeded", attemptId, canCancelOrder: false, fulfillment: deliveryReady } };
    (api.getMarketplaceOrder as jest.Mock).mockResolvedValue(value);
    (api.updateStripeTestFulfillment as jest.Mock).mockResolvedValue({ ...value, stripeTest: { ...value.stripeTest, fulfillment: { ...deliveryReady, state: "shipped", revision: 2, label: "Test shipment recorded", carrier: "canada_post", trackingNumber: "TEST-TRACK-0001" } } });
    view(<OrderDetailPage />, `/purchases/${order.id}`);
    fireEvent.change(await screen.findByLabelText("Carrier"), { target: { value: "canada_post" } });
    fireEvent.change(screen.getByLabelText("Tracking reference"), { target: { value: "TEST-TRACK-0001" } });
    fireEvent.change(screen.getByLabelText("Packed weight (g)"), { target: { value: "500" } });
    fireEvent.change(screen.getByLabelText("Parcel length (cm)"), { target: { value: "25" } });
    fireEvent.change(screen.getByLabelText("Parcel width (cm)"), { target: { value: "20" } });
    fireEvent.change(screen.getByLabelText("Parcel height (cm)"), { target: { value: "10" } });
    fireEvent.change(screen.getByLabelText("Booked through"), { target: { value: "stallion" } });
    expect(screen.getByRole("region", { name: "Checkout delivery address" })).toHaveTextContent("123 Test Street");
    fireEvent.click(screen.getByRole("button", { name: "Review test shipment" }));
    expect(api.updateStripeTestFulfillment).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole("button", { name: "Confirm test delivery action" }));
    expect(await screen.findByText("TEST-TRACK-0001")).toBeInTheDocument();
    expect(api.updateStripeTestFulfillment).toHaveBeenCalledWith(order.id, { attemptId, expectedRevision: 1, action: "dispatch", carrier: "canada_post", trackingNumber: "TEST-TRACK-0001", bookingProvider: "stallion", serviceName: "", parcel: testParcel });
});

test("buyer sees tracking and confirms receipt but cannot dispatch", async () => {
    const value = { ...order, stripeTest: { ...stripeTest, state: "succeeded", attemptId, canCancelOrder: false, fulfillment: { ...deliveryReady, state: "shipped", label: "Test shipment recorded", revision: 2, carrier: "canada_post", trackingNumber: "TEST-TRACK-0001" } } };
    (api.getMarketplaceOrder as jest.Mock).mockResolvedValue(value);
    (api.updateStripeTestFulfillment as jest.Mock).mockResolvedValue({ ...value, stripeTest: { ...value.stripeTest, fulfillment: { ...value.stripeTest.fulfillment, state: "received", revision: 3, label: "Test receipt confirmed" } } });
    view(<OrderDetailPage />, `/purchases/${order.id}`);
    fireEvent.click(await screen.findByRole("button", { name: "Confirm test receipt" }));
    expect(screen.queryByRole("button", { name: "Review test shipment" })).not.toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Confirm test delivery action" }));
    expect(await screen.findAllByText("Test receipt confirmed")).toHaveLength(2);
    expect(api.updateStripeTestFulfillment).toHaveBeenCalledWith(order.id, { attemptId, expectedRevision: 2, action: "receive" });
});

test("refunded dispatched bundle requires seller-confirmed return before restocking", async () => {
    (api.getMarketplaceOrder as jest.Mock).mockResolvedValue({ ...order, viewerRole: "selling", stripeTest: { ...stripeTest, state: "succeeded", attemptId, canCancelOrder: false, refund: { state: "succeeded", amountCents: 2750 }, fulfillment: { ...deliveryReady, state: "shipped", label: "Test shipment recorded", revision: 2 } } });
    view(<OrderDetailPage />, `/purchases/${order.id}`);
    expect(await screen.findByRole("button", { name: "Record test return" })).toBeInTheDocument();
    expect(screen.getByText("Test refund confirmed · Return pending")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancel request" })).not.toBeInTheDocument();
});

test("pickup confirmation belongs to the buyer and includes the whole order", async () => {
    const value = { ...order, deliveryMethod: "pickup", stripeTest: { ...stripeTest, state: "succeeded", attemptId, canCancelOrder: false, fulfillment: { ...deliveryReady, state: "awaiting_pickup", label: "Test order paid · Awaiting pickup" } } };
    (api.getMarketplaceOrder as jest.Mock).mockResolvedValue(value);
    (api.updateStripeTestFulfillment as jest.Mock).mockResolvedValue({ ...value, stripeTest: { ...value.stripeTest, fulfillment: { ...value.stripeTest.fulfillment, state: "picked_up", label: "Test pickup confirmed", revision: 2 } } });
    view(<OrderDetailPage />, `/purchases/${order.id}`);
    fireEvent.click(await screen.findByRole("button", { name: "Confirm test pickup" }));
    fireEvent.click(screen.getByRole("button", { name: "Confirm test delivery action" }));
    expect(await screen.findAllByText("Test pickup confirmed")).toHaveLength(2);
    expect(api.updateStripeTestFulfillment).toHaveBeenCalledWith(order.id, { attemptId, expectedRevision: 1, action: "pickup" });
});

test("tracking links are rejected before a shipment is submitted", async () => {
    (api.getMarketplaceOrder as jest.Mock).mockResolvedValue({ ...order, viewerRole: "selling", stripeTest: { ...stripeTest, state: "succeeded", attemptId, canCancelOrder: false, fulfillment: deliveryReady } });
    view(<OrderDetailPage />, `/purchases/${order.id}`);
    fireEvent.change(await screen.findByLabelText("Carrier"), { target: { value: "other" } });
    fireEvent.change(screen.getByLabelText("Tracking reference"), { target: { value: "https://attacker.test" } });
    fireEvent.click(screen.getByRole("button", { name: "Review test shipment" }));
    expect(await screen.findByText("Choose a carrier and enter a tracking reference without links.")).toBeInTheDocument();
    expect(api.updateStripeTestFulfillment).not.toHaveBeenCalled();
});

test("missing historical checkout address prevents seller dispatch form", async () => {
    (api.getMarketplaceOrder as jest.Mock).mockResolvedValue({ ...order, viewerRole: "selling", stripeTest: { ...stripeTest, state: "succeeded", attemptId, fulfillment: { ...deliveryReady, deliveryAddress: null } } });
    view(<OrderDetailPage />, `/purchases/${order.id}`);
    await screen.findByText(/no complete checkout delivery address/);
    expect(screen.queryByLabelText("Carrier")).not.toBeInTheDocument();
    expect(api.updateStripeTestFulfillment).not.toHaveBeenCalled();
});

test("buyer can read the checkout address but cannot edit parcel or booking provider", async () => {
    (api.getMarketplaceOrder as jest.Mock).mockResolvedValue({ ...order, stripeTest: { ...stripeTest, state: "succeeded", attemptId, fulfillment: deliveryReady } });
    view(<OrderDetailPage />, `/purchases/${order.id}`);
    expect(await screen.findByRole("region", { name: "Checkout delivery address" })).toHaveTextContent("Unit 2");
    expect(screen.queryByLabelText("Packed weight (g)")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("Booked through")).not.toBeInTheDocument();
});

test("funded receipt stays visible after refund and the order cannot be requoted", async () => {
    const value = { ...order, status: "refunded", viewerRole: "selling", fundedReceipt: { paymentId: attemptId, mode: "test", rehearsal: true, state: "refunded", paymentState: "refunded", currency: "CAD", itemSubtotalCents:2010,shippingCents:1000,taxCents:0,totalCents:3010,commissionCents:0,paidAt:"2026-11-24T12:00:00Z" }, stripeTest: { ...stripeTest, state:"succeeded", attemptId, canCancelOrder:false } };
    (api.getMarketplaceOrder as jest.Mock).mockResolvedValue(value);
    view(<OrderDetailPage />, `/purchases/${order.id}`);
    expect(await screen.findByRole("region", { name:"Funded order receipt" })).toHaveTextContent("Rehearsal receipt");
    expect(screen.getByRole("region", { name:"Funded order receipt" })).toHaveTextContent("30.10");
    expect(screen.getByText("Rehearsal · Refunded")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name:"Cancel request" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name:"Propose shipping quote" })).not.toBeInTheDocument();
});

test("eligible ordinary seller can edit their storefront without moderation controls", async () => {
    (api.getSellerProfile as jest.Mock).mockResolvedValue({ country: "CA", province: "BC", postalCode: "V6B1A1", enabled: true, canManage: true, canReviewReports: false });
    view(<SellerSetupPage />);
    expect(await screen.findByRole("button", { name: "Save seller settings" })).toBeInTheDocument();
    expect(screen.queryByText("Order concerns")).not.toBeInTheDocument();
});
