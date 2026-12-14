import {conversationPath} from './conversationPath';
import {fireEvent,render,screen,waitFor} from '@testing-library/react';
import {MemoryRouter} from 'react-router-dom';
import {addToCart,parseCart,parkCartOrder,reconcileOrderCart,clearCart} from './cart';
import {groupListings} from './listings';
import {postalError,normalizePostal} from './canadianPostal';
import ChangeDestination from './ChangeDestination';
import {updateOrderDestination,MarketplaceOrder} from '../api/commerceApi';
jest.mock('../api/commerceApi',()=>({ getBuyerAddress:async()=>({address:null}),getPendingCartOrders:async()=>({orders:[]}),updateOrderDestination:jest.fn(),commerceError:(e:Error)=>e.message}));
const one='11111111-1111-4111-8111-111111111111',two='22222222-2222-4222-8222-222222222222',oid='33333333-3333-4333-8333-333333333333';
beforeEach(()=>{localStorage.clear();jest.clearAllMocks();});
test('only quote-selected items leave cart; cancellation restores once for the right buyer',()=>{
 addToCart(one);addToCart(two);parkCartOrder(oid,'buyer',[one]);expect(parseCart(localStorage.getItem('garajoy.cart.v1')||'[]')).toEqual([two]);
 reconcileOrderCart(oid,'other',true,'cancelled',false);expect(parseCart(localStorage.getItem('garajoy.cart.v1')||'[]')).toEqual([two]);
 reconcileOrderCart(oid,'buyer',true,'cancelled',false);reconcileOrderCart(oid,'buyer',true,'cancelled',false);
 expect(parseCart(localStorage.getItem('garajoy.cart.v1')||'[]')).toEqual([two,one]);
});
test('paid/refunded orders never restore stock into cart, and logout clears pending cart metadata',()=>{
 addToCart(one);parkCartOrder(oid,'buyer',[one]);reconcileOrderCart(oid,'buyer',true,'refunded',true);reconcileOrderCart(oid,'buyer',true,'cancelled',false);
 expect(parseCart(localStorage.getItem('garajoy.cart.v1')||'[]')).toEqual([]);
 addToCart(two);clearCart();expect(localStorage.getItem('garajoy.cart.v1')).toBeNull();expect(localStorage.getItem('garajoy.cart.orders.v1')).toBeNull();
});
test('delivery options are the intersection across all items in one seller bundle',()=>{
 const base={author:{id:'seller'},selling_details:{price:1,currency:'CAD',shipping_supported:true,pickup_supported:false}};
 const groups=groupListings([{...base,id:one},{...base,id:two,selling_details:{...base.selling_details,shipping_supported:false,pickup_supported:true}}] as any);
 expect(groups[0].shippingSupported).toBe(false);expect(groups[0].pickupSupported).toBe(false);
});
test('Canadian format and province-prefix matching do not pretend to validate a real address',()=>{
 expect(normalizePostal('v6b1a1')).toBe('V6B 1A1');expect(postalError('v6b 1a1','BC')).toBe('');
 expect(postalError('V6B1A1','ON')).toMatch(/does not match/);expect(postalError('123456','BC')).toMatch(/valid Canadian/);
});
test('buyer changes destination using the current revision and sees the updated order',async()=>{
 const order={id:oid,viewerRole:'buying',status:'quoted',deliveryMethod:'shipping',destination:{country:'CA',province:'BC',postalCode:'V6B1A1'},quoteRevision:2} as MarketplaceOrder;
 const changed={...order,status:'quote_requested'};(updateOrderDestination as jest.Mock).mockResolvedValue(changed);const onUpdated=jest.fn();
 render(<MemoryRouter><ChangeDestination order={order} locked={false} onUpdated={onUpdated}/></MemoryRouter>);
 fireEvent.click(screen.getByRole('button',{name:'Change delivery destination'}));
 fireEvent.change(screen.getByLabelText('Province or territory'),{target:{value:'ON'}});fireEvent.change(screen.getByLabelText('Postal code'),{target:{value:'M5V1A1'}});
 fireEvent.click(screen.getByRole('button',{name:'Save destination & notify seller'}));
 await waitFor(()=>expect(updateOrderDestination).toHaveBeenCalledWith(oid,{expectedRevision:2,destination:{country:'CA',province:'ON',postalCode:'M5V1A1'}}));expect(onUpdated).toHaveBeenCalledWith(changed);
});


test('inbox links encode conversation hashes and retain order/bundle context',()=>{
 const path=conversationPath({partnerUserId:'seller',conversationId:`order#${oid}#seller#buyer`,showroomContext:{postId:one,orderId:oid,bundleItems:[{postId:one},{postId:two}]}});
 const url=new URL(path,'https://garajoy.com');expect(url.hash).toBe('');expect(url.searchParams.get('conversationId')).toBe(`order#${oid}#seller#buyer`);
 expect(url.searchParams.get('orderId')).toBe(oid);expect(url.searchParams.get('bundle')).toBe(`${one},${two}`);
});
