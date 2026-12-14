import ShipmentTracking from './ShipmentTracking';
import {redirectCheckout} from './checkoutRedirect';
import ConfirmedRestockControls from "./ConfirmedRestockControls";
import FinancialReviewPanel from "./FinancialReviewPanel";
import { useState } from "react";
import { commerceError, getMarketplaceOrder, MarketplaceOrder, ownerCheckoutAction, startOwnerCheckout, updateOwnerDelivery } from "../api/commerceApi";
import TestFulfillment from "./TestFulfillment";
import TestPaymentSummary from "./TestPaymentSummary";
import { money } from "./listings";

function deliveryOrder(order: MarketplaceOrder): MarketplaceOrder {
    const owner=order.ownerCheckout!;
    return { ...order, stripeTest: { enabled:true,state:owner.state === "paid" || owner.state === "refunded" || owner.state === "refund_pending" ? "succeeded" : owner.state,
        fulfillment:owner.fulfillment,accounting:owner.accounting,attemptId:owner.paymentId,refund:owner.refund,
        amountCents:owner.totalCents,expiresAt:null,commissionCents:0,taxMode:owner.mode==="live"?"verified_live":"test_only_no_tax",canCancelOrder:false } };
}

export function OwnerDelivery({ order,onUpdated }: { order: MarketplaceOrder;onUpdated:(order: MarketplaceOrder)=>void }) {
    const statusNotice = order.ownerCheckout?.returnRequest&&!['declined','received'].includes(order.ownerCheckout.returnRequest.state) ? <p role="status">A return is open. Continue it in <a href="#order-return">Returns &amp; payment release</a>.</p> : order.ownerCheckout?.errorCode || order.ownerCheckout?.financialReview?.requiresReview ? <p role="alert">Delivery actions are paused while this payment needs administrator review.</p> : null;
    return <>{statusNotice}{order.ownerCheckout?.fulfillment ? <TestFulfillment order={deliveryOrder(order)} onUpdated={onUpdated} saveDelivery={body=>updateOwnerDelivery(order.id,body)} /> : null}{order.ownerCheckout?.mode==="live"&&order.ownerCheckout?.fulfillment?.trackingNumber&&<ShipmentTracking orderId={order.id} onUpdated={()=>{getMarketplaceOrder(order.id).then(onUpdated).catch(()=>{});}}/>}</>;
}
export function OwnerFees({ order,onUpdated }: { order: MarketplaceOrder;onUpdated:(order: MarketplaceOrder)=>void }) {
    return order.ownerCheckout?.paymentId ? <TestPaymentSummary order={deliveryOrder(order)} onUpdated={onUpdated} taxIncluded={order.ownerCheckout.taxPolicy === "stripe_tax"}
        checkDetails={()=>ownerCheckoutAction(order.id,"accounting",order.ownerCheckout!.paymentId!)} /> : null;
}

export default function OwnerCheckout({ order,onUpdated }: { order: MarketplaceOrder;onUpdated:(order: MarketplaceOrder)=>void }) {
    const owner=order.ownerCheckout;
    const [busy,setBusy]=useState(false),[error,setError]=useState(""),[url,setUrl]=useState("");
    const [notice,setNotice]=useState("");
    const [confirm,setConfirm]=useState<"cancel"|"refund"|null>(null);
    if (!owner?.enabled || (order.viewerRole==="selling"&&!owner.paymentId)) return null;
    const testing=owner.mode!=="live";
    async function open() {
        if(busy)return;setBusy(true);setError("");setNotice("");setUrl("");
        try {
            const result=await startOwnerCheckout(order.id,order.quoteRevision);const target=new URL(result.url);
            if(result.mode!==owner!.mode || target.protocol!=="https:" || target.hostname!=="checkout.stripe.com" || target.username || target.password || (target.port && target.port!=="443")) throw new Error("Invalid checkout destination");
            setUrl(result.url); redirectCheckout(result.url);
        } catch(e){setError(commerceError(e));try {const fresh=await getMarketplaceOrder(order.id);if(fresh)onUpdated(fresh);}catch{/* Saved identity can be recovered with the status action. */}}finally{setBusy(false);}
    }
    async function action(kind:"reconcile"|"cancel"|"refund") {
        if(busy || !owner)return;setBusy(true);setError("");setNotice("");setUrl("");
        try {const next=await ownerCheckoutAction(order.id,kind,kind==="reconcile"?undefined:owner.paymentId!);onUpdated(next);setConfirm(null);if(kind==="reconcile")setNotice(next.ownerCheckout?.state===owner.state?"No new payment update. "+(owner.state==="paid"?"Payment is already verified.":"No new verified payment has been received. You do not need to pay again if you already submitted payment."):"Payment status updated.");}
        catch(e){
            if ((e as { response?: { status?: number } })?.response?.status === 503) {
                // The original request may already be committed. Observe that
                // request instead of sending another cancellation or refund.
                setConfirm(null);
                for (let attempt=0;attempt<2;attempt++) {
                    await new Promise(resolve=>setTimeout(resolve,500));
                    try {onUpdated(await ownerCheckoutAction(order.id,"reconcile"));setBusy(false);return;}
                    catch(checkFailure){if(attempt===1)setError(commerceError(checkFailure));}
                }
            } else setError(commerceError(e));
        }finally{setBusy(false);}
    }
    const active=!owner.state || ["creating","open"].includes(owner.state) || owner.canStartNewCheckout;
    return <section className="payment-pending" aria-label={testing?"Connected test checkout":"Secure checkout"}>
        <h3>{order.viewerRole==="selling"?"Buyer payment status":testing?"Connected test checkout":"Secure checkout"}</h3>{order.viewerRole==="selling" && owner.routeType!=="connected" && <a href="/payment-recovery">Owner recovery queue</a>}<p>{testing?"Stripe sandbox only. No real charge or shipment. Garajoy commission is zero.":"Payment is processed securely by Stripe for this seller. Garajoy commission is zero."}</p>
        <p>{owner.taxPolicy==="stripe_tax"?(testing?"Stripe calculates tax for this test checkout; the receipt records the verified amount.":"Stripe calculates applicable tax at checkout; the receipt records the verified amount."):owner.taxPolicy==="unconfigured"?(testing?"The seller must configure the test tax policy before checkout.":"The seller must configure the tax policy before checkout."):(testing?"This test checkout uses its saved zero-tax policy. This is not a live tax determination.":"No sales tax is added to this order. Review the final total on Stripe before paying.")}</p>
        {owner.checkoutAllowed===false && owner.checkoutUnavailableReason && <p role="status">{owner.checkoutUnavailableReason}</p>}
        {order.viewerRole==='buying' && order.status!=='cancelled' && order.deliveryMethod==='shipping' && !owner.fulfillment && <p>Save your <a href="#shipping-address">shipping address</a> first. We prefill new Stripe checkouts with this address; review it before paying. A shipping quote alone does not authorize dispatch.</p>}
        {owner.collectionEnabled===false && <p role="status">New checkout is temporarily paused. Existing payments, refunds and delivery remain available. A Stripe checkout already opened may still be payable until it is closed.</p>}
        {owner.errorCode==='provider_request_rejected'&&<p role="status">Stripe rejected the previous checkout before payment. Ask the seller for a fresh quote to open a new checkout.</p>}
        {(owner.state==="review" || (owner.errorCode&&owner.errorCode!=='provider_request_rejected')) && <p role="alert">Payment needs administrator review. No shipment is authorized. Check the saved payment before resolving this order.</p>}
        {owner.state==="paid" && !owner.errorCode && !owner.financialReview?.requiresReview && <p role="status">{testing?"Test payment confirmed. Your paid receipt and delivery address are saved with this order.":"Payment confirmed. Your receipt and delivery details are saved with this order."}</p>}
        {owner.state==="expired" && !owner.canStartNewCheckout && <p>{testing?"Test checkout is closed. Ask the seller for a new quote before trying again.":"Checkout is closed. Ask the seller for a new quote before trying again."}</p>}
        <FinancialReviewPanel value={owner.financialReview} />
        {order.viewerRole==="selling" && owner.routeType!=="connected" && owner.paymentId && <ConfirmedRestockControls paymentId={owner.paymentId} financial={owner.financialReview} onUpdated={()=>{getMarketplaceOrder(order.id).then(onUpdated).catch(e=>setError(commerceError(e)));}} />}
        {owner.refund && <p role="status">{owner.refund.state==="succeeded" ? `${testing?"Full test refund confirmed":"Full refund confirmed"}: ${money(owner.refund.amountCents,"CAD")}.` : ["failed","canceled"].includes(owner.refund.state)?(testing?"Test refund needs seller review; it is not confirmed.":"The refund needs review; it is not confirmed."):(testing?"Test refund is processing. Stock remains protected.":"The refund is processing. Stock remains protected.")}</p>}
        {order.viewerRole==="buying" && owner.collectionEnabled!==false && owner.checkoutAllowed!==false && active && (!owner.cancelRequested || owner.canStartNewCheckout) && !owner.financialReview?.requiresReview && ["quoted","reserved"].includes(order.status) && <button className="shop-button primary" disabled={busy || owner.taxPolicy==="unconfigured" || (order.deliveryMethod==='shipping'&&!order.addressSaved&&owner.mode==='live')} onClick={open}>{busy?"Opening…":testing?"Open connected test checkout":"Continue to secure checkout"}</button>}
        {url && order.status!=="cancelled" && owner.collectionEnabled!==false && <a className="shop-button primary" href={url}>Continue on Stripe</a>}
        {owner.paymentId && ["creating","open"].includes(owner.state || "") && <button className="shop-button secondary" disabled={busy} onClick={()=>setConfirm("cancel")}>{owner.cancelRequested?(testing?"Retry closing test checkout":"Retry closing checkout"):(testing?"Close test checkout":"Close checkout")}</button>}
        {order.viewerRole==="selling" && (!owner.returnRequest||["received","declined"].includes(owner.returnRequest.state)) && !owner.financialReview?.requiresReview && owner.paymentId && owner.totalCents!==null && ["paid","review","refund_pending"].includes(owner.state || "") && (!owner.refund || ["creating","pending"].includes(owner.refund.state)) && <button className="shop-button secondary" disabled={busy} onClick={()=>setConfirm("refund")}>{testing?"Refund full test payment":"Refund full payment"}</button>}
        {confirm && <div className="cancel-order-confirm"><p>{confirm==="cancel"?(testing?"Close this test checkout? Stock is released only after Stripe confirms it is unpaid and expired.":"Close this checkout? Stock is released only after Stripe confirms it is unpaid and expired."):`Refund ${money(owner.totalCents || 0,"CAD")}, including shipping and recorded tax? ${testing?"No real money moves.":"This sends the full payment back to the buyer."}`}</p><button className="shop-button secondary" disabled={busy} onClick={()=>action(confirm)}>{confirm==="cancel"?"Confirm closing unpaid checkout":"Confirm full refund"}</button><button className="shop-button quiet" disabled={busy} onClick={()=>setConfirm(null)}>Keep current state</button></div>}
        {notice&&<p role="status">{notice}</p>}<button className="shop-button quiet" disabled={busy} onClick={()=>action("reconcile")}>{busy?"Checking…":testing?"Check connected payment status":"Check payment status"}</button>
        {error && <p role="alert">{error}</p>}
    </section>;
}
