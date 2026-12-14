import { useSyncExternalStore } from "react";

// Only public listing IDs are saved. Prices and availability always come from the API.
const KEY = "garajoy.cart.v1";
const MAX_ITEMS = 50;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const listeners = new Set<() => void>();
let snapshot = "[]";
const ORDERS_KEY="garajoy.cart.orders.v1";
function read() {
    try { return window.localStorage.getItem(KEY) || "[]"; } catch { return snapshot; }
}
export function parseCart(value: string): string[] {
    try {
        const parsed = JSON.parse(value);
        return Array.isArray(parsed) ? Array.from(new Set(parsed.filter((id): id is string => typeof id === "string" && UUID.test(id)))).slice(0, MAX_ITEMS) : [];
    } catch { return []; }
}
function write(ids: string[]) {
    const next = JSON.stringify(ids);
    // Report storage failures rather than promising a saved cart that disappears on refresh.
    if (read()===next)return;
    window.localStorage.setItem(KEY, next);
    snapshot = next;
    listeners.forEach(listener => listener());
}
export function addToCart(id: string, quantity?:number) {
    if(quantity!==undefined)setCartQuantity(id,quantity);
    if (!UUID.test(id)) throw new Error("This listing cannot be added to your cart.");
    const ids = parseCart(read());
    if (ids.includes(id)) return;
    if (ids.length >= MAX_ITEMS) throw new Error("Your cart holds up to 50 listings. Remove an item before adding another.");
    write([...ids, id]);
}
export function removeFromCart(id: string) { write(parseCart(read()).filter(item => item !== id)); }
export function removeCartItems(ids:string[]) {const selected=new Set(ids);write(parseCart(read()).filter(id=>!selected.has(id)));}
export function clearCart() {
    snapshot='[]';
    try {window.localStorage.removeItem(KEY);window.localStorage.removeItem(ORDERS_KEY);window.localStorage.removeItem(QUANTITIES_KEY);} catch { /* Clear the in-memory view even when storage is blocked. */ }
    listeners.forEach(listener=>listener());
}
function subscribe(listener: () => void) {
    listeners.add(listener);
    const onStorage = (event: StorageEvent) => { if (event.key === KEY || event.key === QUANTITIES_KEY || event.key === null) listener(); };
    window.addEventListener("storage", onStorage);
    return () => { listeners.delete(listener); window.removeEventListener("storage", onStorage); };
}
export function useCart() {
    return parseCart(useSyncExternalStore(subscribe, read, () => "[]"));
}

function parked():Record<string,{buyerId:string;ids:string[];quantities?:Record<string,number>}>{try{return JSON.parse(localStorage.getItem(ORDERS_KEY)||'{}');}catch{return {};}}
export function parkCartOrder(orderId:string,buyerId:string,ids:string[],quantities?:Record<string,number>){
    if(!UUID.test(orderId))return;
    const value=parked();value[orderId]={buyerId,ids:parseCart(JSON.stringify(ids)),quantities:quantities||parked()[orderId]?.quantities||Object.fromEntries(ids.map(id=>[id,quantityFor(id)]))};
    const next=JSON.stringify(value);if(localStorage.getItem(ORDERS_KEY)!==next)localStorage.setItem(ORDERS_KEY,next);removeCartItems(ids);
}
export function reconcileOrderCart(orderId:string,buyerId:string,isBuyer:boolean,status:string,funded:boolean){
    if(!isBuyer)return;
    try{
        const value=parked(),entry=value[orderId];if(!entry||entry.buyerId!==buyerId)return;
        if(funded||['paid','shipped','completed','refund_pending','refunded','return_pending','returned'].includes(status)){delete value[orderId];localStorage.setItem(ORDERS_KEY,JSON.stringify(value));return;}
        if(status==='cancelled'){
            for(const id of entry.ids)addToCart(id,entry.quantities?.[id]||1);
            delete value[orderId];localStorage.setItem(ORDERS_KEY,JSON.stringify(value));
        }
    }catch{/* The durable order still lists its items when site storage is unavailable. */}
}

const QUANTITIES_KEY='garajoy.cart.quantities.v1';
function readQuantities(){try{return localStorage.getItem(QUANTITIES_KEY)||'{}';}catch{return '{}';}}
function parseQuantities(value:string):Record<string,number>{try{const data=JSON.parse(value);return Object.fromEntries(Object.entries(data).filter(([id,count])=>UUID.test(id)&&typeof count==='number'&&Number.isInteger(count)&&count>0&&count<=999999)) as Record<string,number>;}catch{return {};}}
export function quantityFor(id:string){return parseQuantities(readQuantities())[id]||1;}
export function setCartQuantity(id:string,count:number){if(!UUID.test(id)||!Number.isInteger(count)||count<1||count>999999)throw new Error('Enter a positive whole-number quantity.');const next=JSON.stringify({...parseQuantities(readQuantities()),[id]:count});if(next===readQuantities())return;localStorage.setItem(QUANTITIES_KEY,next);listeners.forEach(listener=>listener());}
export function useCartQuantities(){return parseQuantities(useSyncExternalStore(subscribe,readQuantities,()=>'{}'));}
