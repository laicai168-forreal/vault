import {parkCartOrder,quantityFor} from './cart';
import {postalError} from './canadianPostal';
import { FormEvent, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { CanadaDestination, commerceError, createMarketplaceOrder } from "../api/commerceApi";
import CanadaDestinationFields from "./CanadaDestinationFields";

export default function QuoteRequestForm({ itemIds, shippingSupported, pickupSupported=true, compact = false, disabled=false, onRefresh }: { itemIds: string[]; shippingSupported: boolean; pickupSupported?:boolean; compact?: boolean; disabled?:boolean; onRefresh?:()=>void }) {
    const navigate = useNavigate();
    const [destination, setDestination] = useState<CanadaDestination>({ country: "CA", province: "", postalCode: "" });
    const method = "shipping" as const;
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const pending = useRef<{ signature: string; key: string } | undefined>(undefined);

    const unavailable=disabled||!shippingSupported||!itemIds.length;
    async function submit(event: FormEvent) {
        event.preventDefault();
        if (busy||unavailable) return;
        const validation=postalError(destination.postalCode,destination.province);if(validation){setError(validation);return;}
        setBusy(true); setError("");
        const payload = { quantities:Object.fromEntries(itemIds.map(id=>[id,quantityFor(id)])), itemIds: [...itemIds].sort(), destination: { ...destination, postalCode: destination.postalCode.replace(/\s/g, "").toUpperCase() }, deliveryMethod: method };
        const signature = JSON.stringify(payload);
        try {
            // Persist only an opaque digest and idempotency UUID for an ambiguous
            // network retry, never the buyer's postal code or address.
            const digest = await window.crypto.subtle.digest("SHA-256", new TextEncoder().encode(signature));
            const storageKey = "garajoy.pending-quote." + Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
            if (pending.current?.signature !== signature) {
                let key: string | null = null;
                try { key = sessionStorage.getItem(storageKey); } catch { /* In-memory retry remains available. */ }
                if (!key || !/^[a-f0-9-]{36}$/i.test(key)) key = window.crypto.randomUUID();
                pending.current = { signature, key };
                try { sessionStorage.setItem(storageKey, key); } catch { /* Private browsing may disallow storage. */ }
            }
            const order = await createMarketplaceOrder({ ...payload, requestKey: pending.current.key });
            try { sessionStorage.removeItem(storageKey); } catch { /* No sensitive data was stored. */ }
            try{parkCartOrder(order.id,order.buyer.id,itemIds);}catch{/* The durable order is already saved; do not create it again for a cart storage failure. */}
            navigate(`/purchases/${order.id}`);
        } catch (failure) { setError(commerceError(failure)); }
        finally { setBusy(false); }
    }

    const form = <form className="quote-request-form" onSubmit={submit}>
        <h3>Get a seller-confirmed quote</h3>
        <p>Request shipping without paying. Discuss it in chat while the seller estimates the packed parcel and confirms the shipping charge.</p>
        <CanadaDestinationFields value={destination} onChange={setDestination} disabled={busy||unavailable} shipping />
        <small>Only your province and postal code are shared with this seller for quoting. No street address or payment details are needed yet.</small>
        {!shippingSupported&&<p role="status">These items cannot all be shipped together. For local meetup, chat with the seller instead of checking out.</p>}{error && <div role="alert" className="shopping-warning">{error}{onRefresh&&<button type="button" className="shop-button quiet" onClick={onRefresh}>Refresh item status</button>}</div>}
        <button className="shop-button primary" disabled={busy||unavailable}>{busy ? "Saving request…" : "Request a quote"}</button>
        <small>A request holds all items for 24 hours without charging you. The seller can adjust the hold while you discuss delivery. Review the final quote before paying.</small>
    </form>;
    return compact ? <details className="bundle-quote-disclosure"><summary>{itemIds.length===1?'Request a shipping quote':'Request a delivery quote for this bundle'}</summary>{form}</details> : form;
}
