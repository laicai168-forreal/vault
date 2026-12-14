import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { commerceError, listMarketplaceOrders, MarketplaceOrder } from "../api/commerceApi";
import { money } from "./listings";
import "./Shopping.scss";

export const orderStatus: Record<MarketplaceOrder["status"], string> = {
    quote_requested: "Awaiting seller quote", quoted: "Quote ready", quote_expired: "Quote expired",
    reserved: "Temporarily reserved", reservation_expired: "Reservation expired", cancelled: "Cancelled",
    paid: "Paid · Awaiting delivery", shipped: "Shipped", completed: "Completed", refund_pending: "Refund processing", refunded: "Refunded", return_pending: "Refunded · Return pending", returned: "Returned",
};

export function orderDisplayStatus(order: MarketplaceOrder): string {
    const connected=order.ownerCheckout;
    const prefix=connected?.mode==="live"?"":"Rehearsal · ";
    if (connected?.errorCode && connected.errorCode !== "refund_requires_review") return prefix+"Payment needs administrator review";
    if (connected?.errorCode === "refund_requires_review") return prefix+"Refund needs review";
    if (connected?.state === "review") return prefix+"Payment needs review";
    if (connected?.cancelRequested && ["creating","open"].includes(connected.state || "")) return prefix+"Closing checkout";
    if (connected?.state === "expired" && order.status!=="quote_requested" && !connected.canStartNewCheckout) return prefix+"Checkout closed";
    if (order.fundedReceipt) return `${order.fundedReceipt.rehearsal ? "Rehearsal · " : ""}${orderStatus[order.status]}`;
    const payment = order.stripeTest;
    const delivery = payment?.fulfillment;
    if (payment?.refund?.state === "succeeded") {
        return delivery && ["shipped", "received", "picked_up"].includes(delivery.state) ? "Test refund confirmed · Return pending" : "Test refund confirmed";
    }
    if (payment?.refund && ["creating", "pending"].includes(payment.refund.state)) return "Test refund processing";
    if (delivery) return delivery.label;
    if (payment?.state === "review") return "Test payment needs review";
    if (payment?.state === "succeeded") return "Test payment confirmed";
    return order.negotiationHoldUntil ? `${orderStatus[order.status]} · Seller holding bundle` : orderStatus[order.status];
}

export default function OrdersPage() {
    const [params, setParams] = useSearchParams();
    const role = params.get("role") === "selling" ? "selling" : "buying";
    const page = Math.min(501, Math.max(1, Math.floor(Number(params.get("page")) || 1)));
    const [orders, setOrders] = useState<MarketplaceOrder[]>([]);
    const [total, setTotal] = useState(0);
    const [busy, setBusy] = useState(true);
    const [error, setError] = useState("");
    const [refresh, setRefresh] = useState(0);
    useEffect(() => {
        let active = true;
        setBusy(true); setError("");
        listMarketplaceOrders(role, (page - 1) * 20).then(result => {
            if (active) { setOrders(result.items); setTotal(result.total); }
        }).catch(failure => { if (active) setError(commerceError(failure)); })
            .finally(() => { if (active) setBusy(false); });
        return () => { active = false; };
    }, [role, page, refresh]);

    return <div className="shopping-page">
        <header className="shopping-heading"><div><span className="shopping-eyebrow">Keep track of your finds</span><h1>Orders &amp; quotes</h1><p>Quote requests and delivery arrangements, all in one place.</p></div><Link to="/marketplace">Browse marketplace</Link></header>
        <div className="shopping-tabs" aria-label="Order role">
            <button className={`shop-button ${role === "buying" ? "primary" : "secondary"}`} onClick={() => setParams({ role: "buying" })}>Buying</button>
            <button className={`shop-button ${role === "selling" ? "primary" : "secondary"}`} onClick={() => setParams({ role: "selling" })}>Selling</button>
            {role === "selling" && <Link to="/seller-setup">Seller setup</Link>}
        </div>
        {error ? <div role="alert" className="shopping-warning">{error}<button className="shop-button quiet" onClick={() => setRefresh(value => value + 1)}>Try again</button></div>
            : busy ? <p role="status">Loading your orders…</p> : !orders.length ? <section className="shopping-empty"><h2>{role === "selling" ? "No quote requests yet" : "Your next find starts here"}</h2><p>{role === "selling" ? "When a buyer requests a quote, their bundle will appear here." : "Open a CAD listing or a seller bundle in your cart to request a quote."}</p><Link className="shop-button secondary" to={role === "selling" ? "/seller-setup" : "/marketplace"}>{role === "selling" ? "Set up your store" : "Explore finds"}</Link></section>
            : <><div className="order-quote-list">{orders.map(order => <Link className="checkout-card order-quote-card" key={order.id} to={`/purchases/${order.id}`}>
                <div><span className={`order-status ${order.status}`}>{orderDisplayStatus(order)}</span><h2>{order.items[0]?.title || "Your bundle"}{order.items.length > 1 ? ` + ${order.items.length - 1} more` : ""}</h2><p>{role === "selling" ? `Buyer: ${order.buyer.username}` : `Seller: ${order.seller.username}`} · {new Date(order.createdAt).toLocaleDateString()}</p></div>
                <div><strong>{money(order.itemSubtotalCents, "CAD")}</strong><small>Item subtotal · {order.items.length} item{order.items.length === 1 ? "" : "s"}</small></div>
            </Link>)}</div><div className="order-pagination"><button className="shop-button secondary" disabled={page <= 1} onClick={() => setParams({ role, page: String(page - 1) })}>Previous</button><span>Page {page} of {Math.max(1, Math.ceil(total / 20))}</span><button className="shop-button secondary" disabled={page * 20 >= total || page >= 501} onClick={() => setParams({ role, page: String(page + 1) })}>Next</button></div></>}
    </div>;
}
