import {useState} from 'react';
import {MarketplaceOrder,commerceError,updateOrderDestination} from '../api/commerceApi';
import CanadaDestinationFields from './CanadaDestinationFields';
import {postalError} from './canadianPostal';

export default function ChangeDestination({order,locked,onUpdated}:{order:MarketplaceOrder;locked:boolean;onUpdated:(o:MarketplaceOrder)=>void}){
 const [editing,setEditing]=useState(false),[value,setValue]=useState(order.destination),[busy,setBusy]=useState(false),[error,setError]=useState('');
 if(order.viewerRole!=='buying'||locked||!['quote_requested','quoted','quote_expired','reservation_expired'].includes(order.status))return null;
 async function save(e:React.FormEvent){e.preventDefault();if(busy)return;const issue=postalError(value.postalCode,value.province);if(issue){setError(issue);return;}setBusy(true);setError('');
  try{onUpdated(await updateOrderDestination(order.id,{destination:value,expectedRevision:order.quoteRevision}));setEditing(false);}catch(ex){setError(commerceError(ex));}finally{setBusy(false);}}
 return <div className="destination-editor"><button className="shop-button secondary" disabled={busy} onClick={()=>{setValue(order.destination);setEditing(v=>!v);}}>Change delivery destination</button>
  {editing&&<form onSubmit={save}><p>Changing the destination withdraws the current quote and bundle hold. The seller will be notified to prepare a new quote. No payment is taken.</p><CanadaDestinationFields value={value} onChange={setValue} shipping={order.deliveryMethod==='shipping'} disabled={busy}/><button className="shop-button primary" disabled={busy}>Save destination &amp; notify seller</button><button type="button" className="shop-button quiet" disabled={busy} onClick={()=>setEditing(false)}>Keep current destination</button></form>}
  {error&&<p role="alert">{error}</p>}
 </div>;
}
