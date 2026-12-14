import OrderReturns from './OrderReturns';
import {createPortal} from 'react-dom';
import {removeUnavailableOrderItems} from '../api/commerceApi';
import {cadCents,clampMoney} from './moneyInput';
import BuyerAddress from './BuyerAddress';
import ParcelEstimateFields,{convertParcel,Units} from './ParcelEstimateFields';
import ChangeDestination from './ChangeDestination';
import {MESSAGING_SOCKET_EVENT} from '../constants/messaging';
import {reconcileOrderCart} from './cart';
import OrderTotals from './OrderTotals';
import OwnerCheckout, { OwnerDelivery, OwnerFees } from "./OwnerCheckout";
import { ownerCheckoutAction } from "../api/commerceApi";
import { FormEvent, useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { cancelMarketplaceOrder, commerceError, getMarketplaceOrder, MarketplaceOrder, quoteMarketplaceOrder, startStripeTestCheckout, reconcileStripeTestCheckout, cancelStripeTestCheckout, refundStripeTestPayment } from "../api/commerceApi";
import { money } from "./listings";
import { orderDisplayStatus } from "./OrdersPage";
import TestFulfillment from "./TestFulfillment";
import OrderSafety from "./OrderSafety";
import TestPaymentSummary from "./TestPaymentSummary";
import fallback from "../assets/images/default_item_image.jpg";
import ShippingNegotiation, { parcelInputs, parcelLabels } from "./ShippingNegotiation";
import "./Shopping.scss";

export function newerOrder(current:MarketplaceOrder|null,next:MarketplaceOrder):MarketplaceOrder{
 if(!current||current.id!==next.id)return next;
 if(current.status==='cancelled'&&next.status!=='cancelled')return current;
 if(Date.parse(next.updatedAt)<Date.parse(current.updatedAt))return current;
 if(next.quoteRevision<current.quoteRevision&&next.status!=='cancelled')return current;
 return next;
}

export function shippingAmountCents(value: string): number | null {
    if (!/^(0|[1-9]\d{0,4})(\.\d{1,2})?$/.test(value.trim())) return null;
    const [dollars, cents = ""] = value.trim().split(".");
    const amount = Number(dollars) * 100 + Number(cents.padEnd(2, "0"));
    return amount <= 1000000 ? amount : null;
}

export function QuoteEditor({order,onSaved,actionHost,updating=false}:{order:MarketplaceOrder;onSaved:(order:MarketplaceOrder)=>void;actionHost?:HTMLElement|null;updating?:boolean}){
 const [amount,setAmount]=useState(order.shippingCents===null?'':(order.shippingCents/100).toFixed(2));
 const [note,setNote]=useState(order.quoteNote),[hours,setHours]=useState('24');
 const [units,setUnits]=useState<Units>({weight:'g',dimension:'cm'}),[measurements,setMeasurements]=useState(()=>parcelInputs(order.quoteParcel));
 const [busy,setBusy]=useState(false),[error,setError]=useState(''),[changingPrice,setChangingPrice]=useState(false);
 const [itemTotal,setItemTotal]=useState((order.itemSubtotalCents/100).toFixed(2));
 const invalidItems=order.items?.some(i=>i.canQuote===false)||order.items?.length===0;
 const original=order.originalItemSubtotalCents??order.itemSubtotalCents;
 const itemCents=cadCents(itemTotal);
 const priceValid=itemCents!==null&&itemCents>=(order.items?.length||1)&&itemCents<=original;
 const shipping=order.deliveryMethod==='pickup'?0:shippingAmountCents(amount);
 const disabled=busy||updating||invalidItems||shipping===null||!priceValid;
 const formId='shipping-quote-'+order.id;
 async function submit(event:FormEvent){
  event.preventDefault();if(disabled)return;
  let parcel=null;try{parcel=order.deliveryMethod==='shipping'&&Object.values(measurements).every(v=>v.trim()!=='')?convertParcel(measurements,units):null;}catch(e){setError((e as Error).message);return;}
  setBusy(true);setError('');
  try{const saved=await quoteMarketplaceOrder(order.id,{shippingCents:shipping!,itemSubtotalCents:itemCents!,note,validHours:Number(hours),expectedRevision:order.quoteRevision,parcel});setBusy(false);onSaved(saved);}
  catch(e){setError(commerceError(e));}finally{setBusy(false);}
 }
 const action=<div className="seller-quote-action garajoy-form">
  <button type="button" className="shop-button secondary" disabled={busy||updating} onClick={()=>setChangingPrice(v=>!v)}>Change item price</button>
  {changingPrice&&<label>Agreed item total (CAD)<input type="text" inputMode="decimal" aria-label="Agreed item total (CAD)" value={itemTotal} onChange={e=>setItemTotal(clampMoney(e.target.value))}/><small>Original subtotal: {money(original,'CAD')}. This discount applies only to this request and is sent with your shipping quote.</small>{!priceValid&&<span role="alert">Invalid item total. Use no more than 2 digits after the decimal point and a positive amount no higher than the original subtotal.</span>}</label>}
  {updating?<p role="status">Updating the bundle. Please wait before editing or sending the quote.</p>:invalidItems?<p role="status">One or more items are unavailable. Please remove those items to submit the quote.</p>:shipping===null||!priceValid?<p role="status">Please complete the shipping quote on the left to send a quote with a shipping amount.</p>:<p>Send this quote: {money(itemCents!,'CAD')} items + {money(shipping!,'CAD')} shipping.</p>}
  <button form={formId} className="shop-button primary" disabled={disabled}>{busy?'Saving quote…':'Propose shipping quote'}</button>
  {order.quoteProposedAt&&<p role="status">Last proposed at {new Date(order.quoteProposedAt).toLocaleString()}</p>}
 </div>;
 return <><form id={formId} className="checkout-card shipping-quote-editor garajoy-form" onSubmit={submit} noValidate>
  <h2 id="shipping-quote">Quote this bundle</h2>
  <p>Propose one delivery price for the entire bundle. The buyer sees the item total and shipping together before paying. Ship only after verified payment.</p>
  <div className="quote-destination"><strong>{order.deliveryMethod==='pickup'?'Local pickup':order.items.length===1?'Shipping':'Combined shipping'}</strong><p>Buyer destination: {order.destination?.province} · {order.destination?.postalCode}</p><small>Use this postal code to estimate delivery. The full delivery address is released after payment verification, or earlier if the buyer chooses to share it.</small>{order.quoteAddress&&<p>Address shared by buyer: {order.quoteAddress.line1} {order.quoteAddress.line2}, {order.quoteAddress.city}, {order.quoteAddress.province} {order.quoteAddress.postalCode}</p>}<p><a href="#order-chat">Chat with the buyer</a> · <a href="#bundle-hold">Manage item hold</a></p></div>
  {invalidItems&&<p role="alert">One or more items are unavailable. Please remove those items to submit the quote.</p>}
  {order.deliveryMethod==='pickup'?<p>Pickup shipping: CAD 0.00.</p>:<label>Combined shipping price (CAD) <span className="field-required">(required)</span><input aria-label="Combined shipping price (CAD)" type="text" inputMode="decimal" value={amount} disabled={busy||updating} onChange={e=>setAmount(clampMoney(e.target.value))}/>{amount!==''&&shipping===null&&<span role="alert">Invalid number. Use no more than 2 digits after the decimal point.</span>}</label>}
  {order.deliveryMethod==='shipping'&&<ParcelEstimateFields values={measurements} onChange={setMeasurements} units={units} onUnits={setUnits} disabled={busy}/>}
  <small>Parcel measurements are optional. Fill all four measurements to save a packed-parcel estimate; incomplete estimates are not attached to the quote.</small>
  <label>Delivery details (optional)<textarea value={note} disabled={busy||updating} maxLength={1000} rows={3} onChange={e=>setNote(e.target.value)}/></label>
  <label>Quote valid for (optional)<select value={hours} disabled={busy||updating} onChange={e=>setHours(e.target.value)}>{[12,24,48,72].map(v=><option key={v} value={v}>{v} hours</option>)}</select></label>
  {error&&<p role="alert">{error}</p>}
 </form>{actionHost?createPortal(action,actionHost):action}</>;
}

export function StripeTestPayment({ order, onUpdated }: { order: MarketplaceOrder; onUpdated: (order: MarketplaceOrder) => void }) {
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [url, setUrl] = useState("");
    const state = order.stripeTest?.state;
    const payment = order.stripeTest;
    const refund = payment?.refund;
    const [confirmAction, setConfirmAction] = useState<"cancel" | "refund" | null>(null);
    async function confirm() {
        if (busy || !payment?.attemptId || !confirmAction) return;
        setBusy(true); setError(""); setUrl("");
        try {
            onUpdated(await (confirmAction === "cancel" ? cancelStripeTestCheckout(order.id, payment.attemptId) : refundStripeTestPayment(order.id, payment.attemptId)));
            setConfirmAction(null);
        } catch (failure) { setError(commerceError(failure)); }
        finally { setBusy(false); }
    }
    async function start() {
        if (busy) return;
        setBusy(true); setError(""); setUrl("");
        try {
            const result = await startStripeTestCheckout(order.id, order.quoteRevision);
            const destination = new URL(result.url);
            if (result.mode !== "test" || destination.protocol !== "https:" || destination.hostname !== "checkout.stripe.com"
                || destination.username || destination.password || (destination.port && destination.port !== "443")) throw new Error("Invalid Stripe checkout destination");
            onUpdated(await getMarketplaceOrder(order.id));
            setUrl(result.url);
        } catch (failure) { setError(commerceError(failure)); }
        finally { setBusy(false); }
    }
    async function check() {
        if (busy) return;
        setBusy(true); setError(""); setUrl("");
        try { onUpdated(await reconcileStripeTestCheckout(order.id)); }
        catch (failure) { setError(commerceError(failure)); }
        finally { setBusy(false); }
    }
    return <section className="payment-pending" aria-label="Stripe sandbox checkout">
        <h3>Stripe test checkout</h3>
        <p>No real money or shipment. Garajoy commission is zero. Tax is omitted for this rehearsal only.</p>
        {order.deliveryMethod === "shipping" && !payment?.fulfillment && <p>Enter the delivery address on Stripe. After the test payment is confirmed, it is saved with this order and shared with the seller for packing. Use the province and postal code on this quote.</p>}
        {state === "succeeded" ? <p role="status">Test payment confirmed by Stripe. No items have been sold.</p>
            : state === "review" ? <p role="alert">Test payment needs review. Delivery details or the reservation did not match. No shipment is authorized.</p>
            : state === "expired" ? <p>Test checkout expired. Ask for a new delivery quote to try again.</p>
            : <>
                {order.viewerRole === "buying" && !payment?.cancelRequested && order.stripeTest?.enabled && ["quoted", "reserved"].includes(order.status) && <button className="shop-button primary" disabled={busy} onClick={start}>{busy ? "Opening…" : "Open Stripe test checkout"}</button>}
                {url && <a className="shop-button primary" href={url}>Continue on Stripe</a>}
            </>}
        {refund && <p role="status">{refund.state === "succeeded" ? `Test refund confirmed by Stripe: ${money(refund.amountCents, "CAD")}. No real money moved.` : refund.state === "failed" || refund.state === "canceled" ? "The test refund did not complete. The payment remains recorded; review it with the seller." : "Test refund is processing. It is not confirmed yet."}</p>}
        {payment?.attemptId && (state === "creating" || state === "open") && <button className="shop-button secondary" disabled={busy} onClick={() => setConfirmAction("cancel")}>{payment.cancelRequested ? "Retry cancelling test checkout" : "Cancel test checkout"}</button>}
        {payment?.attemptId && order.viewerRole === "selling" && (state === "succeeded" || state === "review") && (!refund || refund.state === "creating") && <button className="shop-button secondary" disabled={busy} onClick={() => setConfirmAction("refund")}>{refund ? "Retry test refund" : "Refund test payment"}</button>}
        {confirmAction && <div className="cancel-order-confirm">
            <p>{confirmAction === "cancel" ? "End this test checkout? Stripe must confirm it is closed before the item hold is released." : `Refund the full test payment of ${money(payment?.amountCents || 0, "CAD")}, including shipping? No real money will move.`}</p>
            <button className="shop-button secondary" disabled={busy} onClick={confirm}>{busy ? "Checking with Stripe…" : confirmAction === "cancel" ? "Confirm test checkout cancellation" : "Confirm full test refund"}</button>
            <button className="shop-button quiet" disabled={busy} onClick={() => setConfirmAction(null)}>Keep current state</button>
        </div>}
        <button className="shop-button quiet" disabled={busy} onClick={check}>Check test payment status</button>
        {error && <p role="alert">{error}</p>}
    </section>;
}

export default function OrderDetailPage() {
    const { orderId = "" } = useParams();
    const [params] = useSearchParams();
    const returnedFromStripe = params.has("stripe_test");
    const returnedFromOwner = params.has("checkout");
    const returnedForPayment = params.get("checkout") === "returned";
    const [order, setOrder] = useState<MarketplaceOrder | null>(null);
    const [busy, setBusy] = useState(true);
    const [acting, setActing] = useState(false);
    const [confirmCancel, setConfirmCancel] = useState(false);
    const [error, setError] = useState("");
    const [refresh, setRefresh] = useState(0);
    const [quoteActionHost,setQuoteActionHost]=useState<HTMLDivElement|null>(null);
    useEffect(() => {
        let active = true;
        let retryTimer: ReturnType<typeof setTimeout> | undefined;
        setBusy(true); setOrder(null); setError(""); setConfirmCancel(false);
        async function load(attempt = 0) {
            try {
                const value = await (returnedFromOwner ? ownerCheckoutAction(orderId,"reconcile") : returnedFromStripe ? reconcileStripeTestCheckout(orderId) : getMarketplaceOrder(orderId));
                if (active) setOrder(current=>newerOrder(current,value));
                if (active && returnedForPayment && ['creating','open'].includes(value.ownerCheckout?.state || '')
                    && !value.ownerCheckout?.cancelRequested && attempt < 4) {
                    retryTimer = setTimeout(() => { void load(attempt + 1); }, 2000);
                }
            } catch (failure) {
                // A signed webhook can change the financial revision while the
                // return-page check is running. Retry reconciliation, never payment creation.
                if (active && (returnedFromOwner || returnedFromStripe) && (failure as { response?: { status?: number } })?.response?.status === 503 && attempt < 2) {
                    retryTimer = setTimeout(() => { void load(attempt + 1); }, 500);
                    return;
                }
                if (active) setError(commerceError(failure));
            }
            if (active) setBusy(false);
        }
        void load();
        return () => { active = false; clearTimeout(retryTimer); };
    }, [orderId, refresh, returnedFromStripe, returnedFromOwner, returnedForPayment]);
    useEffect(()=>{if(order)reconcileOrderCart(order.id,order.buyer.id,order.viewerRole==='buying',order.status,!!order.fundedReceipt);},[order]);
    useEffect(()=>{let active=true;function changed(event:Event){if((event as CustomEvent).detail?.orderId!==orderId)return;
        getMarketplaceOrder(orderId).then(next=>{if(active)setOrder(prev=>newerOrder(prev,next));}).catch(()=>{});
    }window.addEventListener(MESSAGING_SOCKET_EVENT,changed);return()=>{active=false;window.removeEventListener(MESSAGING_SOCKET_EVENT,changed);};},[orderId]);
    useEffect(()=>{let active=true;const refreshDelivery=()=>{if(document.visibilityState!=="hidden")getMarketplaceOrder(orderId).then(next=>{if(active)setOrder(prev=>newerOrder(prev,next));}).catch(()=>{});};window.addEventListener("focus",refreshDelivery);return()=>{active=false;window.removeEventListener("focus",refreshDelivery);};},[orderId]);
    async function removeItem(postId:string){
        if(!order||acting)return;setActing(true);setError('');
        try{acceptOrder(await removeUnavailableOrderItems(order.id,{expectedRevision:order.quoteRevision,itemIds:[postId]}));}
        catch(e){setError(commerceError(e));}finally{setActing(false);}
    }
    function acceptOrder(next:MarketplaceOrder){setOrder(current=>newerOrder(current,next));}
    async function cancel() {
        if (acting) return;
        setActing(true); setError("");
        try { acceptOrder(await cancelMarketplaceOrder(orderId)); setConfirmCancel(false); }
        catch (failure) { setError(commerceError(failure)); }
        finally { setActing(false); }
    }
    if (busy) return <div className="shopping-page" role="status">Loading your order…</div>;
    if (!order) return <div className="shopping-page"><p role="alert">{error || "Order not found"}</p><button className="shop-button secondary" onClick={() => setRefresh(value => value + 1)}>Check order again</button><Link to="/purchases">Back to orders</Link></div>;
    const seller = order.viewerRole === "selling";
    const connected=!!order.ownerCheckout?.enabled;
    const locked=connected && !!order.ownerCheckout?.paymentId && order.ownerCheckout.state!=="expired";
    const partner = seller ? order.buyer : order.seller;
    const chatParams = new URLSearchParams({ orderId:order.id, userId: partner.id, showroomPostId: order.items[0]?.postId || "", bundle: order.items.map(item => item.postId).join(",") });
    return <div className="shopping-page">
        <header className="shopping-heading"><div><span className="shopping-eyebrow">{seller ? "Your buyer’s bundle" : "Your bundle"}</span><h1>Order details</h1><span className={`order-status ${order.status}`}>{seller&&(orderDisplayStatus(order).startsWith("Awaiting seller quote")||orderDisplayStatus(order).startsWith("Quote expired"))?"Waiting for your quote":orderDisplayStatus(order)}</span></div><Link to={`/purchases?role=${order.viewerRole}`}>Back to orders</Link></header>
        {error && <p role="alert" className="shopping-warning">{error}</p>}
        {returnedForPayment && ['creating','open'].includes(order.ownerCheckout?.state || '') && <p role="status" className="shopping-warning">Waiting for payment confirmation. We are checking the existing payment; please don’t pay again. Your receipt will appear here once verified.</p>}
        <div className="checkout-layout"><div>
            <section className="checkout-card"><h2>{seller ? "Buyer" : "Seller"}: {partner.username}</h2><p>Requested {new Date(order.createdAt).toLocaleString()}</p>
                {order.items.map(item => <article className={`checkout-item${item.canQuote===false?' unavailable':''}`} key={item.postId}><Link to={`/marketplace/${item.postId}`}><img src={item.imageUrl || fallback} alt={item.title} /></Link><div><Link to={`/marketplace/${item.postId}`}>{item.title}{(item.quantity||1)>1?` × ${item.quantity}`:""}</Link><p>{item.condition || "Condition recorded in listing"}</p>{item.canQuote===false&&<><p role="status">{item.availability==='pending'?'Pending — held for another buyer.':item.availability==='sold'?'Sold':'No longer available'}</p>{!locked&&['quote_requested','quoted','quote_expired','reservation_expired'].includes(order.status)&&<button className="shop-button quiet" disabled={acting} onClick={()=>removeItem(item.postId)}>Remove unavailable item</button>}</>}</div><strong>{money(item.priceCents, "CAD")}</strong></article>)}
                <button className="shop-button quiet" disabled={acting} onClick={async()=>{setActing(true);try{acceptOrder(await getMarketplaceOrder(order.id));}catch(e){setError(commerceError(e));}finally{setActing(false);}}}>Refresh item status</button>
                {!order.items.length&&<p>No items remain. This request is closed.</p>}<small>Item prices are saved with this request. If a listing price changes, a new request is needed.</small>
            </section>
            {seller && !locked && order.stripeTest?.canCancelOrder !== false && ["quote_requested","quoted","quote_expired","reservation_expired"].includes(order.status) && <QuoteEditor key={`quote:${order.id}:${order.quoteRevision}`} order={order} onSaved={acceptOrder} actionHost={quoteActionHost} updating={acting} />}
            <ShippingNegotiation key={`hold:${order.id}:${order.quoteRevision}`} order={order} locked={locked || order.stripeTest?.canCancelOrder===false || order.status==="reserved"} onUpdated={acceptOrder}/>
            {order.quoteParcel && <section className="checkout-card" aria-label="Quoted parcel estimate"><h3>Parcel used for the quote</h3><p>{order.quoteParcel.weightGrams} g · {order.quoteParcel.lengthCm} × {order.quoteParcel.widthCm} × {order.quoteParcel.heightCm} cm</p><small>Seller estimate for the complete bundle. Confirm the final packed measurements when shipping.</small></section>}
            <section id="order-chat" className="checkout-card delivery-arrangement"><h2>Delivery conversation</h2><p>Canada · {order.destination.province} · {order.destination.postalCode}</p>{order.destinationUpdatedAt&&<p role="status">Buyer updated the destination on {new Date(order.destinationUpdatedAt).toLocaleString()}. Use the latest destination when quoting delivery.</p>}<ChangeDestination key={`${order.id}:${order.quoteRevision}`} order={order} locked={!!locked||order.status==='reserved'} onUpdated={acceptOrder}/>
                {order.quoteNote && <p className="quote-note">{order.quoteNote}</p>}
                {order.quoteExpiresAt && <p>Quote valid until {new Date(order.quoteExpiresAt).toLocaleString()}</p>}
                <Link className="shop-button secondary" to={`/messages?${chatParams}`}>{seller ? "Chat with buyer" : "Chat with seller"}</Link>
            </section>
            <BuyerAddress key={`address:${order.id}:${order.quoteRevision}`} order={order} locked={!!locked||order.status==='cancelled'||order.status==='reserved'} onUpdated={acceptOrder}/>
            {!connected && order.stripeTest?.fulfillment && <TestFulfillment order={order} onUpdated={acceptOrder} />}
            {connected && <OwnerDelivery order={order} onUpdated={acceptOrder} />}
            {connected && <OrderReturns order={order} onUpdated={acceptOrder} />}
            {connected && <OwnerFees order={order} onUpdated={acceptOrder} />}
            {order.fundedReceipt && <section className="checkout-card" aria-label="Funded order receipt">
                <h2>{order.fundedReceipt.rehearsal ? "Rehearsal receipt" : "Payment receipt"}</h2>
                {order.fundedReceipt.rehearsal && <p>Isolated test order. No real money or shipment.</p>}
                <p>Receipt {order.fundedReceipt.paymentId}</p><p>Recorded {new Date(order.fundedReceipt.paidAt).toLocaleString()}</p>
                <dl><dt>Items</dt><dd>{money(order.fundedReceipt.itemSubtotalCents,"CAD")}</dd><dt>Shipping</dt><dd>{money(order.fundedReceipt.shippingCents,"CAD")}</dd><dt>Tax recorded for this payment</dt><dd>{money(order.fundedReceipt.taxCents,"CAD")}</dd><dt>Total captured</dt><dd>{money(order.fundedReceipt.totalCents,"CAD")}</dd></dl>
                <small>This receipt stays with the order after a refund or return. It does not confirm a bank payout.</small>
            </section>}
            <OrderSafety key={order.id} orderId={order.id} />
            {!connected && <TestPaymentSummary key={`payment-summary:${order.id}`} order={order} onUpdated={acceptOrder} />}

        </div><aside className="checkout-card checkout-summary"><OrderTotals order={order}/>{(order.ownerCheckout?.fulfillment?.trackingNumber||order.stripeTest?.fulfillment?.trackingNumber)&&<a className="shop-button secondary" href="#order-delivery">View shipment details</a>}
            {connected && (!seller||!!order.fundedReceipt||["creating","open","review","paid","refund_pending","refunded"].includes(order.ownerCheckout?.state||"")) && <OwnerCheckout order={order} onUpdated={acceptOrder} />}
            {!connected && order.stripeTest?.enabled && <StripeTestPayment key={`${order.id}:${order.quoteRevision}`} order={order} onUpdated={acceptOrder} />}
            {!connected && !order.stripeTest?.enabled && <div className="payment-pending"><strong>No payment has been taken</strong><p>Online payment is not available for this seller yet. Use chat to discuss the listing; a quote alone does not complete a purchase.</p></div>}
            {!connected && <button className="shop-button primary" disabled>Online payment unavailable</button>}<button className="shop-button quiet" onClick={() => setRefresh(value => value + 1)}>Refresh order</button>
            {!locked && order.stripeTest?.canCancelOrder !== false && order.status !== "cancelled" && (confirmCancel ? <div className="cancel-order-confirm"><p>Cancel this unpaid request? No payment has been received for this order. Any hold for this request will be released; items remain subject to their current availability. Nothing will be refunded.</p><button className="shop-button secondary" disabled={acting} onClick={cancel}>{acting ? "Cancelling…" : seller ? "Yes, reject request" : "Yes, cancel request"}</button><button className="shop-button quiet" disabled={acting} onClick={() => setConfirmCancel(false)}>Keep request</button></div> : <button className="shop-button quiet" onClick={() => setConfirmCancel(true)}>{seller?"Reject request":"Cancel request"}</button>)}
            {seller&&order.ownerCheckout?.state==='paid'&&!order.ownerCheckout.errorCode&&!order.ownerCheckout.financialReview?.requiresReview&&!order.ownerCheckout.refund&&order.ownerCheckout.fulfillment?.state==='awaiting_dispatch'&&<div className="seller-next-action"><p>Payment is verified. Pack the complete bundle, buy your carrier label and add tracking.</p><a className="shop-button primary" href="#order-delivery">Proceed to ship items</a></div>}
            {seller&&<div ref={setQuoteActionHost} className="seller-quote-action-host">{!order.items.length&&<><p>No items remain. Start a new purchase request to continue.</p><button className="shop-button primary" disabled>Propose shipping quote</button></>}</div>}
        </aside></div>
    </div>;
}
