import {useEffect,useState} from 'react';
import {getPendingCartOrders} from '../api/commerceApi';
import {parkCartOrder} from './cart';
export default function usePendingOrders(buyerId?:string){
 const [orders,setOrders]=useState<Record<string,string>>({}),[checking,setChecking]=useState(true),[error,setError]=useState('');
 useEffect(()=>{let active=true;async function sync(){if(!buyerId){setChecking(false);return;}setChecking(true);try{const result=await getPendingCartOrders();const ids:Record<string,string>={};for(const order of result.orders){for(const id of order.itemIds)ids[id]=order.id;parkCartOrder(order.id,buyerId,order.itemIds,order.quantities);}if(active){setOrders(ids);setError('');}}catch{if(active)setError('Could not check your existing requests. Refresh before making another request.');}finally{if(active)setChecking(false);}}
 const changed=(event:StorageEvent)=>{if(event.key==='garajoy.cart.orders.v1'||event.key===null)void sync();};void sync();window.addEventListener('focus',sync);window.addEventListener('storage',changed);return()=>{active=false;window.removeEventListener('focus',sync);window.removeEventListener('storage',changed);};},[buyerId]);
 return {orders,checking,error};
}
