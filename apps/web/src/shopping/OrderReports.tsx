import { useEffect, useState } from "react";
import { commerceError, listOrderReports, OrderReport, reviewOrderReport } from "../api/commerceApi";

export default function OrderReports() {
    const [open, setOpen] = useState(false);
    const [reports, setReports] = useState<OrderReport[]>([]);
    const [page, setPage] = useState(0);
    const [total, setTotal] = useState(0);
    const [refresh, setRefresh] = useState(0);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState("");
    const [confirm, setConfirm] = useState<{ report: OrderReport; status: "reviewed" | "dismissed" } | null>(null);
    useEffect(() => {
        if (!open) return;
        let active = true;
        setBusy(true); setError(""); setConfirm(null);
        listOrderReports("open", page * 20).then(value => { if (active) { setReports(value.items); setTotal(value.total); } })
            .catch(failure => { if (active) setError(commerceError(failure)); })
            .finally(() => { if (active) setBusy(false); });
        return () => { active = false; };
    }, [open, page, refresh]);
    async function review() {
        if (!confirm || busy) return;
        setBusy(true); setError("");
        try { await reviewOrderReport(confirm.report.id, confirm.status, confirm.report.revision); setConfirm(null); setRefresh(v => v + 1); }
        catch (failure) { setError(commerceError(failure)); }
        finally { setBusy(false); }
    }
    return <section className="checkout-card" aria-label="Owner report review">
        <h2>Order concerns</h2><p>Private manual review. A report is an allegation, not a finding. Review does not move money, suspend accounts or change delivery.</p>
        <button className="shop-button secondary" aria-expanded={open} onClick={() => setOpen(v => !v)}>Open report queue</button>
        {open && <>
            {error && <p role="alert">{error}</p>}
            {busy ? <p role="status">Loading…</p> : !error && <>
                {!reports.length && <p>No open reports.</p>}
                {reports.map(report => <article key={report.id}>
                    <h3>{report.category.replace(/_/g, " ")}</h3><small>Order {report.orderId} · {new Date(report.createdAt).toLocaleString()}</small><p className="quote-note">{report.details}</p>
                    {report.canReview ? <><button className="shop-button secondary" onClick={() => setConfirm({ report, status: "reviewed" })}>Mark reviewed</button><button className="shop-button quiet" onClick={() => setConfirm({ report, status: "dismissed" })}>Dismiss report</button></> : <p>This report involves you. It stays open for independent review; you cannot dismiss it.</p>}
                </article>)}
                <button className="shop-button secondary" disabled={page === 0} onClick={() => setPage(v => v - 1)}>Previous reports</button>
                <button className="shop-button secondary" disabled={(page + 1) * 20 >= total || page >= 500} onClick={() => setPage(v => v + 1)}>Next reports</button>
            </>}
            {confirm && <div><p>{confirm.status === "dismissed" ? "Dismiss" : "Mark reviewed"} this report? This records your review only.</p><button className="shop-button primary" disabled={busy} onClick={review}>Confirm review</button><button className="shop-button quiet" disabled={busy} onClick={() => setConfirm(null)}>Keep open</button></div>}
            <button className="shop-button quiet" disabled={busy} onClick={() => setRefresh(v => v + 1)}>Refresh reports</button>
        </>}
    </section>;
}
