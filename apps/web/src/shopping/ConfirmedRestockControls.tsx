import { useEffect,useState } from 'react';
import { Link } from 'react-router-dom';
import { commerceError,InventoryReleaseAction,InventoryReleaseRequest,PaymentFinancialReview,releaseRefundedInventory } from '../api/commerceApi';

export default function ConfirmedRestockControls({paymentId,financial,onUpdated}:{paymentId:string;financial?:PaymentFinancialReview|null;onUpdated:()=>void}) {
    const [pending,setPending]=useState<InventoryReleaseRequest|null>(null);
    const [custody,setCustody]=useState(false);
    const [accurate,setAccurate]=useState(false);
    const [busy,setBusy]=useState(false);
    const [saved,setSaved]=useState(false);
    const [error,setError]=useState('');
    useEffect(()=>{setPending(null);setCustody(false);setAccurate(false);setSaved(false);setError('');},[paymentId]);
    const inventory=financial?.inventoryRelease;
    if (!inventory) return null;
    if (inventory.released || saved) return <p role="status">The complete bundle’s inventory release is recorded. Current availability may have changed since then.</p>;
    if (financial?.requiresReview || !inventory.allowedActions.length || financial?.revision==null || !inventory.inventoryHash || inventory.deliveryRevision==null || !inventory.items?.length) return null;
    const changed=!!pending && (pending.expectedRevision!==financial.revision || pending.expectedDeliveryRevision!==inventory.deliveryRevision || pending.expectedInventoryHash!==inventory.inventoryHash);
    function prepare(action:InventoryReleaseAction) {
        try {
            setPending({requestId:window.crypto.randomUUID(),action,expectedRevision:financial!.revision!,expectedDeliveryRevision:inventory!.deliveryRevision!,expectedInventoryHash:inventory!.inventoryHash!,itemIds:inventory!.items!.map(x=>x.postId),confirmCompleteCustody:true,confirmListingAccuracy:true});
            setCustody(false);setAccurate(false);setError('');
        } catch {setError('A secure return identity could not be created. Refresh and try again.');}
    }
    async function submit() {
        if (!pending || !custody || !accurate || busy || changed) return;
        setBusy(true);setError('');
        try {await releaseRefundedInventory(paymentId,pending);setSaved(true);setPending(null);onUpdated();}
        catch(e){setError(commerceError(e));} // Preserve the same identity/body for an uncertain retry.
        finally{setBusy(false);}
    }
    return <section aria-label="Confirmed bundle restocking">
        <h3>Return and inventory review</h3>
        <p>The full refund is verified. Release only the entire original bundle, after inspecting every item. Keep stock held if any item is missing, damaged or inaccurately described.</p>
        <ul>{inventory.items.map(x=><li key={x.postId}><Link to={`/marketplace/${x.postId}`}>{x.title}</Link>{x.condition && <span> · {x.condition}</span>}</li>)}</ul>
        {pending ? <div>
            <p>{pending.action==='returned'?'Confirm that every item has physically returned to you.':'Confirm that this bundle never left your possession.'} This will make all listed items available again. It does not issue a refund or buy shipping.</p>
            <label><input type="checkbox" disabled={busy} checked={custody} onChange={e=>setCustody(e.target.checked)}/> Every listed item is physically with me, complete and inspected.</label>
            <label><input type="checkbox" disabled={busy} checked={accurate} onChange={e=>setAccurate(e.target.checked)}/> Every current listing accurately describes the item’s condition, images and price.</label>
            <button disabled={busy || !custody || !accurate || changed} onClick={submit}>{busy?'Verifying complete bundle…':'Confirm complete bundle and restock'}</button>
            <button disabled={busy} onClick={()=>{setPending(null);setCustody(false);setAccurate(false);setError('');}}>Keep stock held</button>
        </div> : inventory.allowedActions.map(action=><button key={action} disabled={busy} onClick={()=>prepare(action)}>{action==='returned'?'Confirm complete return and restock':'Restock bundle kept by seller'}</button>)}
        {changed && <p role="alert">The bundle details changed. Keep stock held and review it again before confirming.</p>}
        {error && <p role="alert">{error}</p>}
    </section>;
}
