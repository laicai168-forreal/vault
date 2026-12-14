import ConfirmedRestockControls from "./ConfirmedRestockControls";
import FinancialResolutionControls from "./FinancialResolutionControls";
import FinancialReviewPanel from "./FinancialReviewPanel";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { commerceError, listPaymentRecovery, PaymentRecoveryItem, retryPaymentRecovery, refreshPaymentFinancialReview } from "../api/commerceApi";
import "./Shopping.scss";

export default function PaymentRecoveryPage() {
    const [state, setState] = useState("review");
    const [offset, setOffset] = useState(0);
    const [items, setItems] = useState<PaymentRecoveryItem[]>([]);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [refresh, setRefresh] = useState(0);
    const [confirm, setConfirm] = useState<string | null>(null);
    useEffect(() => {
        let active = true;
        setBusy(true); setError(""); setItems([]); setConfirm(null);
        listPaymentRecovery(state, offset).then(result => { if (active) setItems(result.items); })
            .catch(e => { if (active) setError(commerceError(e)); }).finally(() => { if (active) setBusy(false); });
        return () => { active = false; };
    }, [state, refresh, offset]);
    async function retry(item: PaymentRecoveryItem) {
        setBusy(true); setError("");
        try { await retryPaymentRecovery(item); setConfirm(null); setRefresh(x => x + 1); }
        catch (e) { setError(commerceError(e)); }
        finally { setBusy(false); }
    }
    async function checkFinancial(item: PaymentRecoveryItem) {
        setBusy(true); setError("");
        try { await refreshPaymentFinancialReview(item.paymentId); setRefresh(x => x + 1); }
        catch (e) { setError(commerceError(e)); }
        finally { setBusy(false); }
    }
    return <main className="shopping-page">
        <h1>Payment recovery · Sandbox</h1>
        <p>Restricted to the configured store owner. Retries verify saved provider identities. They do not authorize a new payment or refund.</p>
        <p>External refunds, disputes and verification failures need investigation. Retrying does not approve shipment or dismiss a financial exception.</p><p>After closing a fully refunded order, select Resolved to review held inventory, or open the order.</p>
        <label>Queue <select value={state} disabled={busy} onChange={e => { setState(e.target.value); setOffset(0); }}>
            {['review', 'queued', 'running', 'resolved'].map(s => <option key={s} value={s}>{s === 'review' ? 'Needs owner review' : s === 'resolved' ? 'Resolved · Inventory review' : s}</option>)}
        </select></label>
        <button disabled={busy} onClick={() => setRefresh(x => x + 1)}>Refresh</button>
        {error && <p role="alert">{error}</p>}
        {busy && <p role="status">Checking recovery…</p>}
        {!busy && !error && !items.length && <p>No items in this queue.</p>}
        {items.map(item => <section className="checkout-card" key={item.paymentId}>
            <h2><Link to={`/purchases/${item.orderId}`}>Order {item.orderId.slice(0, 8)}</Link></h2>
            <p>{item.state} · {item.failures} consecutive failures</p>
            <FinancialReviewPanel value={item.financialReview} />
            <ConfirmedRestockControls paymentId={item.paymentId} financial={item.financialReview} onUpdated={() => setRefresh(x => x + 1)} />
            <FinancialResolutionControls item={item} onUpdated={() => setRefresh(x => x + 1)} />
            {item.financialReview && <button disabled={busy} onClick={() => checkFinancial(item)}>Refresh provider financial status</button>}
            {item.reason && <p>Reason: {item.reason.replace(/_/g, ' ')}</p>}
            <p>Last checked: {item.lastCheckedAt ? new Date(item.lastCheckedAt).toLocaleString('en-CA') : 'Not yet checked'}</p>
            {['review', 'queued'].includes(item.state) && (confirm === item.paymentId ? <div>
                <p>Retry the saved operation? Uncertain outcomes remain protected; no new refund request will be created.</p>
                <button disabled={busy} onClick={() => retry(item)}>Confirm recovery retry</button>
                <button disabled={busy} onClick={() => setConfirm(null)}>Keep for review</button>
            </div> : <button disabled={busy} onClick={() => setConfirm(item.paymentId)}>Retry saved operation</button>)}
        </section>)}
        <nav aria-label="Recovery pages"><button disabled={busy || offset === 0} onClick={() => setOffset(x => x - 25)}>Previous</button><button disabled={busy || items.length < 25 || offset >= 10000} onClick={() => setOffset(x => x + 25)}>Next</button></nav>
    </main>;
}
