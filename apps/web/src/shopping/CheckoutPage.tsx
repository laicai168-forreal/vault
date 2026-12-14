import {useState} from 'react';
import QuantitySelector,{availableUnits} from './QuantitySelector';
import usePendingOrders from './usePendingOrders';
import QuoteRequestForm from "./QuoteRequestForm";
import {useSelector} from 'react-redux';
import {Link,useSearchParams} from 'react-router-dom';
import {RootState} from '../store/store';
import {parseCart,removeFromCart,useCartQuantities,setCartQuantity} from './cart';
import {groupListings,money,priceInCents,unavailableReason} from './listings';
import {useListings} from './useListings';
import fallback from '../assets/images/default_item_image.jpg';
import './Shopping.scss';

export default function CheckoutPage(){
 const [params,setParams]=useSearchParams();
 const raw=(params.get('items')||'').split(',').filter(Boolean),ids=parseCart(JSON.stringify(raw));
 const {posts,missing,error,loading,refresh,updatePost}=useListings(ids);
 const quantities=useCartQuantities();
 const [checking,setChecking]=useState<Record<string,boolean>>({});
 const user=useSelector((s:RootState)=>s.user.currentUser);
 const pending=usePendingOrders(user?.id);
 const reasonFor=(post:typeof posts[number])=>pending.orders[post.id]?'Already in a purchase request':unavailableReason(post,user?.id);
 const groups=groupListings(posts),invalid=ids.length!==raw.length;
 function remove(id:string){try{removeFromCart(id);}catch{/* The checkout URL remains editable if site storage is unavailable. */}const next=new URLSearchParams(params);next.set('items',ids.filter(x=>x!==id).join(','));setParams(next,{replace:true});}
 return <main className="shopping-page checkout-page">
  <header className="shopping-heading"><div><span className="shopping-eyebrow">A little closer to yours</span><h1>Checkout</h1><p>Items from the same seller stay together, with one delivery quote per bundle.</p></div><Link to="/cart">Back to cart</Link></header>
  {pending.error&&<p role="alert">{pending.error}</p>}{Object.entries(pending.orders).filter(([id])=>ids.includes(id)).map(([id,orderId])=><p key={id}>This item is already awaiting the seller. <Link to={`/purchases/${orderId}`}>Open existing request</Link></p>)}
  {loading||pending.checking?<p role="status">Checking current prices and availability…</p>:error?<div role="alert" className="shopping-warning">{error}<button className="shop-button quiet" onClick={refresh}>Refresh item status</button></div>:<>
   <div className="checkout-bundle-overview"><strong>{posts.filter(p=>!reasonFor(p)).length} available listings · {groups.length} seller bundles</strong><button className="shop-button quiet" onClick={refresh}>Refresh item status</button></div>
   {invalid&&<p role="alert">This checkout link contains invalid or repeated listing IDs. Return to your cart to select the items again.</p>}
   {missing.map(id=><article key={id} className="checkout-item unavailable"><p>This listing is no longer available.</p><button className="shop-button quiet" onClick={()=>remove(id)}>Remove unavailable item</button></article>)}
   {(!ids.length||(!groups.length&&ids.length>0))&&<section className="shopping-empty"><h2>No available items in this checkout</h2><Link to="/marketplace">Find something else</Link><button className="shop-button primary" disabled>Request a quote</button></section>}
   {groups.map(group=>{
    const eligible=group.items.filter(p=>!reasonFor(p)),delivery=groupListings(eligible)[0];
    const subtotal=eligible.reduce((n,p)=>n+(priceInCents(p)||0)*(quantities[p.id]||1),0);
    const allowed=eligible.length===group.items.length&&!missing.length&&!!eligible.length&&!invalid&&!pending.checking&&!pending.error&&group.currency==='CAD'&&!Object.values(checking).some(Boolean)&&eligible.every(p=>(quantities[p.id]||1)<=availableUnits(p));
    const chat=new URLSearchParams({userId:group.seller.id,showroomPostId:(eligible[0]||group.items[0]).id,bundle:eligible.map(p=>p.id).join(',')});
    return <section className="seller-checkout-bundle" key={group.key} aria-label={`Seller bundle: ${group.seller.username||'Seller'} (${group.currency})`}><div className="checkout-layout"><div>
     <section className="checkout-card"><span className="shopping-eyebrow">One seller · one bundle</span><h2><Link to={`/users/${group.seller.id}`}>{group.seller.username||'Seller'}</Link></h2>
      {group.items.map(post=>{const reason=reasonFor(post);return <article className={`checkout-item${reason?' unavailable':''}`} key={post.id}>
       <Link to={`/marketplace/${post.id}`}><img src={post.images?.[0]?.imageUrl||fallback} alt={post.title}/></Link><div><Link to={`/marketplace/${post.id}`}>{post.title}</Link><p>{reason||post.selling_details?.condition||'Ask seller about condition'}</p>{(quantities[post.id]||1)>1&&<p>{money(priceInCents(post)||0,group.currency)} each</p>}{!reason&&<QuantitySelector post={post} value={quantities[post.id]||1} onChange={count=>setCartQuantity(post.id,count)} onFresh={updatePost} onChecking={value=>setChecking(current=>({...current,[post.id]:value}))}/>}<button className="shop-text-button" onClick={()=>remove(post.id)}>Remove{reason?' unavailable item':' item'}</button></div><strong>{money((priceInCents(post)||0)*(quantities[post.id]||1),group.currency)}</strong></article>;})}
     </section>
     <section className="checkout-card"><h2>{delivery?.shippingSupported?(eligible.length===1?'Shipping quote':'One shipping quote for this whole bundle'):'Local meetup · arrange in chat'}</h2>
      <p>Remove unavailable, sold or pending items before submitting this bundle. Pending items may stay in your cart while another buyer holds them. Checkout is for shipping. Arrange local meetup directly in chat.</p>
      {!eligible.length&&<p role="status">Nothing in this bundle is available. Remove unavailable items or refresh their status.</p>}
      {group.currency!=='CAD'&&<p className="shopping-warning">Canada checkout requires CAD prices; ask the seller to update this listing. No currency conversion is automatic.</p>}
      {group.currency==='CAD'&&<QuoteRequestForm compact itemIds={eligible.map(p=>p.id)} shippingSupported={delivery?.shippingSupported??false} pickupSupported={delivery?.pickupSupported??false} disabled={!allowed} onRefresh={refresh}/>}
      {eligible.length>0&&<Link className="shop-button secondary" to={`/messages?${chat}`}>{eligible.length===1?'Chat about shipping':'Ask for combined shipping'}</Link>}
     </section></div>
     <aside className="checkout-card checkout-summary" aria-label={`Summary for ${group.seller.username||'Seller'} (${group.currency})`}><h2>Order review</h2><dl><div><dt>Items ({eligible.reduce((sum,item)=>sum+(quantities[item.id]||1),0)})</dt><dd>{money(subtotal,group.currency)}</dd></div><div><dt>{eligible.length===1?'Shipping':'Combined shipping (one quote)'}</dt><dd>To be confirmed</dd></div><div><dt>Tax, if applicable</dt><dd>To be confirmed</dd></div></dl><div className="checkout-total"><span>Item subtotal</span><strong>{money(subtotal,group.currency)}</strong></div><div className="payment-pending"><strong>Confirm delivery before paying</strong><p>Request a quote for the available items. No new order has been placed from this review, no payment taken, and no items reserved.</p></div></aside>
    </div></section>;
   })}
  </>}
 </main>;
}
