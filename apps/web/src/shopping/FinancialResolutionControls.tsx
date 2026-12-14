import { useState } from 'react';
import { commerceError, FinancialResolutionAction, FinancialResolutionRequest, PaymentRecoveryItem, resolveFinancialReview } from '../api/commerceApi';

const labels: Record<FinancialResolutionAction,string> = {keep_paused:'Keep order paused',resume_delivery:'Resume order actions',close_refunded:'Close verified refunded order'};
const explanations: Record<FinancialResolutionAction,string> = {
    keep_paused:'Record that you reviewed this order. Payment and inventory holds stay in place.',
    resume_delivery:'Recheck that the original payment is unrefunded and every dispute is favorably closed. This permits normal order actions; it does not dispatch anything.',
    close_refunded:'Recheck that the full captured total was refunded. Record the order as refunded and keep its stock held for a separate return or inventory review. No new refund is issued.',
};

export default function FinancialResolutionControls({item,onUpdated}:{item:PaymentRecoveryItem;onUpdated:()=>void}) {
    const [pending,setPending]=useState<FinancialResolutionRequest|null>(null);
    const [confirmed,setConfirmed]=useState(false);
    const [busy,setBusy]=useState(false);
    const [error,setError]=useState('');
    const financial=item.financialReview;
    if (!financial?.requiresReview || !financial.allowedActions?.length || financial.revision==null) return null;
    function prepare(action:FinancialResolutionAction) {
        try {
            setPending({requestId:window.crypto.randomUUID(),action,expectedRevision:financial!.revision!,expectedDeliveryRevision:financial!.deliveryRevision,confirmReview:true});
            setConfirmed(false);setError('');
        } catch {setError('A secure decision identity could not be created. Refresh and try again.');}
    }
    async function submit() {
        if (!pending || !confirmed || busy) return;
        setBusy(true);setError('');
        try {await resolveFinancialReview(item.paymentId,pending);setPending(null);onUpdated();}
        catch(e){setError(commerceError(e));} // Keep the exact request identity for an uncertain retry.
        finally{setBusy(false);}
    }
    return <section aria-label="Owner financial decision">
        <h3>Owner decision</h3>
        <p>Partial refunds and unresolved or lost disputes stay paused. A decision never creates a charge, issues a refund or releases stock.</p>
        {pending ? <div>
            <h4>{labels[pending.action]}</h4><p>{explanations[pending.action]}</p>
            <label><input type="checkbox" checked={confirmed} disabled={busy} onChange={e=>setConfirmed(e.target.checked)}/> I reviewed this order and understand the effect of this decision.</label>
            <button disabled={busy || !confirmed} onClick={submit}>{busy?'Verifying decision…':'Confirm owner decision'}</button>
            <button disabled={busy} onClick={()=>{setPending(null);setConfirmed(false);setError('');}}>Keep reviewing</button>
        </div> : financial.allowedActions.map(action=><button key={action} disabled={busy} onClick={()=>prepare(action)}>{labels[action]}</button>)}
        {error && <p role="alert">{error}</p>}
    </section>;
}
