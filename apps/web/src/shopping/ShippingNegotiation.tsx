import { useState } from "react";
import { commerceError, MarketplaceOrder, negotiateMarketplaceShipping, ShippingParcel } from "../api/commerceApi";

export const parcelLabels = [
    ["weightGrams", "Estimated packed weight (g)"], ["lengthCm", "Estimated parcel length (cm)"],
    ["widthCm", "Estimated parcel width (cm)"], ["heightCm", "Estimated parcel height (cm)"],
] as const;
export type ParcelInputs = Record<keyof ShippingParcel, string>;
export function parcelInputs(value?: ShippingParcel | null): ParcelInputs {
    return Object.fromEntries(parcelLabels.map(([key])=>[key,value ? String(value[key]) : ""])) as ParcelInputs;
}

export default function ShippingNegotiation({ order, locked, onUpdated }: { order: MarketplaceOrder; locked: boolean; onUpdated: (order: MarketplaceOrder)=>void }) {
    const [busy,setBusy]=useState(false),[error,setError]=useState("");
    const [hours,setHours]=useState<1|4|24>(24);
    const [confirm,setConfirm]=useState<"hold"|"release_hold"|"request_quote"|null>(null);
    const seller=order.viewerRole==="selling";
    const unpaid=["quote_requested","quoted","quote_expired","reserved","reservation_expired"].includes(order.status);
    if(!unpaid)return null;
    async function submit() {
        if(busy || !confirm)return;setBusy(true);setError("");
        try {onUpdated(await negotiateMarketplaceShipping(order.id,{action:confirm,expectedRevision:order.quoteRevision,...(confirm==="hold"?{holdHours:hours}:{})}));setConfirm(null);}
        catch(e){setError(commerceError(e));}finally{setBusy(false);}
    }
    return <section id="bundle-hold" className="checkout-card garajoy-form" aria-label="Bundle hold">
        <h2>{seller?"Hold items for this buyer":"Item availability & seller hold"}</h2>
        <p>A hold temporarily keeps this entire bundle for this buyer, so other buyers cannot purchase it. It does not take payment or confirm a shipment.</p>
        {order.negotiationHoldUntil ? <p role="status">The seller is holding this complete bundle until {new Date(order.negotiationHoldUntil).toLocaleString()}. This is not a purchase.</p>
            : <p>These items are available to other buyers until the seller places a hold or you open checkout.</p>}
        {locked ? <p>Checkout is already open or being checked. Close the unpaid checkout below and wait for confirmation before changing the quote or hold.</p> : <>
            {seller ? <>
                <label>Hold this bundle for<select value={hours} disabled={busy} onChange={e=>setHours(Number(e.target.value) as 1|4|24)}><option value={1}>1 hour</option><option value={4}>4 hours</option><option value={24}>24 hours</option></select></label>
                <button className="shop-button secondary" disabled={busy} onClick={()=>setConfirm("hold")}>{order.negotiationHoldUntil?"Extend bundle hold":"Hold complete bundle"}</button>
                {order.negotiationHoldUntil && <button className="shop-button quiet" disabled={busy} onClick={()=>setConfirm("release_hold")}>Release bundle hold</button>}
            </> : order.shippingCents!==null ? <button className="shop-button secondary" disabled={busy} onClick={()=>setConfirm("request_quote")}>Request a revised delivery quote</button> : <p role="status">Waiting for the seller’s delivery quote. You can leave and return to this order later.</p>}
            {confirm && <div className="cancel-order-confirm"><p>{confirm==="request_quote"?"Withdraw the current delivery quote and wait for a revised quote? The old total can no longer be used to open checkout.":confirm==="release_hold"?"Release every item in this bundle for other buyers? No payment is taken.":`Hold all ${order.items.length} items for this buyer for ${hours} hours while you estimate delivery? The hold ends automatically if they do not proceed.`}</p><button className="shop-button secondary" disabled={busy} onClick={submit}>{busy?"Saving…":confirm==="hold"?"Confirm hold":confirm==="release_hold"?"Confirm release":"Request new quote"}</button><button className="shop-button quiet" disabled={busy} onClick={()=>setConfirm(null)}>Go back</button></div>}
        </>}
        {error && <p role="alert">{error}</p>}
    </section>;
}
