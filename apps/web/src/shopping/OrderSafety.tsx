import { FormEvent, useEffect, useState } from "react";
import { commerceError, getOwnOrderReport, OrderReport, reportMarketplaceOrder } from "../api/commerceApi";

export default function OrderSafety({ orderId }: { orderId: string }) {
    const [expanded, setExpanded] = useState(false);
    const [loaded, setLoaded] = useState(false);
    const [report, setReport] = useState<OrderReport | null>(null);
    const [category, setCategory] = useState("item_issue");
    const [details, setDetails] = useState("");
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    useEffect(() => {
        if (!expanded) return;
        let active = true;
        setLoaded(false); setError("");
        getOwnOrderReport(orderId).then(value => { if (active) { setReport(value.report); setLoaded(true); } })
            .catch(failure => { if (active) setError(commerceError(failure)); });
        return () => { active = false; };
    }, [expanded, orderId]);
    async function submit(event: FormEvent) {
        event.preventDefault();
        if (busy || !loaded || report) return;
        setBusy(true); setError("");
        try { setReport(await reportMarketplaceOrder(orderId, { category, details: details.trim() })); }
        catch (failure) { setError(commerceError(failure)); }
        finally { setBusy(false); }
    }
    return <section id="order-safety" className="checkout-card" aria-label="Order safety">
        <h2>Need help with this order?</h2>
        <p>Keep product questions and delivery arrangements in Garajoy chat. Never share passwords, verification codes or card details in messages.</p>
        <button className="shop-button secondary" aria-expanded={expanded} onClick={() => setExpanded(value => !value)}>Report an order concern</button>
        {expanded && <>
            <p>Reports go to the Garajoy owner for manual review. They are not posted publicly or shared through this order with the other participant. If your concern is about the owner, the owner can still read it; independent review is not yet available.</p>
            <p>A report does not cancel an order, issue a refund or confirm fraud. You can block unwanted messages from the person’s profile; blocking does not erase an existing order.</p>
            {error && <p role="alert">{error}</p>}
            {report ? <div role="status"><strong>Report saved · {report.status}</strong><p>{report.details}</p><p>One report per person per order is retained for review.</p></div>
                : loaded ? <form onSubmit={submit}>
                    <label>Concern<select value={category} disabled={busy} onChange={e => setCategory(e.target.value)}>
                        <option value="item_issue">Item condition or description</option><option value="delivery_issue">Delivery or pickup</option><option value="harassment">Harassment or unwanted contact</option><option value="suspected_scam">Suspected scam</option><option value="other">Other concern</option>
                    </select></label>
                    <label>What happened?<textarea required minLength={10} maxLength={1000} rows={4} value={details} disabled={busy} onChange={e => setDetails(e.target.value)} /></label>
                    <small>10–1000 characters. Include relevant order facts. Do not include addresses, payment details, passwords or private documents. You cannot replace a submitted report.</small>
                    <button className="shop-button primary" disabled={busy || details.trim().length < 10}>{busy ? "Saving…" : "Submit report"}</button>
                </form> : !error && <p role="status">Loading your report…</p>}
        </>}
    </section>;
}
