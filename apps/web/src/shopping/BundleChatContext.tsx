import {useEffect,useState} from 'react';
import {Link} from 'react-router-dom';
import {parseCart,addToCart} from './cart';
import {useListings} from './useListings';
import {getMarketplaceOrder,MarketplaceOrder} from '../api/commerceApi';
import fallback from '../assets/images/default_item_image.jpg';
import './Shopping.scss';

type Item={postId:string;title:string;imageUrl?:string|null;priceCents:number;currency?:string};
export default function BundleChatContext({value,sellerId,viewerId,orderId,items=[],lastMessageId,emptyDraft,onDraft}:{value:string;sellerId:string;viewerId?:string;orderId?:string;items?:Item[];lastMessageId?:string;emptyDraft:boolean;onDraft:(text:string)=>void}){
 const ids=parseCart(JSON.stringify(value.split(',')));
 const {posts,loading,error,missing,refresh}=useListings(items.length||orderId?[]:ids);
 const [order,setOrder]=useState<MarketplaceOrder|null>(null),[orderError,setOrderError]=useState('');
 useEffect(()=>{let active=true;if(!orderId){setOrder(null);return;}
  getMarketplaceOrder(orderId).then(o=>{if(active){setOrder(o);setOrderError('');}}).catch(()=>{if(active)setOrderError('The order details could not be refreshed. Open the order to check its latest status.');});
  return()=>{active=false;};},[orderId,lastMessageId]);
 const listingItems:Item[]=posts.map(p=>({postId:p.id,title:p.title,imageUrl:p.images?.[0]?.imageUrl,priceCents:Math.round((p.selling_details?.price||0)*100)}));
 const bundle:Item[]=order?.items.length?order.items:items.length?items:listingItems;
 const owner=order?.seller.id||posts[0]?.author.id;
 const isSeller=owner===viewerId;
 const wrongParty=!orderId&&posts.length>0&&(![sellerId,viewerId].includes(owner)||posts.some(p=>p.author.id!==owner));
 const fulfillment=order?.ownerCheckout?.fulfillment;
 const shipNext=isSeller&&order?.ownerCheckout?.state==='paid'&&!order.ownerCheckout.errorCode&&!order.ownerCheckout.financialReview?.requiresReview&&!order.ownerCheckout.refund&&fulfillment?.state==='awaiting_dispatch';
 const orderPath=orderId?`/purchases/${orderId}${shipNext?'#order-delivery':''}`:'';
 const orderAction=shipNext?'Proceed to ship items':order?.fundedReceipt||['paid','shipped','completed','return_pending','refunded','returned'].includes(order?.status||'')?'View payment & delivery':'Open purchase request & shipping quote';
 if(!ids.length&&!items.length&&!orderId)return null;
 return <section className="bundle-chat-context" aria-label="Conversation bundle">
  <div className="bundle-chat-heading"><div className="bundle-avatar-stack">{bundle.slice(0,3).map((item,i)=><img key={item.postId} src={item.imageUrl||fallback} alt={item.title} style={{zIndex:3-i}}/>)}</div><div><strong>{bundle.length||ids.length} item{(bundle.length||ids.length)===1?'':'s'} · bundle discussion</strong>{order&&<p>{order.status==='quote_requested'?(isSeller?'Waiting for your quote':'Waiting for delivery quote'):order.status==='quoted'?'Quote ready':order.status.replace(/_/g,' ')}</p>}</div></div>
  {(error||missing.length>0||orderError||wrongParty)&&<p role="status">{orderError||(wrongParty?'These item links do not match this conversation. Open the original purchase request.':null)||'Some item details are unavailable. This conversation and its order can still be used.'}<button type="button" className="shop-text-button" onClick={refresh}>Refresh items</button></p>}
  {loading&&!bundle.length&&<p>Loading bundle items…</p>}
  {!!bundle.length&&<details><summary>View all {bundle.length} items</summary><ul className="bundle-item-menu">{bundle.map(item=><li key={item.postId}><img src={item.imageUrl||fallback} alt=""/><Link to={`/marketplace/${item.postId}`}>{item.title}</Link></li>)}</ul></details>}
  <div className="purchase-actions">{orderPath?<Link className="shop-button primary" to={orderPath}>{orderAction}</Link>:!isSeller&&ids.length>0?<Link className="shop-button secondary" to={`/checkout?${new URLSearchParams({items:ids.join(',')})}`}>Buy now</Link>:null}
   {!orderPath&&!isSeller&&posts.length>0&&!wrongParty&&<button type="button" className="shop-button secondary" onClick={()=>{try{posts.forEach(post=>addToCart(post.id));setOrderError('Added to your cart.');}catch(e){setOrderError((e as Error).message);}}}>Add to cart</button>}
  </div>

 </section>;
}
