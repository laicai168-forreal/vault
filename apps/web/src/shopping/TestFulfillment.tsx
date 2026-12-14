import {nonNegativeMeasurement} from './parcelInput';
import { FormEvent, useState } from "react";
import { commerceError, MarketplaceOrder, ShippingParcel, StripeTestDeliveryRequest, updateStripeTestFulfillment } from "../api/commerceApi";
import { parcelInputs } from "./ShippingNegotiation";

const carriers: Record<string, string> = { canada_post: "Canada Post", ups: "UPS", fedex: "FedEx", purolator: "Purolator", uniuni: "UniUni", dragonfly: "Dragonfly / Intelcom", other: "Other carrier" };
const providers: Record<string, string> = { direct: "Direct with carrier", stallion: "Stallion Express", manual: "Other shipping provider" };

export default function TestFulfillment({ order, onUpdated, saveDelivery }: { order: MarketplaceOrder; onUpdated: (order: MarketplaceOrder) => void; saveDelivery?: (body: StripeTestDeliveryRequest) => Promise<MarketplaceOrder> }) {
    const [carrier, setCarrier] = useState("");
    const [tracking, setTracking] = useState("");
    const [provider, setProvider] = useState("direct");
    const [serviceName, setServiceName] = useState("");
    const [measurements, setMeasurements] = useState(()=>parcelInputs(order.quoteParcel));
    const [confirm, setConfirm] = useState<StripeTestDeliveryRequest["action"] | null>(null);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const payment = order.stripeTest;
    const testing=order.ownerCheckout?.mode!=="live" && order.fundedReceipt?.mode!=="live";
    const delivery = payment?.fulfillment;
    if (!payment?.attemptId || !delivery) return null;
    const seller = order.viewerRole === "selling";
    const refund = payment.refund;
    const address = delivery.deliveryAddress;
    function parcel(): ShippingParcel | null {
        const values = Object.fromEntries(Object.entries(measurements).map(([k, v]) => [k, Number(v)]));
        if (Object.entries(values).some(([k, v]) => !Number.isInteger(v) || v < 1 || v > (k === "weightGrams" ? 30000 : 150))) return null;
        return values as ShippingParcel;
    }
    const actionsBlocked=!!order.ownerCheckout?.errorCode||!!order.ownerCheckout?.financialReview?.requiresReview||!!(order.ownerCheckout?.returnRequest&&!['declined','received'].includes(order.ownerCheckout.returnRequest.state));
    const canReturn = !actionsBlocked && seller && refund?.state === "succeeded" && ["shipped", "received", "picked_up"].includes(delivery.state);
    function reviewDispatch(event: FormEvent) {
        event.preventDefault();
        if (!carrier || !/^[A-Za-z0-9][A-Za-z0-9 -]{3,79}$/.test(tracking.trim())) {
            setError("Choose a carrier and enter a tracking reference without links."); return;
        }
        if (!address || !parcel()) { setError("Check the checkout address and enter the packed parcel weight and dimensions."); return; }
        setError(""); setConfirm("dispatch");
    }
    async function submit() {
        if (busy || !confirm || !payment?.attemptId || !delivery) return;
        setBusy(true); setError("");
        const body: StripeTestDeliveryRequest = { attemptId: payment.attemptId, expectedRevision: delivery.revision, action: confirm };
        if (confirm === "dispatch") {
            body.carrier = carrier as StripeTestDeliveryRequest["carrier"]; body.trackingNumber = tracking.trim();
            body.bookingProvider = provider as StripeTestDeliveryRequest["bookingProvider"]; body.serviceName = serviceName.trim(); body.parcel = parcel()!;
        }
        try { onUpdated(await (saveDelivery ? saveDelivery(body) : updateStripeTestFulfillment(order.id, body))); setConfirm(null); }
        catch (failure) { setError(commerceError(failure)); }
        finally { setBusy(false); }
    }
    return <section id="order-delivery" className="checkout-card" aria-label={testing?"Test order delivery":"Order delivery"}>
        <h2>{testing?"Test order delivery":seller&&delivery.state==="awaiting_dispatch"?"Ship this bundle":"Order delivery"}</h2>
        <p role="status">{delivery.label}</p>
        {delivery.state==="awaiting_dispatch" && <p>{testing?"This is a rehearsal. No real shipment or label is created.":seller?"Buy a shipping label with your carrier, then record the shipment here. This form does not purchase a label.":"The seller will add the carrier and tracking number here after shipping."}</p>}
        <div className="shipment-details" aria-label="Shipment details">
        {delivery.trackingNumber && <dl><dt>Carrier</dt><dd>{carriers[delivery.carrier || ""] || "Other carrier"}</dd><dt>Tracking reference</dt><dd>{delivery.trackingNumber}</dd></dl>}
        {delivery.bookingProvider && <p>Booked through {providers[delivery.bookingProvider]}{delivery.serviceName ? ` · ${delivery.serviceName}` : ""}</p>}
        {delivery.parcel && <p>Packed parcel: {delivery.parcel.weightGrams} g · {delivery.parcel.lengthCm} × {delivery.parcel.widthCm} × {delivery.parcel.heightCm} cm</p>}
        {delivery.shippedAt && <p>{testing?"Test shipment recorded":"Shipment recorded"} {new Date(delivery.shippedAt).toLocaleString()}</p>}
        </div>
        {order.deliveryMethod === "shipping" && (address ? <section aria-label="Checkout delivery address">
            <h3>Deliver this bundle to</h3><address>{address.name}<br />{address.line1}<br />{address.line2 && <>{address.line2}<br /></>}{address.city}, {address.province} {address.postalCode}<br />Canada</address>
            <small>{testing?"Saved from the paid Stripe test checkout.":"Saved from the paid Stripe checkout."} Address completeness was checked; carrier deliverability is not verified. If it is wrong, contact the seller before shipment. A chat message does not change this address.</small>
        </section> : <p role="alert">{testing?"This older test order has no complete checkout delivery address. Do not ship it. Use a new test checkout after resolving/refunding it.":"This order has no verified delivery address. Do not ship it; resolve its payment and address first."}</p>)}
        {delivery.receivedAt && <p>Buyer confirmed {new Date(delivery.receivedAt).toLocaleString()}</p>}
        {!actionsBlocked && seller && address && delivery.state === "awaiting_dispatch" && !refund && <form onSubmit={reviewDispatch}>
            <p>Record one shipment for all {order.items.length} items in this bundle.</p>
            <h3>Pack the complete bundle</h3>
            <ul>{order.items.map(item => <li key={item.postId}>1 × {item.title}</li>)}</ul>
            <p>Measure the outer parcel after packing, including protection for the items. Buy a label in your shipping provider’s account using this delivery address, then record its carrier and tracking here. No label is purchased by this form.</p>
            {([['weightGrams','Packed weight (g)'],['lengthCm','Parcel length (cm)'],['widthCm','Parcel width (cm)'],['heightCm','Parcel height (cm)']] as const).map(([key,label]) => <label key={key}>{label}<input required type="number" min={1} max={key === "weightGrams" ? 30000 : 150} step={1} value={measurements[key]} disabled={busy} onChange={e => setMeasurements(v => ({ ...v, [key]: nonNegativeMeasurement(e.target.value) }))} /></label>)}
            <label>Booked through<select required value={provider} disabled={busy} onChange={e => setProvider(e.target.value)}>{Object.entries(providers).map(([value,label]) => <option key={value} value={value}>{label}</option>)}</select></label>
            <label>Carrier<select required value={carrier} disabled={busy} onChange={event => setCarrier(event.target.value)}><option value="">Choose carrier</option>{Object.entries(carriers).map(([value, label]) => <option key={value} value={value}>{label}</option>)}</select></label>
            <label>Service name (optional)<input maxLength={80} value={serviceName} disabled={busy} onChange={e => setServiceName(e.target.value)} placeholder="Service shown on your label" /></label>
            <label>Tracking reference<input required maxLength={80} value={tracking} disabled={busy} onChange={event => setTracking(event.target.value)} placeholder={testing?"e.g. TEST-TRACK-0001":"Carrier tracking reference"} /></label>
            <button className="shop-button secondary" disabled={busy}>{testing?"Review test shipment":"Review shipment"}</button>
        </form>}
        {!actionsBlocked && !seller && !refund && delivery.state === "shipped" && <button className="shop-button secondary" disabled={busy} onClick={() => setConfirm("receive")}>{testing?"Confirm test receipt":"Confirm receipt"}</button>}
        {!actionsBlocked && !seller && !refund && delivery.state === "awaiting_pickup" && <button className="shop-button secondary" disabled={busy} onClick={() => setConfirm("pickup")}>{testing?"Confirm test pickup":"Confirm pickup"}</button>}
        {canReturn && <button className="shop-button secondary" disabled={busy} onClick={() => setConfirm("return")}>{testing?"Record test return":"Record complete return"}</button>}
        {refund && delivery.state !== "cancelled" && delivery.state !== "returned" && <p>A refund does not automatically make dispatched items available again. Record the complete return before releasing this bundle.</p>}
        {confirm && <div className="cancel-order-confirm">
            <p>{confirm === "dispatch" ? `Record one ${testing?"test ":""}parcel for all ${order.items.length} items, booked through ${providers[provider]} and delivered by ${carriers[carrier]}? The address and shipping charge stay as paid.` : confirm === "return" ? "Confirm the entire bundle is back before making these items available again?" : (testing?"Confirm every item in this test bundle has been received?":"Confirm every item in this bundle has been received?")}</p>
            <button className="shop-button secondary" disabled={busy} onClick={submit}>{busy ? "Saving…" : testing?"Confirm test delivery action":confirm==="dispatch"?"Mark as shipped":confirm==="return"?"Confirm complete return":"Confirm received"}</button>
            <button className="shop-button quiet" disabled={busy} onClick={() => setConfirm(null)}>Keep current state</button>
        </div>}
        {error && <p role="alert" className="shopping-warning">{error}</p>}
    </section>;
}
