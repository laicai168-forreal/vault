import { useState } from "react";
import { commerceError, MarketplaceOrder, refreshStripeTestAccounting } from "../api/commerceApi";
import { money } from "./listings";

export default function TestPaymentSummary({ order, onUpdated, checkDetails, taxIncluded = false }: { order: MarketplaceOrder; onUpdated: (order: MarketplaceOrder) => void; checkDetails?: () => Promise<MarketplaceOrder>; taxIncluded?: boolean }) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const payment = order.stripeTest;
    const live=order.ownerCheckout?.mode==="live" || order.fundedReceipt?.mode==="live";
    if (order.viewerRole !== "selling" || !payment?.attemptId || !["succeeded", "review"].includes(payment.state || "")) return null;
    const value = payment.accounting;
    const amount = (cents: number | null) => cents === null ? "Not confirmed" : money(cents, "CAD");
    async function refresh() {
        if (busy || !payment?.attemptId) return;
        setBusy(true); setError("");
        try { onUpdated(await (checkDetails ? checkDetails() : refreshStripeTestAccounting(order.id, payment.attemptId))); }
        catch (failure) { setError(commerceError(failure)); }
        finally { setBusy(false); }
    }
    return <section className="checkout-card" aria-label={live?"Seller payment summary":"Seller test payment summary"}>
        <h2>Seller payment summary</h2>
        <p>{live?"Garajoy commission is zero. Stripe balance changes are not confirmation of a bank payout.":"Stripe sandbox only. No real money or bank payout. Garajoy commission is zero."}</p>
        {value ? <>
            <p role="status">{value.state === "ready" ? "Stripe balance details checked" : value.state === "pending" ? "Waiting for Stripe fee or refund details" : "Payment accounting needs review"}</p>
            <dl>
                <dt>Buyer paid, including shipping</dt><dd>{amount(value.capturedCents)}</dd>
                <dt>Garajoy commission</dt><dd>CAD 0.00</dd>
                <dt>Stripe processing fee</dt><dd>{amount(value.processingFeeCents)}</dd>
                <dt>Payment added to Stripe balance</dt><dd>{amount(value.paymentNetCents)}</dd>
                <dt>Amount refunded to buyer</dt><dd>{amount(value.refundedCents)}</dd>
                <dt>Refund fee or fee credit</dt><dd>{amount(value.refundFeeCents)}</dd>
                <dt>Refund change to Stripe balance</dt><dd>{amount(value.refundBalanceImpactCents)}</dd>
                <dt>Combined Stripe balance change</dt><dd>{amount(value.balanceImpactCents)}</dd>
            </dl>
            {value.state === "review" && <p>Resolve refunds or disputes in Stripe before relying on these totals. Unsupported external refunds are not assumed to be reconciled.</p>}
            {value.chargeFundsStatus && <p>Original payment funds in Stripe: {value.chargeFundsStatus}. This is not confirmation of a bank deposit.</p>}
            <small>Last checked {new Date(value.checkedAt).toLocaleString()}. Checks within 15 seconds reuse the saved result. A later refund or dispute can change the balance.</small>
        </> : <p>Check Stripe to load the recorded fee. Missing fees are not treated as zero.</p>}
        <p>This balance change includes collected shipping money. Postage, packaging and other business costs have not been deducted. {taxIncluded ? "The captured total includes the tax recorded on this receipt; tax remittance has not been deducted." : (live?"This payment uses the tax policy recorded on its receipt.":"Tax is omitted for the sandbox rehearsal only.")} A negative refund fee is a fee credit.</p>
        <button className="shop-button secondary" disabled={busy} onClick={refresh}>{busy ? "Checking Stripe…" : "Check Stripe fee details"}</button>
        {error && <p role="alert">{error} Any displayed result is the earlier saved check.</p>}
    </section>;
}
