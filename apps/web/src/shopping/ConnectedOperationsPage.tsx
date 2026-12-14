import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {commerceError} from '../api/commerceApi';
import {ConnectedOperation,OperationAction,OperationRequest,listConnectedOperations,refreshConnectedOperation,decideConnectedOperation} from '../api/connectOperationsApi';
import FinancialReviewPanel from './FinancialReviewPanel';
import './Shopping.scss';

const labels:Record<OperationAction,string>={retry:'Retry saved recovery',keep_paused:'Keep payment paused',resume_delivery:'Permit normal order actions',close_refunded:'Record verified full refund',not_dispatched:'Release never-dispatched bundle',returned:'Record complete return and release bundle'};
const explanation:Record<OperationAction,string>={
    retry:'Requeue the original saved operation. Its existing payment/refund identity is retained. This does not clear a financial hold.',
    keep_paused:'Record your review and keep the payment and stock protected.',
    resume_delivery:'Recheck the original account, full payment and favorable dispute outcome before permitting normal order actions. This does not ship anything.',
    close_refunded:'Verify the entire captured amount was refunded and record that outcome. No refund is issued and no inventory is released by this decision.',
    not_dispatched:'Verify the full refund and confirm every original item was never dispatched and is still in the seller’s possession before releasing stock.',
    returned:'Verify the full refund and confirm every original item has physically returned, and all listings describe their current condition, before releasing stock.',
};

export function ConnectedOperationCard({item,onUpdated}:{item:ConnectedOperation;onUpdated:(action?:OperationAction)=>void}) {
    const [pending,setPending]=useState<OperationRequest|null>(null),[reviewed,setReviewed]=useState(false),[custody,setCustody]=useState(false),[accuracy,setAccuracy]=useState(false);
    const [busy,setBusy]=useState(false),[error,setError]=useState('');
    const release=!!pending && ['not_dispatched','returned'].includes(pending.action);
    function prepare(action:OperationAction){
        try{
            setPending({requestId:window.crypto.randomUUID(),action,expectedRevision:item.revision,expectedDeliveryRevision:item.deliveryRevision,confirmReview:true,
                ...(['not_dispatched','returned'].includes(action)?{expectedInventoryHash:item.inventory.inventoryHash,itemIds:item.inventory.items?.map(i=>i.postId),confirmCompleteCustody:true,confirmListingAccuracy:true}:{})});
            setReviewed(false);setCustody(false);setAccuracy(false);setError('');
        }catch{setError('A secure decision identity could not be created. Refresh and try again.');}
    }
    async function refresh(){if(busy)return;setBusy(true);setError('');try{await refreshConnectedOperation(item);onUpdated();}catch(e){setError(commerceError(e));}finally{setBusy(false);}}
    async function submit(){
        if(busy || !pending || !reviewed || (release && (!custody || !accuracy)))return;
        setBusy(true);setError('');
        try{await decideConnectedOperation(item.paymentId,pending);setPending(null);onUpdated(pending.action);}
        catch(e){setError(commerceError(e));} // Preserve the decision identity for an uncertain retry.
        finally{setBusy(false);}
    }
    return <section className="checkout-card" aria-label={`Connected payment ${item.paymentId}`}>
        <h2>{item.mode==='live'?'Live payment':'Test payment'} {item.paymentId}</h2><p>Recovery: {item.state} · Payment: {item.paymentState} · Attempts needing recovery: {item.failures}</p>
        <p>Seller {item.sellerId} · Original Stripe account {item.connectedAccountId}</p>
        {item.reason && <p>Review reason: {item.reason.replace(/_/g,' ')}</p>}
        <p>Delivery: {item.deliveryState?.replace(/_/g,' ') || 'Not funded'}</p>
        {item.financial && <FinancialReviewPanel value={{...item.financial,requiresReview:item.requiresReview,checkedAt:item.checkedAt}}/>}
        <button className="shop-button secondary" disabled={busy || !!pending || !item.financial} onClick={refresh}>Refresh original Stripe financial history</button>
        {item.inventory.released && <p role="status">The complete bundle’s inventory release was recorded. Historical decisions cannot release a later purchase.</p>}
        {!pending && [...item.allowedActions,...item.inventory.allowedActions].map(action=><button className="shop-button secondary" key={action} disabled={busy} onClick={()=>prepare(action)}>{labels[action]}</button>)}
        {pending && <section aria-label="Review administrator decision"><h3>{labels[pending.action]}</h3><p>{explanation[pending.action]}</p>
            {release && <ul>{item.inventory.items?.map(i=><li key={i.postId}>{i.title} · {i.condition || 'Check the current listing condition'}</li>)}</ul>}
            <label><input type="checkbox" disabled={busy} checked={reviewed} onChange={e=>setReviewed(e.target.checked)}/>I reviewed the current payment, refund and delivery information.</label>
            {release && <><label><input type="checkbox" disabled={busy} checked={custody} onChange={e=>setCustody(e.target.checked)}/>The seller has every item in this complete original bundle.</label>
                <label><input type="checkbox" disabled={busy} checked={accuracy} onChange={e=>setAccuracy(e.target.checked)}/>Every listing accurately describes the item’s current condition.</label></>}
            <button className="shop-button primary" disabled={busy || !reviewed || (release && (!custody || !accuracy))} onClick={submit}>{busy?'Verifying…':'Confirm administrator decision'}</button>
            <button className="shop-button quiet" disabled={busy} onClick={()=>setPending(null)}>Keep reviewing</button>
        </section>}
        {error && <p role="alert">{error}</p>}
        <h3>Decision history</h3>{item.history.length ? <ul>{item.history.map(h=><li key={h.id}>{labels[h.action]} · {new Date(h.createdAt).toLocaleString()} · Administrator {h.actorId}</li>)}</ul> : <p>No administrator decision recorded.</p>}
    </section>;
}

export default function ConnectedOperationsPage(){
    const [state,setState]=useState('review'),[offset,setOffset]=useState(0),[version,setVersion]=useState(0);
    const [items,setItems]=useState<ConnectedOperation[]>([]),[busy,setBusy]=useState(true),[error,setError]=useState('');
    const [notice,setNotice]=useState('');
    useEffect(()=>{let active=true;setBusy(true);setItems([]);setError('');listConnectedOperations(state,offset).then(value=>{if(active)setItems(value.items);}).catch(e=>{if(active)setError(commerceError(e));}).finally(()=>{if(active)setBusy(false);});return()=>{active=false;};},[state,offset,version]);
    return <main className="shopping-page"><header className="shopping-heading"><div><h1>Connected payment review</h1><p>Restricted payment administration. Review original seller-account facts; never use a queue decision to invent a payment outcome.</p></div><Link to="/seller-setup">Seller setup</Link></header>
        <p>Partial refunds and unresolved or lost disputes stay protected. Financial closure and physical inventory release are separate decisions. A decision does not authorize a new payment or refund, and no shipping label is purchased here.</p>
        <label>Recovery status<select value={state} disabled={busy} onChange={e=>{setState(e.target.value);setOffset(0);}}>{['review','queued','running','resolved'].map(s=><option key={s} value={s}>{s}</option>)}</select></label>
        <button className="shop-button quiet" disabled={busy} onClick={()=>setVersion(v=>v+1)}>Refresh queue</button>
        {notice && <p role="status">{notice}</p>}
        {busy ? <p role="status">Loading connected payments…</p> : error ? <p role="alert">{error}</p> : !items.length ? <p>No connected payments in this recovery state.</p> : items.map(item=><ConnectedOperationCard key={`${item.paymentId}:${item.revision}`} item={item} onUpdated={action=>{setNotice(action==='close_refunded'?'Full refund recorded. Open Resolved to inspect the separate inventory release.':action?'Administrator decision saved. The updated payment may appear in a different recovery state.':'Original-account financial history refreshed.');setVersion(v=>v+1);}}/>)}
        <nav aria-label="Connected recovery pages"><button disabled={busy || offset===0} onClick={()=>setOffset(v=>v-25)}>Previous</button><button disabled={busy || items.length<25 || offset>=10000} onClick={()=>setOffset(v=>v+25)}>Next</button></nav>
    </main>;
}
